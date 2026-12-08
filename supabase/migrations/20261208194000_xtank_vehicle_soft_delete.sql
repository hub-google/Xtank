ALTER TABLE xtank.player_vehicles ADD COLUMN IF NOT EXISTS deleted_at timestamptz;
CREATE OR REPLACE FUNCTION public.xtank_vehicle_api(p_action text, p_payload jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE me uuid:=auth.uid(); v xtank.player_vehicles%ROWTYPE; id uuid; kind text; nm text; attr text; lvl integer; points integer; ref text; ws jsonb; it jsonb;
BEGIN
 IF me IS NULL OR coalesce(auth.jwt()->>'is_anonymous','false')='true' THEN RAISE EXCEPTION 'LOGIN_REQUIRED'; END IF;
 PERFORM 1 FROM xtank.players WHERE player_id=me AND account_status='active' FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'PLAYER_INACTIVE'; END IF;
 IF p_action='list' THEN
  RETURN jsonb_build_object('vehicles',(SELECT coalesce(jsonb_agg(to_jsonb(x)-'player_id'-'deleted_at' ORDER BY created_at,vehicle_id),'[]'::jsonb) FROM xtank.player_vehicles x WHERE player_id=me AND deleted_at IS NULL),'points',(SELECT unspent_points FROM xtank.player_progress WHERE player_id=me));
 ELSIF p_action='create' THEN
  IF (SELECT count(*) FROM xtank.player_vehicles WHERE player_id=me AND deleted_at IS NULL)>=20 THEN RAISE EXCEPTION 'VEHICLE_LIMIT_20'; END IF;
  kind:=p_payload->>'tank_id';nm:=btrim(p_payload->>'name');
  IF nm IS NULL OR char_length(nm) NOT BETWEEN 1 AND 20 OR nm~'[[:cntrl:]]' THEN RAISE EXCEPTION 'INVALID_VEHICLE_NAME'; END IF;
  IF NOT EXISTS(SELECT 1 FROM xtank.tank_defs WHERE tank_id=kind AND enabled) THEN RAISE EXCEPTION 'INVALID_TANK'; END IF;
  INSERT INTO xtank.player_vehicles(player_id,tank_id,name,weapons) VALUES(me,kind,nm,jsonb_build_array((SELECT starting_weapon_id FROM xtank.tank_defs WHERE tank_id=kind))) RETURNING vehicle_id INTO id;
  RETURN jsonb_build_object('vehicle_id',id);
 END IF;
 id:=(p_payload->>'vehicle_id')::uuid;
 SELECT * INTO v FROM xtank.player_vehicles WHERE vehicle_id=id AND player_id=me AND deleted_at IS NULL FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'VEHICLE_NOT_OWNED'; END IF;
 IF p_action='delete' THEN
  UPDATE xtank.player_vehicles SET deleted_at=clock_timestamp(),is_selected=false WHERE vehicle_id=id AND player_id=me AND deleted_at IS NULL;
 ELSIF p_action='select' THEN
  UPDATE xtank.player_vehicles SET is_selected=false WHERE player_id=me AND is_selected;
  UPDATE xtank.player_vehicles SET is_selected=true WHERE vehicle_id=id;
 ELSIF p_action='upgrade' THEN
  attr:=p_payload->>'attribute';
  IF attr IS NULL OR attr NOT IN ('speed','attack','defense','energy','collision') THEN RAISE EXCEPTION 'INVALID_ATTRIBUTE'; END IF;
  lvl:=coalesce((v.upgrades->>attr)::int,0);
  IF lvl>=998 THEN RAISE EXCEPTION 'UPGRADE_MAX'; END IF;
  points:=v.unspent_points;
  IF coalesce(points,0)<1 THEN RAISE EXCEPTION 'NO_UPGRADE_POINTS'; END IF;
  UPDATE xtank.player_vehicles SET upgrades=jsonb_set(upgrades,ARRAY[attr],to_jsonb(lvl+1)) WHERE vehicle_id=id;
  UPDATE xtank.player_vehicles SET unspent_points=unspent_points-1 WHERE vehicle_id=id;
 ELSIF p_action='equip' THEN
  ws:=p_payload->'weapons';it:=p_payload->'items';
  IF jsonb_typeof(ws) IS DISTINCT FROM 'array' OR jsonb_typeof(it) IS DISTINCT FROM 'array' THEN RAISE EXCEPTION 'INVALID_LOADOUT'; END IF;
  IF jsonb_array_length(ws) NOT BETWEEN 1 AND 7 OR jsonb_array_length(it)>7 THEN RAISE EXCEPTION 'INVALID_LOADOUT'; END IF;
  IF (SELECT count(DISTINCT value) FROM jsonb_array_elements_text(ws))<>jsonb_array_length(ws) OR (SELECT count(DISTINCT value) FROM jsonb_array_elements_text(it))<>jsonb_array_length(it) THEN RAISE EXCEPTION 'DUPLICATE_SLOT'; END IF;
  FOR ref IN SELECT value FROM jsonb_array_elements_text(ws) LOOP
   IF ref IS NULL OR ref NOT IN ('hurricane','death_knight','vulcan','plasma','chemical','ion_missile','mine','flak','flak_2','flak_3','tomahawk','emp','fireball','assassin','ion_cannon','blade','laser','skull_thunder','roller','napalm','humming_missile','harpoon_missile','nuke','cloaking_mine','nitromethane') OR (ref NOT IN ('hurricane','death_knight','vulcan','plasma','emp') AND NOT EXISTS(SELECT 1 FROM xtank.player_inventory WHERE player_id=me AND weapon_id=ref AND quantity>0)) THEN RAISE EXCEPTION 'WEAPON_NOT_OWNED'; END IF;
  END LOOP;
  FOR ref IN SELECT value FROM jsonb_array_elements_text(it) LOOP
   IF ref IS NULL OR ref NOT IN ('repair','speed_boost','shield_cell','radar_ping','smoke','team_repair','battlefield','vampire','ammo_double','stun','slow') OR NOT EXISTS(SELECT 1 FROM xtank.player_inventory WHERE player_id=me AND item_id=ref AND quantity>0) THEN RAISE EXCEPTION 'ITEM_NOT_OWNED'; END IF;
  END LOOP;
  UPDATE xtank.player_vehicles SET weapons=ws,items=it WHERE vehicle_id=id;
 ELSE RAISE EXCEPTION 'INVALID_ACTION'; END IF;
 RETURN jsonb_build_object('ok',true);
END $function$
;
CREATE OR REPLACE FUNCTION public.xtank_public_battle_stats(p_player_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE me uuid:=auth.uid(); result jsonb;
BEGIN
 IF me IS NULL OR NOT EXISTS(SELECT 1 FROM xtank.players WHERE player_id=me AND account_status='active') THEN RAISE EXCEPTION 'AUTH_REQUIRED'; END IF;
 IF EXISTS(SELECT 1 FROM xtank.player_blocks WHERE (player_id=me AND blocked_player_id=p_player_id) OR (blocked_player_id=me AND player_id=p_player_id)) THEN RAISE EXCEPTION 'PLAYER_UNAVAILABLE'; END IF;
 SELECT jsonb_build_object('name',p.display_name,'stats',coalesce(to_jsonb(s)-'player_id'-'updated_at','{}'::jsonb),'vehicles',(SELECT coalesce(jsonb_agg(jsonb_build_object('tank_id',v.tank_id,'level',v.level,'total_xp',v.total_xp) ORDER BY v.level DESC),'[]'::jsonb) FROM xtank.player_vehicles v WHERE v.player_id=p.player_id AND v.deleted_at IS NULL),
 'matches',(SELECT coalesce(jsonb_agg(to_jsonb(q)),'[]'::jsonb) FROM (SELECT m.mode_id,m.map_id,m.ended_at,mp.kills,mp.deaths,mp.assists,mp.flag_scores,mp.is_winner,mp.vehicle_xp FROM xtank.match_participants mp JOIN xtank.matches m ON m.match_id=mp.match_id WHERE mp.player_id=p.player_id AND m.status='completed' ORDER BY m.ended_at DESC LIMIT 25) q)) INTO result
 FROM xtank.players p LEFT JOIN xtank.player_stats s ON s.player_id=p.player_id WHERE p.player_id=p_player_id AND p.account_status='active';
 IF result IS NULL THEN RAISE EXCEPTION 'PLAYER_UNAVAILABLE'; END IF; RETURN result;
END $function$
;

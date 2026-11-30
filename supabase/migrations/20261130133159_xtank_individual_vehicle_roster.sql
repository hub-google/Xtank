
CREATE TABLE IF NOT EXISTS xtank.player_vehicles (
 vehicle_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 player_id uuid NOT NULL REFERENCES xtank.players(player_id),
 tank_id text NOT NULL REFERENCES xtank.tank_defs(tank_id),
 name text NOT NULL CHECK(char_length(name) BETWEEN 1 AND 20),
 upgrades jsonb NOT NULL DEFAULT '{}'::jsonb,
 weapons jsonb NOT NULL DEFAULT '["hurricane"]'::jsonb,
 items jsonb NOT NULL DEFAULT '[]'::jsonb,
 is_selected boolean NOT NULL DEFAULT false,
 created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE xtank.player_vehicles ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON xtank.player_vehicles FROM PUBLIC,anon,authenticated;
CREATE UNIQUE INDEX IF NOT EXISTS xtank_vehicle_one_selected ON xtank.player_vehicles(player_id) WHERE is_selected;
CREATE INDEX IF NOT EXISTS xtank_vehicle_owner ON xtank.player_vehicles(player_id);
CREATE OR REPLACE FUNCTION public.xtank_vehicle_api(p_action text,p_payload jsonb DEFAULT '{}'::jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
DECLARE me uuid:=auth.uid(); v xtank.player_vehicles%ROWTYPE; id uuid; kind text; nm text; attr text; lvl integer; points integer; ref text; ws jsonb; it jsonb;
BEGIN
 IF me IS NULL OR coalesce(auth.jwt()->>'is_anonymous','false')='true' THEN RAISE EXCEPTION 'LOGIN_REQUIRED'; END IF;
 PERFORM 1 FROM xtank.players WHERE player_id=me AND account_status='active' FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'PLAYER_INACTIVE'; END IF;
 IF p_action='list' THEN
  RETURN jsonb_build_object('vehicles',(SELECT coalesce(jsonb_agg(to_jsonb(x)-'player_id' ORDER BY created_at,vehicle_id),'[]'::jsonb) FROM xtank.player_vehicles x WHERE player_id=me),'points',(SELECT unspent_points FROM xtank.player_progress WHERE player_id=me));
 ELSIF p_action='create' THEN
  IF (SELECT count(*) FROM xtank.player_vehicles WHERE player_id=me)>=20 THEN RAISE EXCEPTION 'VEHICLE_LIMIT_20'; END IF;
  kind:=p_payload->>'tank_id';nm:=btrim(p_payload->>'name');
  IF nm IS NULL OR char_length(nm) NOT BETWEEN 1 AND 20 OR nm~'[[:cntrl:]]' THEN RAISE EXCEPTION 'INVALID_VEHICLE_NAME'; END IF;
  IF NOT EXISTS(SELECT 1 FROM xtank.tank_defs WHERE tank_id=kind AND enabled) THEN RAISE EXCEPTION 'INVALID_TANK'; END IF;
  INSERT INTO xtank.player_vehicles(player_id,tank_id,name) VALUES(me,kind,nm) RETURNING vehicle_id INTO id;
  RETURN jsonb_build_object('vehicle_id',id);
 END IF;
 id:=(p_payload->>'vehicle_id')::uuid;
 SELECT * INTO v FROM xtank.player_vehicles WHERE vehicle_id=id AND player_id=me FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'VEHICLE_NOT_OWNED'; END IF;
 IF p_action='select' THEN
  UPDATE xtank.player_vehicles SET is_selected=false WHERE player_id=me AND is_selected;
  UPDATE xtank.player_vehicles SET is_selected=true WHERE vehicle_id=id;
 ELSIF p_action='upgrade' THEN
  attr:=p_payload->>'attribute';
  IF attr IS NULL OR attr NOT IN ('speed','attack','defense','energy','collision') THEN RAISE EXCEPTION 'INVALID_ATTRIBUTE'; END IF;
  lvl:=coalesce((v.upgrades->>attr)::int,0);
  IF lvl>=10 THEN RAISE EXCEPTION 'UPGRADE_MAX'; END IF;
  SELECT unspent_points INTO points FROM xtank.player_progress WHERE player_id=me FOR UPDATE;
  IF coalesce(points,0)<1 THEN RAISE EXCEPTION 'NO_UPGRADE_POINTS'; END IF;
  UPDATE xtank.player_vehicles SET upgrades=jsonb_set(upgrades,ARRAY[attr],to_jsonb(lvl+1)) WHERE vehicle_id=id;
  UPDATE xtank.player_progress SET unspent_points=unspent_points-1,updated_at=now() WHERE player_id=me;
 ELSIF p_action='equip' THEN
  ws:=p_payload->'weapons';it:=p_payload->'items';
  IF jsonb_typeof(ws) IS DISTINCT FROM 'array' OR jsonb_typeof(it) IS DISTINCT FROM 'array' THEN RAISE EXCEPTION 'INVALID_LOADOUT'; END IF;
  IF jsonb_array_length(ws) NOT BETWEEN 1 AND 7 OR jsonb_array_length(it)>6 THEN RAISE EXCEPTION 'INVALID_LOADOUT'; END IF;
  IF (SELECT count(DISTINCT value) FROM jsonb_array_elements_text(ws))<>jsonb_array_length(ws) OR (SELECT count(DISTINCT value) FROM jsonb_array_elements_text(it))<>jsonb_array_length(it) THEN RAISE EXCEPTION 'DUPLICATE_SLOT'; END IF;
  FOR ref IN SELECT value FROM jsonb_array_elements_text(ws) LOOP
   IF ref IS NULL OR ref NOT IN ('hurricane','death_knight','vulcan','plasma','chemical','ion_missile','mine') OR (ref NOT IN ('hurricane','death_knight','vulcan','plasma') AND NOT EXISTS(SELECT 1 FROM xtank.player_inventory WHERE player_id=me AND weapon_id=ref AND quantity>0)) THEN RAISE EXCEPTION 'WEAPON_NOT_OWNED'; END IF;
  END LOOP;
  FOR ref IN SELECT value FROM jsonb_array_elements_text(it) LOOP
   IF ref IS NULL OR ref NOT IN ('repair','speed_boost','shield_cell','radar_ping','smoke','team_repair') OR NOT EXISTS(SELECT 1 FROM xtank.player_inventory WHERE player_id=me AND item_id=ref AND quantity>0) THEN RAISE EXCEPTION 'ITEM_NOT_OWNED'; END IF;
  END LOOP;
  UPDATE xtank.player_vehicles SET weapons=ws,items=it WHERE vehicle_id=id;
 ELSE RAISE EXCEPTION 'INVALID_ACTION'; END IF;
 RETURN jsonb_build_object('ok',true);
END $$;
REVOKE EXECUTE ON FUNCTION public.xtank_vehicle_api(text,jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.xtank_vehicle_api(text,jsonb) TO authenticated;
CREATE OR REPLACE FUNCTION public.xtank_official_vehicle_snapshot(p_player_id uuid,p_vehicle_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
DECLARE v xtank.player_vehicles%ROWTYPE; ws jsonb; it jsonb;
BEGIN
 IF current_setting('request.jwt.claim.role',true) IS DISTINCT FROM 'service_role' AND coalesce(auth.jwt()->>'role','')<>'service_role' THEN RAISE EXCEPTION 'SERVER_ONLY'; END IF;
 SELECT * INTO v FROM xtank.player_vehicles WHERE player_id=p_player_id AND vehicle_id=p_vehicle_id AND is_selected;
 IF NOT FOUND OR NOT EXISTS(SELECT 1 FROM xtank.players WHERE player_id=p_player_id AND account_status='active') THEN RAISE EXCEPTION 'VEHICLE_NOT_SELECTED'; END IF;
 SELECT coalesce(jsonb_agg(w.value ORDER BY w.ord),'[]'::jsonb) INTO ws FROM jsonb_array_elements_text(v.weapons) WITH ORDINALITY w(value,ord) WHERE w.value IN ('hurricane','death_knight','vulcan','plasma') OR EXISTS(SELECT 1 FROM xtank.player_inventory i WHERE i.player_id=p_player_id AND i.weapon_id=w.value AND i.quantity>0);
 IF ws='[]'::jsonb THEN ws:='["hurricane"]'::jsonb; END IF;
 SELECT coalesce(jsonb_object_agg(s.item_id,s.qty),'{}'::jsonb) INTO it FROM (SELECT i.item_id,least(sum(i.quantity),30)::integer qty FROM xtank.player_inventory i WHERE i.player_id=p_player_id AND i.item_id IN (SELECT value FROM jsonb_array_elements_text(v.items)) AND i.quantity>0 GROUP BY i.item_id) s;
 RETURN jsonb_build_object('tank_id',v.tank_id,'name',v.name,'weapons',ws,'items',it,'upgrades',v.upgrades);
END $$;
REVOKE EXECUTE ON FUNCTION public.xtank_official_vehicle_snapshot(uuid,uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.xtank_official_vehicle_snapshot(uuid,uuid) TO service_role;

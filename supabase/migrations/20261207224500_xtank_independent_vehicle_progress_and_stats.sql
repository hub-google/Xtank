-- Independent vehicle levels; existing account progress remains intact.
ALTER TABLE xtank.player_vehicles ADD COLUMN IF NOT EXISTS level integer NOT NULL DEFAULT 1 CHECK(level BETWEEN 1 AND 999);
ALTER TABLE xtank.player_vehicles ADD COLUMN IF NOT EXISTS total_xp bigint NOT NULL DEFAULT 0 CHECK(total_xp>=0);
ALTER TABLE xtank.player_vehicles ADD COLUMN IF NOT EXISTS unspent_points integer NOT NULL DEFAULT 0 CHECK(unspent_points BETWEEN 0 AND 998);
ALTER TABLE xtank.match_participants ADD COLUMN IF NOT EXISTS vehicle_xp integer CHECK(vehicle_xp>=0);
CREATE OR REPLACE FUNCTION xtank.vehicle_level(p_xp bigint) RETURNS integer LANGUAGE sql IMMUTABLE SET search_path='' AS $$
 SELECT least(999,greatest(1,1+floor((sqrt(8100+40*greatest(0,p_xp)::numeric)-90)/20)::integer))
$$;
-- Each level L requires 100+20*(L-1) XP. Historical rewards are attributed only to the recorded vehicle.
WITH past AS (
 SELECT p.vehicle_id, sum(r.xp)::bigint xp FROM xtank.match_participants p JOIN xtank.match_rewards r ON r.match_id=p.match_id AND r.player_id=p.player_id WHERE p.vehicle_id IS NOT NULL AND r.status='applied' GROUP BY p.vehicle_id
)
UPDATE xtank.player_vehicles v SET total_xp=least(10039880,past.xp),level=xtank.vehicle_level(least(10039880,past.xp)),
 unspent_points=greatest(0,xtank.vehicle_level(least(10039880,past.xp))-1-coalesce((SELECT sum(value::integer) FROM jsonb_each_text(v.upgrades)),0)) FROM past WHERE v.vehicle_id=past.vehicle_id AND v.total_xp=0;
DO $patch$
DECLARE d text; old text;
BEGIN
 d:=pg_get_functiondef('public.xtank_vehicle_api(text,jsonb)'::regprocedure);old:=d;
 d:=replace(d,'IF lvl>=10 THEN','IF lvl>=998 THEN');
 d:=replace(d,'SELECT unspent_points INTO points FROM xtank.player_progress WHERE player_id=me FOR UPDATE;','points:=v.unspent_points;');
 d:=replace(d,'UPDATE xtank.player_progress SET unspent_points=unspent_points-1,updated_at=now() WHERE player_id=me;','UPDATE xtank.player_vehicles SET unspent_points=unspent_points-1 WHERE vehicle_id=id;');
 IF d=old OR position('points:=v.unspent_points;' in d)=0 OR position('IF lvl>=998 THEN' in d)=0 THEN RAISE EXCEPTION 'VEHICLE_API_PATCH_MISMATCH'; END IF; EXECUTE d;
 d:=pg_get_functiondef('public.xtank_official_vehicle_snapshot(uuid,uuid)'::regprocedure);old:=d;
 d:=replace(d,$a$'upgrades',v.upgrades$a$,$b$'upgrades',v.upgrades,'level',v.level,'total_xp',v.total_xp$b$);
 IF d=old THEN RAISE EXCEPTION 'SNAPSHOT_PATCH_MISMATCH'; END IF; EXECUTE d;
 d:=pg_get_functiondef('public.xtank_record_official_match(jsonb)'::regprocedure);old:=d;
 d:=replace(d,$a$SET vehicle_id=(v->>'vehicle_id')::uuid WHERE$a$,$b$SET vehicle_id=(v->>'vehicle_id')::uuid,vehicle_xp=CASE WHEN v ? 'vehicle_xp' THEN least(10039880,greatest(0,(v->>'vehicle_xp')::integer)) ELSE NULL END WHERE$b$);
 IF d=old THEN RAISE EXCEPTION 'SETTLEMENT_PATCH_MISMATCH'; END IF; EXECUTE d;
END $patch$;
CREATE OR REPLACE FUNCTION xtank.apply_vehicle_reward() RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$
DECLARE vid uuid; amount integer; prev integer; total bigint; next_level integer;
BEGIN
 IF NEW.status<>'applied' OR OLD.status='applied' THEN RETURN NEW; END IF;
 SELECT p.vehicle_id,coalesce(p.vehicle_xp,NEW.xp) INTO vid,amount FROM xtank.match_participants p WHERE p.match_id=NEW.match_id AND p.player_id=NEW.player_id;
 IF vid IS NULL OR amount<=0 THEN RETURN NEW; END IF;
 SELECT level,least(10039880,total_xp+amount) INTO prev,total FROM xtank.player_vehicles WHERE vehicle_id=vid AND player_id=NEW.player_id FOR UPDATE;
 IF NOT FOUND THEN RETURN NEW; END IF;
 next_level:=xtank.vehicle_level(total);
 UPDATE xtank.player_vehicles SET total_xp=total,level=next_level,unspent_points=least(998,unspent_points+greatest(0,next_level-prev)) WHERE vehicle_id=vid;
 RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS xtank_apply_vehicle_reward ON xtank.match_rewards;
CREATE TRIGGER xtank_apply_vehicle_reward AFTER UPDATE OF status ON xtank.match_rewards FOR EACH ROW EXECUTE FUNCTION xtank.apply_vehicle_reward();
CREATE OR REPLACE FUNCTION public.xtank_public_battle_stats(p_player_id uuid) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE me uuid:=auth.uid(); result jsonb;
BEGIN
 IF me IS NULL OR NOT EXISTS(SELECT 1 FROM xtank.players WHERE player_id=me AND account_status='active') THEN RAISE EXCEPTION 'AUTH_REQUIRED'; END IF;
 IF EXISTS(SELECT 1 FROM xtank.player_blocks WHERE (player_id=me AND blocked_player_id=p_player_id) OR (blocked_player_id=me AND player_id=p_player_id)) THEN RAISE EXCEPTION 'PLAYER_UNAVAILABLE'; END IF;
 SELECT jsonb_build_object('name',p.display_name,'stats',coalesce(to_jsonb(s)-'player_id'-'updated_at','{}'::jsonb),'vehicles',(SELECT coalesce(jsonb_agg(jsonb_build_object('tank_id',v.tank_id,'level',v.level,'total_xp',v.total_xp) ORDER BY v.level DESC),'[]'::jsonb) FROM xtank.player_vehicles v WHERE v.player_id=p.player_id),
 'matches',(SELECT coalesce(jsonb_agg(to_jsonb(q)),'[]'::jsonb) FROM (SELECT m.mode_id,m.map_id,m.ended_at,mp.kills,mp.deaths,mp.assists,mp.flag_scores,mp.is_winner,mp.vehicle_xp FROM xtank.match_participants mp JOIN xtank.matches m ON m.match_id=mp.match_id WHERE mp.player_id=p.player_id AND m.status='completed' ORDER BY m.ended_at DESC LIMIT 25) q)) INTO result
 FROM xtank.players p LEFT JOIN xtank.player_stats s ON s.player_id=p.player_id WHERE p.player_id=p_player_id AND p.account_status='active';
 IF result IS NULL THEN RAISE EXCEPTION 'PLAYER_UNAVAILABLE'; END IF; RETURN result;
END $$;
REVOKE ALL ON FUNCTION public.xtank_public_battle_stats(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.xtank_public_battle_stats(uuid) TO authenticated;

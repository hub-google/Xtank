CREATE OR REPLACE FUNCTION public.xtank_lobby_chat(p_vehicle_id uuid, p_body text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE me uuid:=auth.uid(); vehicle_name text; body text;
BEGIN
 IF me IS NULL OR coalesce(auth.jwt()->>'is_anonymous','false')='true' THEN RAISE EXCEPTION 'LOGIN_REQUIRED'; END IF;
 IF NOT EXISTS(SELECT 1 FROM xtank.players WHERE player_id=me AND account_status='active') THEN RAISE EXCEPTION 'PLAYER_INACTIVE'; END IF;
 SELECT p.display_name INTO vehicle_name FROM xtank.player_vehicles v JOIN xtank.players p ON p.player_id=v.player_id WHERE v.vehicle_id=p_vehicle_id AND v.player_id=me AND v.is_selected;
 IF NOT FOUND THEN RAISE EXCEPTION 'VEHICLE_NOT_SELECTED'; END IF;
 IF p_body IS NOT NULL THEN
  SELECT display_name INTO vehicle_name FROM xtank.players WHERE player_id=me AND account_status='active' FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'PLAYER_INACTIVE'; END IF;
  IF NOT EXISTS(SELECT 1 FROM xtank.player_vehicles WHERE vehicle_id=p_vehicle_id AND player_id=me AND is_selected) THEN RAISE EXCEPTION 'VEHICLE_NOT_SELECTED'; END IF;
  IF EXISTS(SELECT 1 FROM xtank.chat_restrictions WHERE player_id=me AND muted_until>clock_timestamp()) THEN RAISE EXCEPTION 'GLOBAL_CHAT_MUTED'; END IF;
  body:=btrim(p_body);
  IF char_length(body) NOT BETWEEN 1 AND 140 OR body~'[[:cntrl:]]' THEN RAISE EXCEPTION 'INVALID_CHAT'; END IF;
  IF EXISTS(SELECT 1 FROM xtank.lobby_messages WHERE player_id=me AND sent_at>clock_timestamp()-interval '1.5 seconds') THEN RAISE EXCEPTION 'CHAT_RATE_LIMIT'; END IF;
  INSERT INTO xtank.lobby_messages(player_id,vehicle_id,name,body) VALUES(me,p_vehicle_id,vehicle_name,body);
 END IF;
 RETURN coalesce((SELECT jsonb_agg(jsonb_build_object('id',x.message_id,'name',x.name,'text',x.body,'time',x.sent_at) ORDER BY x.message_id) FROM (SELECT lm.message_id,lm.name,lm.body,lm.sent_at FROM xtank.lobby_messages lm WHERE lm.sent_at>now()-interval '24 hours' ORDER BY lm.message_id DESC LIMIT 50) x),'[]'::jsonb);
END $function$
;

CREATE TABLE IF NOT EXISTS xtank.lobby_messages (
 message_id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 player_id uuid NOT NULL REFERENCES xtank.players(player_id),
 vehicle_id uuid NOT NULL REFERENCES xtank.player_vehicles(vehicle_id),
 name text NOT NULL,
 body text NOT NULL CHECK(char_length(body) BETWEEN 1 AND 140),
 sent_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
ALTER TABLE xtank.lobby_messages ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON xtank.lobby_messages FROM PUBLIC,anon,authenticated;
CREATE INDEX IF NOT EXISTS xtank_lobby_message_sender ON xtank.lobby_messages(player_id,message_id DESC);
CREATE OR REPLACE FUNCTION public.xtank_lobby_chat(p_vehicle_id uuid,p_body text DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
DECLARE me uuid:=auth.uid(); vehicle_name text; body text;
BEGIN
 IF me IS NULL OR coalesce(auth.jwt()->>'is_anonymous','false')='true' THEN RAISE EXCEPTION 'LOGIN_REQUIRED'; END IF;
 IF NOT EXISTS(SELECT 1 FROM xtank.players WHERE player_id=me AND account_status='active') THEN RAISE EXCEPTION 'PLAYER_INACTIVE'; END IF;
 SELECT name INTO vehicle_name FROM xtank.player_vehicles WHERE vehicle_id=p_vehicle_id AND player_id=me AND is_selected;
 IF NOT FOUND THEN RAISE EXCEPTION 'VEHICLE_NOT_SELECTED'; END IF;
 IF p_body IS NOT NULL THEN
  PERFORM 1 FROM xtank.players WHERE player_id=me AND account_status='active' FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'PLAYER_INACTIVE'; END IF;
  IF NOT EXISTS(SELECT 1 FROM xtank.player_vehicles WHERE vehicle_id=p_vehicle_id AND player_id=me AND is_selected) THEN RAISE EXCEPTION 'VEHICLE_NOT_SELECTED'; END IF;
  IF EXISTS(SELECT 1 FROM xtank.chat_restrictions WHERE player_id=me AND muted_until>clock_timestamp()) THEN RAISE EXCEPTION 'GLOBAL_CHAT_MUTED'; END IF;
  body:=btrim(p_body);
  IF char_length(body) NOT BETWEEN 1 AND 140 OR body~'[[:cntrl:]]' THEN RAISE EXCEPTION 'INVALID_CHAT'; END IF;
  IF EXISTS(SELECT 1 FROM xtank.lobby_messages WHERE player_id=me AND sent_at>clock_timestamp()-interval '1.5 seconds') THEN RAISE EXCEPTION 'CHAT_RATE_LIMIT'; END IF;
  INSERT INTO xtank.lobby_messages(player_id,vehicle_id,name,body) VALUES(me,p_vehicle_id,vehicle_name,body);
 END IF;
 RETURN coalesce((SELECT jsonb_agg(jsonb_build_object('id',x.message_id,'name',x.name,'text',x.body,'time',x.sent_at) ORDER BY x.message_id) FROM (SELECT message_id,name,body,sent_at FROM xtank.lobby_messages WHERE sent_at>now()-interval '24 hours' ORDER BY message_id DESC LIMIT 50) x),'[]'::jsonb);
END $$;
REVOKE EXECUTE ON FUNCTION public.xtank_lobby_chat(uuid,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.xtank_lobby_chat(uuid,text) TO authenticated;

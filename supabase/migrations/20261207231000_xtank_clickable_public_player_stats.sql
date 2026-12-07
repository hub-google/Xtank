DO $patch$ DECLARE d text; original text; BEGIN
 d:=pg_get_functiondef('public.xtank_lobby_chat(uuid,text)'::regprocedure);original:=d;
 d:=replace(d,$a$'id',x.message_id,'name',x.name$a$,$b$'id',x.message_id,'player_id',x.player_id,'name',x.name$b$);
 d:=replace(d,'SELECT lm.message_id,lm.name,lm.body,lm.sent_at','SELECT lm.message_id,lm.player_id,lm.name,lm.body,lm.sent_at');
 IF d=original OR position('lm.player_id,lm.name' in d)=0 THEN RAISE EXCEPTION 'CHAT_PATCH_MISMATCH'; END IF; EXECUTE d;
 d:=pg_get_functiondef('public.xtank_season_leaderboard(text)'::regprocedure);original:=d;
 d:=replace(d,'SELECT p.display_name,r.rating','SELECT p.player_id,p.display_name,r.rating');
 IF d=original THEN RAISE EXCEPTION 'RANK_PATCH_MISMATCH'; END IF; EXECUTE d;
END $patch$;
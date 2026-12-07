DO $fix$ DECLARE d text; BEGIN
 d:=pg_get_functiondef('xtank.apply_vehicle_reward()'::regprocedure);EXECUTE replace(d,'10039880','10049860');
 d:=pg_get_functiondef('public.xtank_record_official_match(jsonb)'::regprocedure);EXECUTE replace(d,'10039880','10049860');
END $fix$;
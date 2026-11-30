INSERT INTO xtank.weapon_defs(weapon_id,ruleset_id,display_name,category,damage_shield,damage_hp,cooldown_ms,projectile_speed,range_m,splash_radius,ammo_capacity,config)
SELECT w.id,r.ruleset_id,w.name,w.category,w.damage,w.damage,w.cooldown,w.speed,w.distance,w.splash,w.ammo,w.config::jsonb FROM xtank.rulesets r CROSS JOIN (VALUES
('flak','高射炮','blast',36,1350,90,100,5.5,16,'{"proximity":2.8}'),
('tomahawk','戰斧飛彈','guided',55,3200,65,170,3.0,6,'{"homing":true,"lockRange":125,"turnRate":3.2}')
) w(id,name,category,damage,cooldown,speed,distance,splash,ammo,config) WHERE r.code='prototype_0_2_2' ON CONFLICT(weapon_id) DO NOTHING;
INSERT INTO xtank.shop_offers(offer_key,weapon_id,currency_code,unit_price,quantity,min_level,enabled)
VALUES ('flak_starter','flak','COIN',180,1,1,true),('tomahawk_starter','tomahawk','COIN',300,1,1,true) ON CONFLICT(offer_key) DO NOTHING;
DO $migration$
DECLARE d text; old_list text:=$list$'hurricane','death_knight','vulcan','plasma','chemical','ion_missile','mine'$list$; new_list text:=$list$'hurricane','death_knight','vulcan','plasma','chemical','ion_missile','mine','flak','tomahawk'$list$;
BEGIN
 SELECT pg_get_functiondef('public.xtank_vehicle_api(text,jsonb)'::regprocedure) INTO d;
 IF position(new_list IN d)>0 THEN RETURN; END IF;
 IF position(old_list IN d)=0 THEN RAISE EXCEPTION 'Unexpected vehicle API definition'; END IF;
 EXECUTE replace(d,old_list,new_list);
END $migration$;

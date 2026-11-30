INSERT INTO xtank.weapon_defs(weapon_id,ruleset_id,display_name,category,damage_shield,damage_hp,cooldown_ms,projectile_speed,range_m,splash_radius,ammo_capacity,config)
SELECT w.id,r.ruleset_id,w.name,'blast',w.damage,w.damage,w.cooldown,w.speed,w.distance,w.splash,w.ammo,w.config::jsonb FROM xtank.rulesets r CROSS JOIN (VALUES
('flak_2','高射炮 II',46,1900,80,125,7.0,12,'{"proximity":3.5,"shieldShare":0.85}'),
('flak_3','高射炮 III',60,2500,70,145,9.0,8,'{"proximity":4.5,"shieldShare":0.45}')
) w(id,name,damage,cooldown,speed,distance,splash,ammo,config) WHERE r.code='prototype_0_2_2' ON CONFLICT(weapon_id) DO NOTHING;
INSERT INTO xtank.shop_offers(offer_key,weapon_id,currency_code,unit_price,quantity,min_level,enabled) VALUES ('flak_2_starter','flak_2','COIN',250,1,1,true),('flak_3_starter','flak_3','COIN',350,1,1,true) ON CONFLICT(offer_key) DO NOTHING;
UPDATE xtank.weapon_defs SET range_m=425,config=config||jsonb_build_object('range',425,'beam',true,'shieldShare',CASE WHEN weapon_id='laser' THEN 0.35 ELSE 0.95 END) WHERE weapon_id IN ('laser','skull_thunder');
DO $migration$
DECLARE f record; d text; original text;
BEGIN
 FOR f IN SELECT p.oid FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='public' AND p.proname IN ('xtank_official_loadout_snapshot','xtank_vehicle_api') LOOP
  d:=pg_get_functiondef(f.oid); original:=d;
  d:=replace(d,$list$'flak','tomahawk'$list$,$list$'flak','flak_2','flak_3','tomahawk'$list$);
  IF d<>original THEN EXECUTE d; END IF;
 END LOOP;
END $migration$;

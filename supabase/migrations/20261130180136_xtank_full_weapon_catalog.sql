INSERT INTO xtank.weapon_defs(weapon_id,ruleset_id,display_name,category,damage_shield,damage_hp,cooldown_ms,projectile_speed,range_m,splash_radius,ammo_capacity,config)
SELECT w.id,r.ruleset_id,w.name,w.category,w.damage,w.damage,w.cooldown,w.speed,w.distance,w.splash,w.ammo,w.config::jsonb FROM xtank.rulesets r CROSS JOIN (VALUES
('emp','EMP 電磁炮','rapid',11,220,145,115,0,-1,'{"name":"EMP 電磁炮","cooldown":0.22,"speed":145,"damage":11,"radius":0.12,"range":115,"splash":0,"ammo":-1,"shieldShare":0.8,"color":8642298}'),
('fireball','火球飛彈','direct',27,820,105,110,0,40,'{"name":"火球飛彈","cooldown":0.82,"speed":105,"damage":27,"radius":0.2,"range":110,"splash":0,"ammo":40,"color":16742195}'),
('assassin','刺客飛彈','direct',39,1050,135,155,0,24,'{"name":"刺客飛彈","cooldown":1.05,"speed":135,"damage":39,"radius":0.17,"range":155,"splash":0,"ammo":24,"color":14342399}'),
('ion_cannon','離子炮','rapid',17,320,130,105,0,60,'{"name":"離子炮","cooldown":0.32,"speed":130,"damage":17,"radius":0.14,"range":105,"splash":0,"ammo":60,"shieldShare":0.95,"color":5888255}'),
('blade','刀鋒機炮','rapid',5,85,160,75,0,180,'{"name":"刀鋒機炮","cooldown":0.085,"speed":160,"damage":5,"radius":0.1,"range":75,"splash":0,"ammo":180,"color":16777215}'),
('laser','雷射炮','laser',44,1150,450,185,0,24,'{"name":"雷射炮","cooldown":1.15,"speed":450,"damage":44,"radius":0.12,"range":185,"splash":0,"ammo":24,"beam":true,"color":16727374}'),
('skull_thunder','骷髏雷射','laser',55,1500,450,190,0,18,'{"name":"骷髏雷射","cooldown":1.5,"speed":450,"damage":55,"radius":0.14,"range":190,"splash":0,"ammo":18,"beam":true,"shieldShare":0.95,"color":11826431}'),
('roller','滾輪炮','blast',43,1700,65,95,5,16,'{"name":"滾輪炮","cooldown":1.7,"speed":65,"damage":43,"radius":0.3,"range":95,"splash":5,"ammo":16,"arc":12,"shieldShare":0.95,"color":7385087}'),
('napalm','凝固汽油彈','blast',48,2400,55,110,9,10,'{"name":"凝固汽油彈","cooldown":2.4,"speed":55,"damage":48,"radius":0.3,"range":110,"splash":9,"ammo":10,"arc":16,"color":16747314}'),
('humming_missile','蜂鳴飛彈','guided',29,1600,80,105,1.5,14,'{"name":"蜂鳴飛彈","cooldown":1.6,"speed":80,"damage":29,"radius":0.2,"range":105,"splash":1.5,"ammo":14,"homing":true,"lockRange":65,"turnRate":2,"color":8450751}'),
('harpoon_missile','魚叉飛彈','guided',48,2900,70,155,2.5,8,'{"name":"魚叉飛彈","cooldown":2.9,"speed":70,"damage":48,"radius":0.25,"range":155,"splash":2.5,"ammo":8,"homing":true,"lockRange":105,"turnRate":2.8,"color":6793215}'),
('nuke','核彈炮','blast',85,5000,45,130,13,3,'{"name":"核彈炮","cooldown":5,"speed":45,"damage":85,"radius":0.45,"range":130,"splash":13,"ammo":3,"arc":22,"color":15131723}'),
('cloaking_mine','隱形地雷','mine',50,1800,0,0,3,4,'{"name":"隱形地雷","cooldown":1.8,"speed":0,"damage":50,"radius":0.25,"range":0,"splash":3,"ammo":4,"mine":true,"hidden":true,"color":8031379}'),
('nitromethane','硝基甲烷彈','blast',38,1450,85,105,4.5,18,'{"name":"硝基甲烷彈","cooldown":1.45,"speed":85,"damage":38,"radius":0.28,"range":105,"splash":4.5,"ammo":18,"arc":10,"shieldShare":0.45,"color":16766556}')
) w(id,name,category,damage,cooldown,speed,distance,splash,ammo,config) WHERE r.code='prototype_0_2_2' ON CONFLICT(weapon_id) DO NOTHING;
INSERT INTO xtank.shop_offers(offer_key,weapon_id,currency_code,unit_price,quantity,min_level,enabled) VALUES
('fireball_starter','fireball','COIN',90,1,1,true),
('assassin_starter','assassin','COIN',180,1,1,true),
('ion_cannon_starter','ion_cannon','COIN',170,1,1,true),
('blade_starter','blade','COIN',130,1,1,true),
('laser_starter','laser','COIN',240,1,1,true),
('skull_thunder_starter','skull_thunder','COIN',300,1,1,true),
('roller_starter','roller','COIN',210,1,1,true),
('napalm_starter','napalm','COIN',280,1,1,true),
('humming_missile_starter','humming_missile','COIN',130,1,1,true),
('harpoon_missile_starter','harpoon_missile','COIN',260,1,1,true),
('nuke_starter','nuke','COIN',500,1,1,true),
('cloaking_mine_starter','cloaking_mine','COIN',160,1,1,true),
('nitromethane_starter','nitromethane','COIN',170,1,1,true)
ON CONFLICT(offer_key) DO NOTHING;
UPDATE xtank.tank_defs SET starting_weapon_id=CASE tank_id WHEN 'D' THEN 'death_knight' WHEN 'R' THEN 'vulcan' WHEN 'H' THEN 'emp' WHEN 'S' THEN 'plasma' ELSE 'hurricane' END WHERE tank_id IN ('X','D','M','R','H','A','O','S');
DO $migration$
DECLARE f record; d text; original text;
BEGIN
 FOR f IN SELECT p.oid FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='public' AND p.proname IN ('xtank_official_loadout_snapshot','xtank_official_vehicle_snapshot','xtank_save_loadout','xtank_vehicle_api') LOOP
  d:=pg_get_functiondef(f.oid); original:=d;
  d:=replace(d,$list$'hurricane','death_knight','vulcan','plasma','chemical','ion_missile','mine','flak','tomahawk'$list$,$list$'hurricane','death_knight','vulcan','plasma','chemical','ion_missile','mine','flak','tomahawk','emp','fireball','assassin','ion_cannon','blade','laser','skull_thunder','roller','napalm','humming_missile','harpoon_missile','nuke','cloaking_mine','nitromethane'$list$);
  d:=replace(d,$list$'hurricane','death_knight','vulcan','plasma','chemical','ion_missile','mine')$list$,$list$'hurricane','death_knight','vulcan','plasma','chemical','ion_missile','mine','flak','tomahawk','emp','fireball','assassin','ion_cannon','blade','laser','skull_thunder','roller','napalm','humming_missile','harpoon_missile','nuke','cloaking_mine','nitromethane')$list$);
  d:=replace(d,$list$'hurricane','death_knight','vulcan','plasma')$list$,$list$'hurricane','death_knight','vulcan','plasma','emp')$list$);
  IF position('INSERT INTO xtank.player_vehicles(player_id,tank_id,name) VALUES(me,kind,nm)' IN d)>0 THEN
   d:=replace(d,'INSERT INTO xtank.player_vehicles(player_id,tank_id,name) VALUES(me,kind,nm)',$body$INSERT INTO xtank.player_vehicles(player_id,tank_id,name,weapons) VALUES(me,kind,nm,jsonb_build_array((SELECT starting_weapon_id FROM xtank.tank_defs WHERE tank_id=kind)))$body$);
  END IF;
  IF d<>original THEN EXECUTE d; END IF;
 END LOOP;
END $migration$;

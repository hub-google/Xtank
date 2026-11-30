-- XTANK 2026-12-01: five special items with official ownership / seven slots.
INSERT INTO xtank.item_defs(item_id,ruleset_id,display_name,category,effect_config)
SELECT v.id,r.ruleset_id,v.name,'consumable',v.effect::jsonb
FROM (SELECT ruleset_id FROM xtank.item_defs LIMIT 1) r CROSS JOIN (VALUES
('battlefield','大戰場','{"scope":"all_enemies","effect":"instant_death","cooldown":90}'),
('vampire','吸血鬼','{"scope":"all_enemies","effect":"hp_leech","damage_per_second":8,"duration_seconds":5,"cooldown":45}'),
('ammo_double','彈藥翻倍','{"scope":"self","effect":"double_current_finite_ammunition","max_ammo":9999,"cooldown":25}'),
('stun','定身','{"scope":"nearest_enemy","effect":"immobilize_and_disarm","duration_seconds":5,"cooldown":30}'),
('slow','減速','{"scope":"nearest_enemy","effect":"speed_multiplier","value":0.5,"duration_seconds":10,"cooldown":25}')
) v(id,name,effect)
ON CONFLICT(item_id) DO UPDATE SET display_name=excluded.display_name,effect_config=excluded.effect_config,enabled=true;
UPDATE xtank.item_defs SET display_name=CASE item_id WHEN 'repair' THEN '自己回血' WHEN 'team_repair' THEN '團隊回血' ELSE display_name END WHERE item_id IN ('repair','team_repair');
INSERT INTO xtank.shop_offers(offer_key,item_id,currency_code,unit_price,quantity,enabled) VALUES
('battlefield_pack','battlefield','COIN',750,1,true),
('vampire_pack','vampire','COIN',350,1,true),
('ammo_double_pack','ammo_double','COIN',180,1,true),
('stun_pack','stun','COIN',240,1,true),
('slow_pack','slow','COIN',180,1,true)
ON CONFLICT(offer_key) DO UPDATE SET item_id=excluded.item_id,unit_price=excluded.unit_price,quantity=excluded.quantity,enabled=excluded.enabled;
DO $patch$
DECLARE f record; d text; original text;
BEGIN
 FOR f IN SELECT p.oid,p.proname FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
 WHERE (n.nspname='public' AND p.proname IN ('xtank_vehicle_api','xtank_official_vehicle_snapshot','xtank_official_loadout_snapshot','xtank_official_item_snapshot','xtank_reserve_match_items','xtank_save_loadout'))
 OR (n.nspname='xtank' AND p.proname='consume_match_items')
 LOOP
  d:=pg_get_functiondef(f.oid);original:=d;
  d:=replace(d,$old$'repair','speed_boost','shield_cell','radar_ping','smoke','team_repair'$old$,
   $new$'repair','speed_boost','shield_cell','radar_ping','smoke','team_repair','battlefield','vampire','ammo_double','stun','slow'$new$);
  d:=replace(d,'jsonb_array_length(it)>6','jsonb_array_length(it)>7');
  d:=replace(d,'count_items>6','count_items>7');
  IF f.proname='xtank_official_vehicle_snapshot' THEN
   d:=replace(d,$needle$'items',it,'upgrades',v.upgrades$needle$,
    $replacement$'items',it,'item_slots',(SELECT coalesce(jsonb_agg(x.value ORDER BY x.ord),'[]'::jsonb)
      FROM jsonb_array_elements_text(v.items) WITH ORDINALITY x(value,ord)
      WHERE it ? x.value),'upgrades',v.upgrades$replacement$);
  END IF;
  IF f.proname='xtank_official_loadout_snapshot' THEN
   d:=replace(d,$needle$'items',v_items,'upgrades',v_upgrades$needle$,
    $replacement$'items',v_items,'item_slots',(SELECT coalesce(jsonb_agg(s.item_id ORDER BY s.slot_number),'[]'::jsonb)
      FROM xtank.loadout_slots s WHERE s.loadout_id=v_loadout AND s.slot_type='item' AND v_items ? s.item_id),
      'upgrades',v_upgrades$replacement$);
  END IF;
  IF d<>original THEN EXECUTE d; END IF;
 END LOOP;
END $patch$;
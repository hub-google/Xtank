-- M1 balance experiment: only change selected, measured cooldowns.
UPDATE xtank.weapon_defs SET cooldown_ms=CASE weapon_id WHEN 'laser' THEN 1550 WHEN 'skull_thunder' THEN 2100 WHEN 'flak' THEN 1200 WHEN 'flak_3' THEN 2100 END WHERE weapon_id IN ('laser','skull_thunder','flak','flak_3');

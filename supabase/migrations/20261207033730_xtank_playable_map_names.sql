-- Keep playable map names consistent with the lobby; preserve existing map IDs and rulesets.
UPDATE public.map_defs SET name = CASE code WHEN 'seoul' THEN '韓國京城' WHEN 'railway' THEN '鐵路迷宮' END WHERE code IN ('seoul','railway');

-- Preserve map IDs, collider versions and rulesets; normalize display names only.
UPDATE xtank.map_defs SET display_name = CASE map_id WHEN 'seoul' THEN '韓國京城' WHEN 'railway' THEN '鐵路迷宮' END WHERE map_id IN ('seoul','railway');

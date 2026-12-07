-- Candidate maps must be registered before signed-in AI/official settlement.
-- No alteration of existing maps, rewards, profiles or history.
INSERT INTO xtank.map_defs(map_id,ruleset_id,display_name,scene_key,collider_version)
SELECT v.code,r.ruleset_id,v.name,v.code,'candidate-1'
FROM xtank.rulesets r
CROSS JOIN (VALUES ('seoul','韓國京城（復刻候選）'),('railway','鐵路迷宮（復刻候選）')) v(code,name)
WHERE r.code='prototype_0_2_2'
ON CONFLICT (map_id) DO NOTHING;

ALTER TABLE xtank.player_vehicles DROP CONSTRAINT player_vehicles_unspent_points_check;
ALTER TABLE xtank.player_vehicles ADD CONSTRAINT player_vehicles_unspent_points_check CHECK (unspent_points>=0);
CREATE OR REPLACE FUNCTION xtank.apply_vehicle_reward()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
DECLARE vid uuid; amount integer; prev integer; total bigint; next_level integer;
BEGIN
 IF NEW.status<>'applied' OR OLD.status='applied' THEN RETURN NEW; END IF;
 SELECT p.vehicle_id,coalesce(p.vehicle_xp,NEW.xp) INTO vid,amount FROM xtank.match_participants p WHERE p.match_id=NEW.match_id AND p.player_id=NEW.player_id;
 IF vid IS NULL OR amount<=0 THEN RETURN NEW; END IF;
 SELECT level,least(10049860,total_xp+amount) INTO prev,total FROM xtank.player_vehicles WHERE vehicle_id=vid AND player_id=NEW.player_id FOR UPDATE;
 IF NOT FOUND THEN RETURN NEW; END IF;
 next_level:=xtank.vehicle_level(total);
 UPDATE xtank.player_vehicles SET total_xp=total,level=next_level,unspent_points=least(2147483647::bigint,unspent_points::bigint+greatest(0,next_level-prev)) WHERE vehicle_id=vid;
 RETURN NEW;
END $function$
;
CREATE OR REPLACE FUNCTION xtank.buy_offer(p_player_id uuid, p_offer_id uuid, p_quantity integer, p_key text)
 RETURNS uuid
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
DECLARE offer xtank.shop_offers%ROWTYPE; old_order xtank.shop_orders%ROWTYPE;
 order_uuid uuid; lvl int; total bigint; kind text; ref text; inv_id uuid; locked_player uuid; v xtank.player_vehicles%ROWTYPE; target_level integer; delta_levels integer; old_n bigint; new_n bigint; new_xp bigint;
BEGIN
 IF p_quantity IS NULL OR p_quantity<1 OR p_quantity>99 OR p_key IS NULL OR length(p_key)=0 THEN
  RAISE EXCEPTION 'INVALID_ORDER';
 END IF;
 -- Same player's concurrent retries must serialize before examining idempotency.
 SELECT player_id INTO locked_player FROM xtank.players WHERE player_id=p_player_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'PLAYER_NOT_FOUND'; END IF;
 SELECT * INTO old_order FROM xtank.shop_orders WHERE idempotency_key=p_key;
 IF FOUND THEN
  IF old_order.player_id<>p_player_id OR old_order.status<>'paid' OR NOT EXISTS(SELECT 1 FROM xtank.shop_order_lines l WHERE l.order_id=old_order.order_id AND l.offer_id=p_offer_id AND l.quantity=p_quantity) THEN RAISE EXCEPTION 'IDEMPOTENCY_CONFLICT'; END IF;
  RETURN old_order.order_id;
 END IF;
 SELECT * INTO offer FROM xtank.shop_offers WHERE offer_id=p_offer_id FOR SHARE;
 IF NOT FOUND OR NOT offer.enabled OR
    (offer.starts_at IS NOT NULL AND offer.starts_at>now()) OR
    (offer.ends_at IS NOT NULL AND offer.ends_at<=now()) THEN
   RAISE EXCEPTION 'OFFER_UNAVAILABLE';
 END IF;
 IF offer.stock_limit IS NOT NULL THEN RAISE EXCEPTION 'STOCK_LIMIT_NOT_IMPLEMENTED'; END IF;
 SELECT level INTO lvl FROM xtank.player_progress WHERE player_id=p_player_id;
 IF lvl IS NULL OR lvl<offer.min_level THEN RAISE EXCEPTION 'LEVEL_TOO_LOW'; END IF;
 total:=offer.unit_price*p_quantity;
 kind:=CASE WHEN offer.weapon_id IS NOT NULL THEN 'weapon' WHEN offer.item_id IS NOT NULL THEN 'item' ELSE 'cosmetic' END;
 ref:=coalesce(offer.weapon_id,offer.item_id,offer.cosmetic_id);
 IF ref='level_potion' AND kind='item' THEN
  IF p_quantity<>1 OR offer.quantity<>1 THEN RAISE EXCEPTION 'LEVEL_POTION_ONE_AT_A_TIME'; END IF;
  SELECT * INTO v FROM xtank.player_vehicles WHERE player_id=p_player_id AND is_selected AND deleted_at IS NULL FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'VEHICLE_NOT_SELECTED'; END IF;
  IF v.level>=999 THEN RAISE EXCEPTION 'VEHICLE_MAX_LEVEL'; END IF;
  target_level:=least(999,v.level+5); delta_levels:=target_level-v.level;
  old_n:=v.level-1;new_n:=target_level-1;
  new_xp:=least(10049860,v.total_xp+new_n*(100+10*(new_n-1))-old_n*(100+10*(old_n-1)));
 END IF;
 IF total>0 THEN
  PERFORM xtank.apply_wallet_delta(p_player_id,offer.currency_code,-total,'shop',p_key,'shop:'||p_key);
 END IF;
 INSERT INTO xtank.shop_orders(player_id,currency_code,total_price,status,idempotency_key,completed_at)
  VALUES(p_player_id,offer.currency_code,total,'paid',p_key,now()) RETURNING order_id INTO order_uuid;
 INSERT INTO xtank.shop_order_lines(order_id,offer_id,item_ref,item_kind,quantity,unit_price)
  VALUES(order_uuid,p_offer_id,ref,kind,p_quantity,offer.unit_price);
 IF ref='level_potion' AND kind='item' THEN
  UPDATE xtank.player_vehicles SET level=target_level,total_xp=new_xp,unspent_points=least(2147483647::bigint,unspent_points::bigint+delta_levels) WHERE vehicle_id=v.vehicle_id AND player_id=p_player_id;
  UPDATE xtank.shop_order_lines SET upgraded_vehicle_id=v.vehicle_id,level_before=v.level,level_after=target_level WHERE order_id=order_uuid;
  RETURN order_uuid;
 END IF;
 INSERT INTO xtank.player_inventory(player_id,weapon_id,item_id,cosmetic_id,quantity)
  VALUES(p_player_id,offer.weapon_id,offer.item_id,offer.cosmetic_id,offer.quantity*p_quantity)
  RETURNING inventory_id INTO inv_id;
 INSERT INTO xtank.inventory_ledger(player_id,inventory_id,item_kind,item_ref,quantity_delta,source_type,source_id,idempotency_key)
  VALUES(p_player_id,inv_id,kind,ref,offer.quantity*p_quantity,'shop',order_uuid::text,'inventory:shop:'||p_key);
 RETURN order_uuid;
END $function$
;
CREATE OR REPLACE FUNCTION public.xtank_vehicle_api(p_action text, p_payload jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE me uuid:=auth.uid(); v xtank.player_vehicles%ROWTYPE; id uuid; kind text; nm text; attr text; lvl integer; points integer; amount integer; ref text; ws jsonb; it jsonb;
BEGIN
 IF me IS NULL OR coalesce(auth.jwt()->>'is_anonymous','false')='true' THEN RAISE EXCEPTION 'LOGIN_REQUIRED'; END IF;
 PERFORM 1 FROM xtank.players WHERE player_id=me AND account_status='active' FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'PLAYER_INACTIVE'; END IF;
 IF p_action='list' THEN
  RETURN jsonb_build_object('vehicles',(SELECT coalesce(jsonb_agg(to_jsonb(x)-'player_id'-'deleted_at' ORDER BY created_at,vehicle_id),'[]'::jsonb) FROM xtank.player_vehicles x WHERE player_id=me AND deleted_at IS NULL),'points',(SELECT unspent_points FROM xtank.player_progress WHERE player_id=me));
 ELSIF p_action='create' THEN
  IF (SELECT count(*) FROM xtank.player_vehicles WHERE player_id=me AND deleted_at IS NULL)>=20 THEN RAISE EXCEPTION 'VEHICLE_LIMIT_20'; END IF;
  kind:=p_payload->>'tank_id';nm:=btrim(p_payload->>'name');
  IF nm IS NULL OR char_length(nm) NOT BETWEEN 1 AND 20 OR nm~'[[:cntrl:]]' THEN RAISE EXCEPTION 'INVALID_VEHICLE_NAME'; END IF;
  IF NOT EXISTS(SELECT 1 FROM xtank.tank_defs WHERE tank_id=kind AND enabled) THEN RAISE EXCEPTION 'INVALID_TANK'; END IF;
  INSERT INTO xtank.player_vehicles(player_id,tank_id,name,weapons) VALUES(me,kind,nm,jsonb_build_array((SELECT starting_weapon_id FROM xtank.tank_defs WHERE tank_id=kind))) RETURNING vehicle_id INTO id;
  RETURN jsonb_build_object('vehicle_id',id);
 END IF;
 id:=(p_payload->>'vehicle_id')::uuid;
 SELECT * INTO v FROM xtank.player_vehicles WHERE vehicle_id=id AND player_id=me AND deleted_at IS NULL FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'VEHICLE_NOT_OWNED'; END IF;
 IF p_action='delete' THEN
  UPDATE xtank.player_vehicles SET deleted_at=clock_timestamp(),is_selected=false WHERE vehicle_id=id AND player_id=me AND deleted_at IS NULL;
 ELSIF p_action='select' THEN
  UPDATE xtank.player_vehicles SET is_selected=false WHERE player_id=me AND is_selected;
  UPDATE xtank.player_vehicles SET is_selected=true WHERE vehicle_id=id;
 ELSIF p_action='upgrade' THEN
  attr:=p_payload->>'attribute';
  IF attr IS NULL OR attr NOT IN ('speed','attack','defense','energy','collision') THEN RAISE EXCEPTION 'INVALID_ATTRIBUTE'; END IF;
  lvl:=coalesce((v.upgrades->>attr)::int,0);
  IF p_payload ? 'amount' THEN
   IF jsonb_typeof(p_payload->'amount') IS DISTINCT FROM 'number' OR coalesce(p_payload->>'amount','') !~ '^[0-9]{1,3}$' THEN RAISE EXCEPTION 'INVALID_UPGRADE_AMOUNT'; END IF;
   amount:=(p_payload->>'amount')::int;
  ELSE amount:=1; END IF;
  IF amount<1 OR amount>998 THEN RAISE EXCEPTION 'INVALID_UPGRADE_AMOUNT'; END IF;
  IF lvl>=998 OR amount>998-lvl THEN RAISE EXCEPTION 'UPGRADE_MAX'; END IF;
  points:=v.unspent_points;
  IF coalesce(points,0)<amount THEN RAISE EXCEPTION 'NO_UPGRADE_POINTS'; END IF;
  UPDATE xtank.player_vehicles SET upgrades=jsonb_set(upgrades,ARRAY[attr],to_jsonb(lvl+amount)),unspent_points=unspent_points-amount WHERE vehicle_id=id AND player_id=me;
 ELSIF p_action='equip' THEN
  ws:=p_payload->'weapons';it:=p_payload->'items';
  IF jsonb_typeof(ws) IS DISTINCT FROM 'array' OR jsonb_typeof(it) IS DISTINCT FROM 'array' THEN RAISE EXCEPTION 'INVALID_LOADOUT'; END IF;
  IF jsonb_array_length(ws) NOT BETWEEN 1 AND 7 OR jsonb_array_length(it)>7 THEN RAISE EXCEPTION 'INVALID_LOADOUT'; END IF;
  IF (SELECT count(DISTINCT value) FROM jsonb_array_elements_text(ws))<>jsonb_array_length(ws) OR (SELECT count(DISTINCT value) FROM jsonb_array_elements_text(it))<>jsonb_array_length(it) THEN RAISE EXCEPTION 'DUPLICATE_SLOT'; END IF;
  FOR ref IN SELECT value FROM jsonb_array_elements_text(ws) LOOP
   IF ref IS NULL OR ref NOT IN ('hurricane','death_knight','vulcan','plasma','chemical','ion_missile','mine','flak','flak_2','flak_3','tomahawk','emp','fireball','assassin','ion_cannon','blade','laser','skull_thunder','roller','napalm','humming_missile','harpoon_missile','nuke','cloaking_mine','nitromethane') OR (ref NOT IN ('hurricane','death_knight','vulcan','plasma','emp') AND NOT EXISTS(SELECT 1 FROM xtank.player_inventory WHERE player_id=me AND weapon_id=ref AND quantity>0)) THEN RAISE EXCEPTION 'WEAPON_NOT_OWNED'; END IF;
  END LOOP;
  FOR ref IN SELECT value FROM jsonb_array_elements_text(it) LOOP
   IF ref IS NULL OR ref NOT IN ('repair','speed_boost','shield_cell','radar_ping','smoke','team_repair','battlefield','vampire','ammo_double','stun','slow') OR NOT EXISTS(SELECT 1 FROM xtank.player_inventory WHERE player_id=me AND item_id=ref AND quantity>0) THEN RAISE EXCEPTION 'ITEM_NOT_OWNED'; END IF;
  END LOOP;
  UPDATE xtank.player_vehicles SET weapons=ws,items=it WHERE vehicle_id=id;
 ELSE RAISE EXCEPTION 'INVALID_ACTION'; END IF;
 RETURN jsonb_build_object('ok',true);
END $function$
;

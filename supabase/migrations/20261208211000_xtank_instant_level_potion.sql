ALTER TABLE xtank.shop_order_lines ADD COLUMN IF NOT EXISTS upgraded_vehicle_id uuid REFERENCES xtank.player_vehicles(vehicle_id), ADD COLUMN IF NOT EXISTS level_before integer, ADD COLUMN IF NOT EXISTS level_after integer;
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
  UPDATE xtank.player_vehicles SET level=target_level,total_xp=new_xp,unspent_points=least(998,unspent_points+delta_levels) WHERE vehicle_id=v.vehicle_id AND player_id=p_player_id;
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
INSERT INTO xtank.item_defs(item_id,ruleset_id,display_name,category,is_consumable,max_stack,effect_config,source_status,enabled)
SELECT 'level_potion',ruleset_id,'升級藥','consumable',true,1,'{"instant_on_purchase":true,"levels":5}'::jsonb,'P',true FROM xtank.item_defs WHERE item_id='repair' ON CONFLICT(item_id) DO NOTHING;
INSERT INTO xtank.shop_offers(offer_key,item_id,currency_code,unit_price,quantity,min_level,enabled) VALUES('level_potion_instant','level_potion','COIN',500,1,1,true) ON CONFLICT(offer_key) DO NOTHING;

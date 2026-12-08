CREATE OR REPLACE FUNCTION xtank.buy_offer(p_player_id uuid, p_offer_id uuid, p_quantity integer, p_key text)
 RETURNS uuid
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
DECLARE offer xtank.shop_offers%ROWTYPE; old_order xtank.shop_orders%ROWTYPE;
 order_uuid uuid; lvl int; total bigint; kind text; ref text; inv_id uuid; locked_player uuid; v xtank.player_vehicles%ROWTYPE; target_level integer; delta_levels integer; old_n bigint; new_n bigint; new_xp bigint;
BEGIN
 IF p_quantity IS NULL OR p_quantity<1 OR p_quantity>999 OR p_key IS NULL OR length(p_key)=0 THEN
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
 total:=offer.unit_price::bigint*p_quantity;
 kind:=CASE WHEN offer.weapon_id IS NOT NULL THEN 'weapon' WHEN offer.item_id IS NOT NULL THEN 'item' ELSE 'cosmetic' END;
 ref:=coalesce(offer.weapon_id,offer.item_id,offer.cosmetic_id);
 IF ref='level_potion' AND kind='item' THEN
  IF offer.quantity<>1 THEN RAISE EXCEPTION 'INVALID_POTION_PACK'; END IF;
  SELECT * INTO v FROM xtank.player_vehicles WHERE player_id=p_player_id AND is_selected AND deleted_at IS NULL FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'VEHICLE_NOT_SELECTED'; END IF;
  IF v.level>=999 THEN RAISE EXCEPTION 'VEHICLE_MAX_LEVEL'; END IF;
  IF p_quantity>(999-v.level+4)/5 THEN RAISE EXCEPTION 'POTION_QUANTITY_EXCEEDS_LEVEL_CAP'; END IF;
  target_level:=least(999,v.level+5*p_quantity); delta_levels:=target_level-v.level;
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
END $function$;

CREATE TABLE IF NOT EXISTS xtank.shop_checkout_receipts (
 player_id uuid NOT NULL REFERENCES xtank.players(player_id) ON DELETE CASCADE,
 checkout_key uuid NOT NULL, payload jsonb NOT NULL, order_ids jsonb NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(player_id,checkout_key)
);
ALTER TABLE xtank.shop_checkout_receipts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON xtank.shop_checkout_receipts FROM PUBLIC, anon, authenticated;
CREATE OR REPLACE FUNCTION public.xtank_shop_checkout(p_key uuid,p_lines jsonb,p_vehicle_id uuid DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE me uuid:=auth.uid(); line jsonb; offer xtank.shop_offers%ROWTYPE; qty integer;
 old_receipt xtank.shop_checkout_receipts%ROWTYPE; payload jsonb; ids jsonb:='[]'::jsonb; oid uuid; selected_id uuid;
BEGIN
 IF me IS NULL THEN RAISE EXCEPTION 'AUTH_REQUIRED'; END IF;
 IF p_key IS NULL OR p_lines IS NULL OR jsonb_typeof(p_lines)<>'array' OR jsonb_array_length(p_lines) NOT BETWEEN 1 AND 100 OR length(p_lines::text)>40000 THEN RAISE EXCEPTION 'INVALID_ORDER'; END IF;
 PERFORM 1 FROM xtank.players WHERE player_id=me AND account_status='active' FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'ACCOUNT_NOT_ACTIVE'; END IF;
 SELECT jsonb_build_object('lines',jsonb_agg(x ORDER BY x->>'offer_id'),'vehicle_id',p_vehicle_id) INTO payload FROM jsonb_array_elements(p_lines) x;
 SELECT * INTO old_receipt FROM xtank.shop_checkout_receipts WHERE player_id=me AND checkout_key=p_key;
 IF FOUND THEN
  IF old_receipt.payload<>payload THEN RAISE EXCEPTION 'IDEMPOTENCY_CONFLICT'; END IF;
  RETURN jsonb_build_object('ok',true,'order_ids',old_receipt.order_ids);
 END IF;
 IF (SELECT count(DISTINCT x->>'offer_id') FROM jsonb_array_elements(p_lines) x)<>jsonb_array_length(p_lines) THEN RAISE EXCEPTION 'DUPLICATE_OFFER'; END IF;
 FOR line IN SELECT x FROM jsonb_array_elements(p_lines) x ORDER BY x->>'offer_id' LOOP
  IF jsonb_typeof(line)<>'object' OR jsonb_typeof(line->'quantity') IS DISTINCT FROM 'number' OR (line->>'quantity') !~ '^[0-9]{1,3}$' THEN RAISE EXCEPTION 'INVALID_ORDER'; END IF;
  qty:=(line->>'quantity')::integer;
  IF qty NOT BETWEEN 1 AND 999 THEN RAISE EXCEPTION 'INVALID_ORDER'; END IF;
  SELECT * INTO offer FROM xtank.shop_offers WHERE offer_id=(line->>'offer_id')::uuid FOR SHARE;
  IF NOT FOUND THEN RAISE EXCEPTION 'OFFER_UNAVAILABLE'; END IF;
  IF offer.unit_price IS DISTINCT FROM (line->>'unit_price')::bigint OR offer.currency_code IS DISTINCT FROM line->>'currency_code' OR offer.quantity IS DISTINCT FROM (line->>'pack_quantity')::integer THEN RAISE EXCEPTION 'OFFER_CHANGED'; END IF;
  IF offer.item_id='level_potion' THEN
   SELECT vehicle_id INTO selected_id FROM xtank.player_vehicles WHERE player_id=me AND is_selected AND deleted_at IS NULL FOR UPDATE;
   IF selected_id IS NULL OR selected_id IS DISTINCT FROM p_vehicle_id THEN RAISE EXCEPTION 'VEHICLE_SELECTION_CHANGED'; END IF;
  END IF;
  oid:=xtank.buy_offer(me,offer.offer_id,qty,'cart:'||me::text||':'||p_key::text||':'||offer.offer_id::text);
  ids:=ids||jsonb_build_array(oid);
 END LOOP;
 INSERT INTO xtank.shop_checkout_receipts(player_id,checkout_key,payload,order_ids) VALUES(me,p_key,payload,ids);
 RETURN jsonb_build_object('ok',true,'order_ids',ids);
END $$;
REVOKE ALL ON FUNCTION public.xtank_shop_checkout(uuid,jsonb,uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.xtank_shop_checkout(uuid,jsonb,uuid) TO authenticated;

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../src/account.js',import.meta.url),'utf8');
const sql=readFileSync(new URL('../supabase/migrations/20261208225500_xtank_bulk_cart_checkout.sql',import.meta.url),'utf8');
test('bulk shop uses the same RPC for direct and cart checkout',()=>{assert.match(source,/rpcNamed\('xtank_shop_checkout'/);assert.match(source,/submitShop\(\[shopLine\(o,qty\)\]\)/);assert.match(source,/shopCheckout/);assert.match(sql,/p_quantity>999/);assert.match(sql,/IDEMPOTENCY_CONFLICT/);});

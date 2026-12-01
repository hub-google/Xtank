// Pure inventory-to-HUD mapping. The server remains authoritative for weapons.
import {WEAPONS} from './simulation.js';

export const LEGACY_WEAPON_KEYS=Object.freeze(['hurricane','death_knight','vulcan','plasma','chemical','ion_missile','mine']);

export function battleWeaponKeys(allowed,preferred){
 const allWeaponKeys=new Set(Object.keys(WEAPONS));
 if(allowed!==null&&allowed!==undefined){
  // The official roster can equip 1–7 weapons. Never display free legacy
  // weapons that this vehicle did not actually equip or purchase.
  return [...new Set([...allowed].filter(id=>allWeaponKeys.has(id)))].slice(0,7);
 }
 // Only local practice retains its historical seven quick-select slots.
 const keys=[...LEGACY_WEAPON_KEYS];
 if(preferred==='flak')keys[4]='flak';
 if(preferred==='tomahawk')keys[5]='tomahawk';
 else if(allWeaponKeys.has(preferred)&&!keys.includes(preferred))keys[4]=preferred;
 return keys;
}

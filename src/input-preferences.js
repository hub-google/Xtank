// Shared browser/guest preferences; never trust out-of-range stored values.
export function normalizeSensitivity(value){
 const number=Number(value);
 return value==null||value===''||!Number.isFinite(number)?1:Math.round(Math.max(.1,Math.min(10,number))*10)/10;
}
export function normalizeVolume(value){
 const number=Number(value);
 return value==null||value===''||!Number.isFinite(number) ? .7 :Math.max(0,Math.min(1,number));
}
export function readInputPreference(key,normalize,fallback,storage){
 try{const value=(storage??globalThis.localStorage).getItem(key);return value===null?fallback:normalize(value);}catch{return fallback;}
}
export function saveInputPreference(key,value,storage){
 try{(storage??globalThis.localStorage).setItem(key,String(value));}catch{}
 return value;
}
export function aimDelta(delta,base,sensitivity){
 const value=Number(delta);
 return Math.max(-150,Math.min(150,Number.isFinite(value)?value:0))*base*normalizeSensitivity(sensitivity);
}

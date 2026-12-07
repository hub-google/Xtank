export const MAX_LEVEL=999;
export const MAX_XP=10049860;
export const normalizeLevel=n=>Math.max(1,Math.min(MAX_LEVEL,Math.trunc(Number(n)||1)));
export const levelThreshold=level=>{const n=normalizeLevel(level)-1;return n*(100+10*(n-1));};
export function xpProgress(xp){const total=Math.max(0,Math.min(MAX_XP,Math.trunc(Number(xp)||0)));const level=normalizeLevel(1+Math.floor((Math.sqrt(8100+40*total)-90)/20));const current=total-levelThreshold(level);const required=level===MAX_LEVEL?0:levelThreshold(level+1)-levelThreshold(level);return {level,total,current,required,percent:required?100*current/required:100};}
export function killXp(attacker,victim){const a=normalizeLevel(attacker),v=normalizeLevel(victim);return Math.max(10,Math.floor((100+5*(v-1))*(1+Math.max(0,v-a)/20)*Math.max(.1,1-Math.max(0,a-v)/Math.max(1,a))));}
export const FLAG_XP=200;
// Existing first ten upgrades retain their exact effects; later points have diminishing marginal power.
export function effectiveUpgrade(points){const p=Math.max(0,Math.min(998,Number(points)||0));return p<=10?p:10+(p-10)/50;}

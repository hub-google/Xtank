// Original UI vector artwork, not official game assets.
import {WEAPONS} from './simulation.js';
const shapes={
 rocket:'<path d="M32 5 Q45 20 43 32 V54 H21 V32 Q19 20 32 5Z" fill="#b9c3cb"/><path d="M32 5 V54 H43 V32 Q45 20 32 5Z" fill="#65727e"/><path d="M21 40 L9 60 L21 55 M43 40 L55 60 L43 55" fill="#a6b2bf"/><path d="M26 54 H38 V61 H26Z" fill="currentColor"/>',
 mine:'<ellipse cx="32" cy="42" rx="25" ry="14" fill="#535d66"/><ellipse cx="32" cy="34" rx="25" ry="14" fill="#b4bdc6"/><ellipse cx="32" cy="30" rx="12" ry="7" fill="#222a32"/><circle cx="32" cy="30" r="5" fill="currentColor"/>',
 beam:'<path d="M6 44 L34 16 L49 31 L21 59Z" fill="#65727e"/><path d="M28 18 L40 6 L57 23 L45 35Z" fill="#b4bdc6"/><path d="M45 10 L55 0 L64 9 L54 19Z" fill="currentColor"/><path d="M12 49 L38 23" stroke="currentColor" stroke-width="3"/>',
 flak:'<circle cx="32" cy="32" r="25" fill="#b4bdc6"/><circle cx="32" cy="32" r="21" fill="#535d66"/>'+Array.from({length:6},(_,i)=>'<circle cx="'+(32+13*Math.cos(i*Math.PI/3))+'" cy="'+(32+13*Math.sin(i*Math.PI/3))+'" r="5" fill="#181d22"/>').join('')+'<circle cx="32" cy="32" r="5" fill="currentColor"/>',
 cannon:'<path d="M6 40 L33 15 L56 38 L32 62Z" fill="#535d66"/><path d="M15 34 L35 14 L46 25 L26 45Z M34 18 L49 3 L61 15 L46 30Z" fill="#b4bdc6"/><path d="M50 6 L58 14" stroke="currentColor" stroke-width="4"/>',
 orb:'<circle cx="32" cy="32" r="26" fill="#535d66"/><circle cx="32" cy="32" r="19" fill="currentColor"/><circle cx="26" cy="25" r="7" fill="#fff" opacity=".65"/>',
 repair:'<rect x="7" y="12" width="50" height="42" rx="5" fill="#b4bdc6"/><path d="M25 20 H39 V28 H48 V40 H39 V48 H25 V40 H16 V28 H25Z" fill="currentColor"/>',
 shield:'<path d="M32 4 L57 14 V33 Q52 52 32 61 Q12 52 7 33 V14Z" fill="#535d66"/><path d="M32 11 L49 18 V33 Q45 47 32 53 Q19 47 15 33 V18Z" fill="currentColor"/>',
 radar:'<circle cx="32" cy="32" r="26" fill="#535d66"/><circle cx="32" cy="32" r="19" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="32" cy="32" r="10" fill="none" stroke="currentColor"/><path d="M32 32 L52 13 M6 32 H58 M32 6 V58" stroke="currentColor" stroke-width="2"/><circle cx="43" cy="40" r="3" fill="currentColor"/>',
 boost:'<path d="M6 10 L30 32 L6 54 H22 L46 32 L22 10Z M32 10 L56 32 L32 54 H42 L64 32 L42 10Z" fill="currentColor"/>',
 smoke:'<path d="M9 42 Q1 27 19 23 Q18 8 35 15 Q48 5 51 23 Q67 23 58 40 Q66 54 46 54 H18 Q4 54 9 42Z" fill="#b4bdc6"/>'
};
export function equipmentIcon(id){
 const w=WEAPONS[id];let shape='orb',color='#9dd7e4';
 if(w){color=Number.isInteger(w.color)?'#'+w.color.toString(16).padStart(6,'0'):'#e7c66a';shape=w.mine?'mine':w.beam?'beam':/flak|vulcan|blade/.test(id)?'flak':/plasma|emp|ion_cannon/.test(id)?'orb':/missile|hurricane|death_knight|tomahawk|fireball|assassin/.test(id)?'rocket':'cannon';}
 else if(/repair/.test(id)){shape='repair';color='#e85054';}else if(/shield/.test(id)){shape='shield';color='#4ca5e7';}else if(/radar/.test(id)){shape='radar';color='#6ee9a0';}else if(/boost/.test(id)){shape='boost';color='#e8c458';}else if(/smoke/.test(id))shape='smoke';
 return '<svg class="equipment-icon" viewBox="0 0 64 64" aria-hidden="true" style="color:'+color+'" stroke="#ecf2f5" stroke-width=".7" stroke-linejoin="round">'+shapes[shape]+'</svg>';
}

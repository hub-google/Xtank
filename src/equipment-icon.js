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
 smoke:'<path d="M9 42 Q1 27 19 23 Q18 8 35 15 Q48 5 51 23 Q67 23 58 40 Q66 54 46 54 H18 Q4 54 9 42Z" fill="#b4bdc6"/>',
 team_repair:'<path d="M32 8 L52 19 V44 L32 56 L12 44 V19Z" fill="#536477"/><path d="M27 17 H37 V27 H47 V37 H37 V47 H27 V37 H17 V27 H27Z" fill="currentColor"/><circle cx="32" cy="32" r="26" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="5 4"/>',
 battlefield:'<path d="M32 2 L37 22 L55 10 L45 29 L63 33 L43 38 L52 56 L35 45 L27 62 L23 43 L6 55 L16 37 L1 27 L23 27Z" fill="currentColor"/><path d="M28 25 L37 25 L32 37Z" fill="#1c252e"/><circle cx="32" cy="34" r="7" fill="none" stroke="#1c252e" stroke-width="3"/>',
 vampire:'<path d="M8 13 Q20 15 28 25 L32 12 L36 25 Q44 15 56 13 L51 38 Q39 45 32 58 Q25 45 13 38Z" fill="currentColor"/><path d="M21 27 L27 30 L23 36 M43 27 L37 30 L41 36" fill="none" stroke="#1a1725" stroke-width="3"/><path d="M27 44 L31 51 L33 44 L37 51" stroke="#fff2f2" stroke-width="2" fill="none"/>',
 ammo_double:'<rect x="9" y="10" width="18" height="37" rx="3" fill="#66717b"/><path d="M9 15 L18 5 L27 15Z" fill="currentColor"/><rect x="37" y="10" width="18" height="37" rx="3" fill="#66717b"/><path d="M37 15 L46 5 L55 15Z" fill="currentColor"/><path d="M16 54 H48 M32 48 V60" stroke="currentColor" stroke-width="4"/><path d="M7 55 H12 M52 55 H57" stroke="#e8f1fc" stroke-width="3"/>',
 stun:'<path d="M39 2 L14 34 H29 L20 62 L52 26 H36Z" fill="currentColor"/><circle cx="32" cy="33" r="25" fill="none" stroke="#a7d9ff" stroke-width="2" stroke-dasharray="4 5"/>',
 slow:'<circle cx="32" cy="32" r="26" fill="#3b5263"/><path d="M32 15 V33 L43 39" stroke="currentColor" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M12 12 L19 12 M45 12 L52 12 M15 52 L22 52 M42 52 L49 52" stroke="currentColor" stroke-width="3"/><path d="M16 43 Q32 56 48 43" stroke="currentColor" stroke-width="2.5" fill="none"/>',
 harpoon:'<path d="M32 4 L40 25 L36 25 L36 58 H28 V25 H24Z" fill="#b4cbd5"/><path d="M32 21 L15 17 L9 27 L24 29 M32 21 L49 17 L55 27 L40 29" fill="currentColor"/><path d="M29 38 H35" stroke="#242b33" stroke-width="3"/>',
 nuclear:'<ellipse cx="32" cy="28" rx="17" ry="22" fill="#667b6f"/><path d="M20 17 Q32 6 44 17 L40 46 H24Z" fill="#b3c2aa"/><path d="M15 32 H49" stroke="#ffce49" stroke-width="7"/><path d="M32 24 L38 34 H26Z" fill="#232b22"/><circle cx="32" cy="32" r="3" fill="#232b22"/>',
 laser:'<path d="M5 39 L51 9 L58 18 L18 53Z" fill="#546875"/><path d="M11 38 L52 8" stroke="currentColor" stroke-width="7" stroke-linecap="round"/><path d="M33 16 L59 3 M33 29 L62 26" stroke="currentColor" stroke-width="2.5"/>',
 invis_mine:'<path d="M32 7 L58 25 V42 L32 58 L6 42 V25Z" stroke="currentColor" stroke-width="3.5" stroke-dasharray="5 4" fill="none"/><circle cx="32" cy="32" r="10" fill="#728694" opacity=".45"/><path d="M15 34 Q32 18 49 34 Q32 48 15 34Z" stroke="currentColor" fill="none"/>',

};
export function equipmentIcon(id){
 const w=WEAPONS[id];
 let shape='orb',color='#9dd7e4';
 if(w){
  color=Number.isInteger(w.color)?'#'+w.color.toString(16).padStart(6,'0'):'#e7c66a';
  if(id==='harpoon_missile')shape='harpoon';
  else if(id==='nuke')shape='nuclear';
  else if(id==='cloaking_mine')shape='invis_mine';
  else if(w.mine)shape='mine';
  else if(w.beam)shape='laser';
  else if(w.proximity)shape='flak';
  else if(/vulcan|blade/.test(id))shape='flak';
  else if(/plasma|emp|ion_cannon/.test(id))shape='orb';
  else if(/missile|hurricane|death_knight|tomahawk|fireball|assassin/.test(id))shape='rocket';
  else shape='cannon';
 }else{
  const itemShapes={
   repair:'repair',team_repair:'team_repair',shield_cell:'shield',
   radar_ping:'radar',speed_boost:'boost',smoke:'smoke',
   battlefield:'battlefield',vampire:'vampire',ammo_double:'ammo_double',
   stun:'stun',slow:'slow'
  };
  const colors={
   repair:'#ed6865',team_repair:'#50d4a4',shield_cell:'#4ca5e7',
   radar_ping:'#6ee9a0',speed_boost:'#e8c458',smoke:'#b8c7d5',
   battlefield:'#ff6d57',vampire:'#be75f3',ammo_double:'#f8d568',
   stun:'#7cc7ff',slow:'#6de7dd'
  };
  shape=itemShapes[id]||shape;
  color=colors[id]||color;
 }
 return '<svg class="equipment-icon" viewBox="0 0 64 64" aria-hidden="true" style="color:'+color+'" stroke="#ecf2f5" stroke-width=".7" stroke-linejoin="round">'+shapes[shape]+'</svg>';
}

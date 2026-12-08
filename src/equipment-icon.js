// Original UI vector artwork, not official game assets.
import {WEAPONS} from './simulation.js';
const shapes={
 level_potion:'<rect x="23" y="5" width="18" height="9" rx="2" fill="#b9c3cb"/><path d="M25 14 H39 V22 L49 32 V54 Q49 59 44 59 H20 Q15 59 15 54 V32 L25 22Z" fill="#43576c"/><path d="M20 35 H44 V53 H20Z" fill="currentColor"/><path d="M32 22 L22 34 H28 V44 H36 V34 H42Z" fill="#fff4b7"/><text x="32" y="54" text-anchor="middle" font-size="12" font-weight="bold" fill="#172332" stroke="none">+5</text>',
 rocket:'<path d="M32 5 Q45 20 43 32 V54 H21 V32 Q19 20 32 5Z" fill="#b9c3cb"/><path d="M32 5 V54 H43 V32 Q45 20 32 5Z" fill="#65727e"/><path d="M21 40 L9 60 L21 55 M43 40 L55 60 L43 55" fill="#a6b2bf"/><path d="M26 54 H38 V61 H26Z" fill="currentColor"/>',
 mine:'<ellipse cx="32" cy="42" rx="25" ry="14" fill="#535d66"/><ellipse cx="32" cy="34" rx="25" ry="14" fill="#b4bdc6"/><ellipse cx="32" cy="30" rx="12" ry="7" fill="#222a32"/><circle cx="32" cy="30" r="5" fill="currentColor"/>',
 beam:'<path d="M6 44 L34 16 L49 31 L21 59Z" fill="#65727e"/><path d="M28 18 L40 6 L57 23 L45 35Z" fill="#b4bdc6"/><path d="M45 10 L55 0 L64 9 L54 19Z" fill="currentColor"/><path d="M12 49 L38 23" stroke="currentColor" stroke-width="3"/>',
 flak:'<circle cx="32" cy="32" r="25" fill="#b4bdc6"/><circle cx="32" cy="32" r="21" fill="#535d66"/>'+Array.from({length:6},(_,i)=>'<circle cx="'+(32+13*Math.cos(i*Math.PI/3))+'" cy="'+(32+13*Math.sin(i*Math.PI/3))+'" r="5" fill="#181d22"/>').join('')+'<circle cx="32" cy="32" r="5" fill="currentColor"/>',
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

 // Broad, deliberately distinct pictograms for the fictional arsenal. The
 // silhouette survives high contrast and the 16px in-match slot.
 knight:'<path d="M7 14 L23 21 L32 6 L41 21 L57 14 L53 43 L42 59 H22 L11 43Z" fill="#8493a3"/><path d="M16 30 L27 34 L25 42 L16 38 M48 30 L37 34 L39 42 L48 38" fill="#151d28"/><path d="M28 48 H36 V55 H28Z" fill="currentColor"/>',
 ion_dart:'<path d="M42 3 L12 36 H27 L19 61 L53 26 H36Z" fill="currentColor"/><path d="M8 18 H22 M44 47 H58" stroke="#c8d6e3" stroke-width="6" stroke-linecap="round"/>',
 axe_mark:'<path d="M16 9 H48 L58 24 L42 43 L32 31 L22 43 L6 24Z" fill="#a7b3c0"/><path d="M26 36 L32 41 L38 36 V60 H26Z" fill="currentColor"/><path d="M17 23 H47" stroke="#333c4b" stroke-width="4"/>',
 comet:'<path d="M57 22 Q60 36 50 47 Q39 61 24 57 Q13 54 19 43 L7 46 L16 33 L4 28 L25 24 L14 13 L34 14 L28 5 Q49 8 57 22Z" fill="currentColor"/><path d="M46 44 Q39 53 28 48 Q25 43 32 36 Q42 35 46 44Z" fill="#e4e9ef"/>',
 phantom:'<path d="M32 4 Q56 10 54 35 L57 57 L44 50 L32 59 L20 50 L7 57 L10 35 Q8 10 32 4Z" fill="#a7b3c8"/><path d="M17 30 Q24 19 31 32 L23 39Z M47 30 Q40 19 33 32 L41 39Z" fill="#182133"/><path d="M28 45 L32 39 L36 45Z" fill="currentColor"/>',
 humming:'<path d="M22 18 Q5 18 4 32 Q4 43 22 39 L19 31Z M42 18 Q59 18 60 32 Q60 43 42 39 L45 31Z" fill="#c9d6e1"/><path d="M32 4 L42 20 V44 L32 60 L22 44 V20Z" fill="currentColor"/><path d="M26 27 H38 M26 38 H38" stroke="#3b4650" stroke-width="4"/>',
 triple:'<path d="M8 14 H26 V29 H8Z M8 39 H26 V54 H8Z M24 25 H48 V43 H24Z M47 16 H57 V52 H47Z" fill="#a7b2bf"/><path d="M10 27 H29 M10 52 H29" stroke="currentColor" stroke-width="5"/><circle cx="49" cy="34" r="5" fill="#1c2530"/>',
 flak_dual:'<circle cx="19" cy="32" r="15" fill="#8899a9"/><circle cx="45" cy="32" r="15" fill="#b4bdc6"/><path d="M19 22 L26 32 L19 42 L12 32Z M45 22 L52 32 L45 42 L38 32Z" fill="currentColor"/><path d="M27 13 H37 M27 51 H37" stroke="#596a78" stroke-width="5" stroke-linecap="round"/>',
 flak_triad:'<path d="M32 5 L62 55 H2Z" fill="#8393a1"/><path d="M32 17 L53 50 H11Z" fill="#293440"/><path d="M32 21 L38 31 H26Z M23 35 L29 45 H17Z M41 35 L47 45 H35Z" fill="currentColor"/>',
 blade_fan:'<path d="M56 6 Q34 25 16 57 L6 60 Q16 26 36 13Z M44 22 L60 17 Q44 37 30 60 L21 60 Q33 32 44 22Z" fill="#dae4ee"/><path d="M13 56 L41 28 M27 56 L51 31" stroke="#526474" stroke-width="4"/>',
 reagent:'<path d="M23 5 H41 V11 H37 V27 L52 47 Q56 56 46 60 H18 Q8 56 12 47 L27 27 V11 H23Z" fill="#a7b3bc"/><path d="M17 48 L24 38 H40 L47 48 Q48 54 42 54 H22 Q16 54 17 48Z" fill="currentColor"/><circle cx="31" cy="45" r="3" fill="#253043"/>',
 roller_drum:'<path d="M9 22 H47 Q58 22 58 32 Q58 44 47 47 H9Z" fill="#9aaab6"/><ellipse cx="12" cy="34" rx="9" ry="16" fill="#536677"/><path d="M25 24 L19 45 M37 24 L31 45 M49 24 L43 45" stroke="currentColor" stroke-width="5"/><path d="M12 14 H37 M12 54 H37" stroke="#c7d3de" stroke-width="4" stroke-linecap="round"/>',
 falling_flame:'<path d="M17 56 Q5 41 20 25 Q20 35 25 37 Q37 24 34 6 Q51 19 46 37 L54 29 Q61 49 45 59Z" fill="currentColor"/><path d="M28 59 Q18 49 31 39 Q32 47 37 39 Q48 49 39 59Z" fill="#dee5ee"/>',
 angular_burst:'<path d="M31 2 L39 23 L60 13 L51 33 L62 49 L42 47 L31 62 L22 46 L2 50 L13 33 L5 14 L23 23Z" fill="#99a7b8"/><path d="M31 19 L42 32 L31 45 L20 32Z" fill="currentColor"/>',
 wave:'<path d="M4 47 Q9 22 24 19 Q36 13 43 30 Q49 45 60 24 V37 Q50 58 36 40 Q30 30 24 33 Q16 35 12 48Z" fill="currentColor"/><path d="M5 56 H25 M42 13 H60" stroke="#aabac8" stroke-width="7" stroke-linecap="round"/>',
 skull:'<path d="M32 5 Q52 5 57 21 Q62 35 49 43 L46 57 H18 L15 43 Q2 35 7 21 Q12 5 32 5Z" fill="#b6c3d0"/><path d="M14 26 Q22 19 28 25 L26 35 H16Z M50 26 Q42 19 36 25 L38 35 H48Z" fill="#273544"/><path d="M24 46 H40 M31 43 V53" stroke="currentColor" stroke-width="4"/>',

};
const weaponShapes=Object.freeze({
 hurricane:'rocket',vulcan:'triple',chemical:'reagent',death_knight:'knight',
 plasma:'orb',ion_missile:'ion_dart',flak:'flak',flak_2:'flak_dual',flak_3:'flak_triad',
 tomahawk:'axe_mark',emp:'wave',fireball:'comet',assassin:'phantom',ion_cannon:'beam',
 blade:'blade_fan',laser:'laser',skull_thunder:'skull',roller:'roller_drum',napalm:'falling_flame',
 humming_missile:'humming',harpoon_missile:'harpoon',nuke:'nuclear',cloaking_mine:'invis_mine',
 nitromethane:'angular_burst',mine:'mine'
});
export function equipmentIcon(id){
 const w=WEAPONS[id];
 let shape='orb',color='#9dd7e4';
 if(w){
  color=Number.isInteger(w.color)?'#'+w.color.toString(16).padStart(6,'0'):'#e7c66a';
  shape=weaponShapes[id]||shape;
 }else{
  const itemShapes={
   repair:'repair',team_repair:'team_repair',shield_cell:'shield',
   radar_ping:'radar',speed_boost:'boost',smoke:'smoke',
   battlefield:'battlefield',vampire:'vampire',ammo_double:'ammo_double',
   stun:'stun',slow:'slow',level_potion:'level_potion'
  };
  const colors={
   repair:'#ed6865',team_repair:'#50d4a4',shield_cell:'#4ca5e7',
   radar_ping:'#6ee9a0',speed_boost:'#e8c458',smoke:'#b8c7d5',
   battlefield:'#ff6d57',vampire:'#be75f3',ammo_double:'#f8d568',
   stun:'#7cc7ff',slow:'#6de7dd',level_potion:'#edc55e'
  };
  shape=itemShapes[id]||shape;
  color=colors[id]||color;
 }
 return '<svg class="equipment-icon" viewBox="0 0 64 64" aria-hidden="true" style="color:'+color+'" stroke="#ecf2f5" stroke-width=".7" stroke-linejoin="round">'+shapes[shape]+'</svg>';
}

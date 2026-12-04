// Original procedurally synthesized effects; no external audio files.
// Distinct synthesized signatures for the full weapon roster; these are
// original SFX, not samples from the early-2000s X-TANK client.
// Tuple = opening frequency, ending frequency, duration, loudness, noise duration, noise filter.
import {engineMix} from './engine-audio.js';
export const WEAPON_AUDIO=Object.freeze({
 hurricane:[320,75,.19,.13,.10,720],
 vulcan:[490,100,.052,.083,.030,1700],
 chemical:[195,60,.23,.14,.16,690],
 death_knight:[670,130,.19,.16,.08,1500],
 plasma:[925,210,.09,.11,.020,2500],
 ion_missile:[530,48,.31,.17,.13,1300],
 flak:[245,34,.35,.18,.21,430],
 flak_2:[350,43,.40,.18,.23,610],
 flak_3:[180,30,.50,.22,.29,390],
 tomahawk:[390,65,.40,.18,.16,1150],
 emp:[980,85,.24,.16,.045,2400],
 fireball:[520,135,.26,.14,.15,820],
 assassin:[740,105,.18,.15,.047,1900],
 ion_cannon:[1200,110,.29,.16,.055,2200],
 blade:[610,220,.05,.088,.030,2700],
 laser:[1550,390,.12,.13,.016,3600],
 skull_thunder:[1230,90,.21,.20,.080,3000],
 roller:[140,35,.40,.19,.28,380],
 napalm:[230,40,.48,.21,.34,590],
 humming_missile:[765,285,.23,.15,.10,1250],
 harpoon_missile:[510,55,.34,.18,.15,950],
 nuke:[95,24,.77,.26,.48,320],
 cloaking_mine:[130,60,.17,.13,.05,520],
 nitromethane:[260,51,.32,.19,.23,550],
 mine:[120,55,.14,.12,.08,460]
});
// Original abstract skill cues; preserve the prior cue as the unknown fallback.
const GENERIC_ABILITY_AUDIO=[310,950,.25,.15,'triangle'];
const ABILITY_AUDIO=Object.freeze({
 nitro:[230,655,.27,.10,'sawtooth'],
 accel:[420,1220,.16,.11,'triangle'],
 defense:[430,140,.28,.12,'sine'],
 radar:[1280,1030,.12,.095,'sine'],
 invisible:[560,235,.42,.08,'sine']
});
export const battleAudio={
 ctx:null,volume:.7,last:{},master:null,engine:null,
 unlock(){
  const C=window.AudioContext||window.webkitAudioContext;if(!C)return;
  if(!this.ctx){try{this.ctx=new C();this.master=this.ctx.createGain();this.master.gain.value=this.volume;this.master.connect(this.ctx.destination);}catch{return;}}
  if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{});
 },
 setMasterVolume(n){n=Number(n);if(!Number.isFinite(n))return;this.volume=Math.max(0,Math.min(1,n));if(this.master&&this.ctx)this.master.gain.setTargetAtTime(this.volume,this.ctx.currentTime,.02);},
 drive(kind,speed,maxSpeed){
  const c=this.ctx;if(!c||!this.master||c.state!=='running')return;
  const mix=engineMix(kind,speed,maxSpeed);
  if(!this.engine&&mix.gain===0)return;
  if(!this.engine){
   const main=c.createOscillator(),secondary=c.createOscillator(),filter=c.createBiquadFilter(),gain=c.createGain();
   main.type=mix.wave;secondary.type='sine';filter.type='lowpass';filter.frequency.value=400;gain.gain.value=0;
   main.connect(filter);secondary.connect(filter);filter.connect(gain);gain.connect(this.master);main.start();secondary.start();this.engine={main,secondary,filter,gain};
  }
  const {main,secondary,filter,gain}=this.engine,at=c.currentTime;
  if(main.type!==mix.wave)main.type=mix.wave;
  main.frequency.setTargetAtTime(mix.frequency,at,.08);secondary.frequency.setTargetAtTime(mix.secondary,at,.08);
  filter.frequency.setTargetAtTime(Math.min(1400,mix.frequency*4),at,.08);gain.gain.setTargetAtTime(mix.gain,at,.05);
 },
 stopDrive(){if(this.engine&&this.ctx)this.engine.gain.gain.setTargetAtTime(0,this.ctx.currentTime,.025);},
 play(start,end,duration,loudness,wave='triangle'){
  const c=this.ctx;if(!c||!this.master||c.state!=='running'||!this.volume)return;
  const at=c.currentTime,o=c.createOscillator(),g=c.createGain();
  o.type=wave;o.frequency.setValueAtTime(start,at);
  o.frequency.exponentialRampToValueAtTime(end,at+duration);
  g.gain.setValueAtTime(.001,at);
  g.gain.exponentialRampToValueAtTime(Math.max(.001,loudness),at+.01);
  g.gain.exponentialRampToValueAtTime(.001,at+duration);
  o.connect(g);g.connect(this.master);o.start(at);o.stop(at+duration);
  o.onended=()=>{o.disconnect();g.disconnect()};
 },
 noise(duration=.3,loudness=.16,cutoff=440){
  const c=this.ctx;if(!c||!this.master||c.state!=='running'||!this.volume)return;
  const samples=Math.max(64,Math.floor(c.sampleRate*duration));
  const buffer=c.createBuffer(1,samples,c.sampleRate),data=buffer.getChannelData(0);
  // Generated locally from deterministic pseudo-random samples; no external SFX assets.
  let seed=0x91e10da5;
  for(let i=0;i<samples;i++){
   seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;
   data[i]=((seed>>>0)/2147483647-1)*(1-i/samples);
  }
  const src=c.createBufferSource(),filter=c.createBiquadFilter(),gain=c.createGain();
  src.buffer=buffer;filter.type='lowpass';filter.frequency.value=cutoff;
  gain.gain.value=loudness;
  src.connect(filter);filter.connect(gain);gain.connect(this.master);src.start();
  src.onended=()=>{src.disconnect();filter.disconnect();gain.disconnect()};
 },
 event(e,own,audibility=own?1:.5,abilityKind){
  const t=performance.now(),type=e.type;
  // Independent sound throttles prevent simultaneous different items muting each other.
  const key=(own?'own:':'remote:')+(type==='itemEffect'?type+':'+e.item:type);
  if(!Number.isFinite(audibility)||audibility<.015||t-(this.last[key]??-Infinity)<(type==='fire'?85:150))return;
  this.last[key]=t;const k=Math.min(1,audibility);
  if(type==='fire'){
   const signature=WEAPON_AUDIO[e.weapon]||WEAPON_AUDIO.hurricane;
   const [a,b,d,l,noiseDuration,noiseCutoff]=signature;
   this.play(a,b,d,l*k);
   if(noiseDuration>0)this.noise(noiseDuration,l*.52*k,noiseCutoff);
  }
  else if(type==='hit'){this.play(160,40,.1,.13*k);this.noise(.11,.06*k,1100);}
  else if(type==='explosion'){
   // Flak airbursts, fuel shells and nuclear payloads must not sound identical.
   const heavy=e.weapon==='nuke',fuel=['chemical','napalm','nitromethane'].includes(e.weapon);
   const flak=['flak','flak_2','flak_3'].includes(e.weapon);
   this.play(heavy?72:flak?210:fuel?130:120,heavy?18:flak?39:30,heavy?.83:flak?.40:.35,heavy?.31*k:.24*k);
   this.noise(heavy?.74:fuel?.48:flak?.34:.35,heavy?.29*k:.19*k,heavy?180:flak?530:fuel?410:260);
  }
  else if(type==='death'){this.play(240,35,.5,.25*k);this.noise(.48,.16*k,180);}
  else if(type==='respawn')this.play(210,730,.22,.13*k);
  else if(type==='boost')this.play(160,780,.28,.13*k);
  else if(type==='repair'||type==='teamRepair')this.play(250,570,.23,.14*k);
  else if(type==='shield')this.play(760,440,.17,.11*k);
  else if(type==='radar')this.play(1100,800,.13,.09*k);
  else if(type==='smoke')this.noise(.5,.09*k,620);
  else if(type==='ability'){
   const [start,end,duration,peak,wave]=Object.hasOwn(ABILITY_AUDIO,abilityKind)?ABILITY_AUDIO[abilityKind]:GENERIC_ABILITY_AUDIO;
   this.play(start,end,duration,peak*k,wave);
  }
  else if(type==='ram'){this.play(85,35,.15,.15*k);this.noise(.12,.10*k,300);}
  else if(type==='flagPickup'||type==='flagScore')this.play(620,900,.25,.15*k);
  else if(type==='itemEffect'){
   if(e.item==='battlefield'){this.play(120,28,.65,.24*k);this.noise(.42,.18*k,300);}
   else if(e.item==='vampire'){this.play(660,90,.46,.16*k);this.noise(.23,.06*k,720);}
   else if(e.item==='ammo_double')this.play(360,1120,.28,.16*k);
   else if(e.item==='stun'){this.play(890,120,.25,.15*k);this.noise(.14,.11*k,2400);}
   else if(e.item==='slow')this.play(480,75,.35,.13*k);
  }
 }
};
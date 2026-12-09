import {createChessBoardVisual} from './chess-board-visual.js';
import {xpProgress,effectiveUpgrade} from './progression.js';
import {battleAudio} from './audio.js';
import {eventAudibility} from './engine-audio.js';
import {normalizeSensitivity,normalizeVolume,readInputPreference,saveInputPreference,aimDelta} from './input-preferences.js';
import {version as appVersion} from '../package.json';
import {CAMERA_MODES,CAMERA_VIEWS,cameraPose,normalizeAimYaw,headingToward} from './camera-presets.js';
import {getLocalRoomSettings,normalizeLocalRoomTeams,normalizeLocalRoomBotKinds} from './local-room.js';
import {TouchLookTracker} from './touch-look.js';
import {yawAfterPlayerRespawn} from './respawn-aim.js';
import {createArenaBackdrop} from './world-environment.js';
import {createReferenceBackdrop,createSeoulSky} from './reference-arena-art.js';
import {applyMapFinish} from './map-materials.js';
import {isClassicMap} from './classic-maps.js';
import {createClassicObstacle,createRailwayMazeVisual} from './classic-map-art.js';
import {createArenaContactShadows} from './arena-contact-shadows.js';
import {setArenaProfileDetail,arenaProfileGeometries} from './arena-profile-detail.js';
import {createMapSurfaceDetails} from './map-surface-details.js';
import {batchStaticBoxes} from './static-box-batch.js';
import {ceramicDimensions,notebookDimensions} from './desk-props.js';
import {createDeskLamp,createPencilVisual,createChipVisual,createCapacitorVisual} from './arena-props.js';
import {createMuzzleFlash,visibleCombatEffect,effectStep,muzzleLocalPosition,createExplosionLayers,effectScreenRadius,guardedEffectOpacity} from './combat-fx.js';
import {readPracticeGear} from './guest-gear.js';
import {hudItemState} from './hud-item-state.js';
import {chessBoardTiles,fitMapField} from './map-geometry.js';
import {radarContact,drawRadarSymbol,drawRadarLegend} from './radar-symbols.js';
import {createChessPieceVisual} from './chess-piece-visuals.js';
import {frameBudget,renderCadenceMs} from './frame-budget.js';
import {matchScoreboard} from './hud-scoreboard.js';
import {GRAPHICS_PRESETS,loadGraphicsQuality,saveGraphicsQuality,loadHighContrast,saveHighContrast} from './graphics-settings.js';
import {DEFAULT_BINDINGS,ACTION_LABELS,isAllowedCode,assignBinding,normalizeBindings,loadBindings,saveBindings,displayCode} from './controls.js';
import * as THREE from 'three';
import './style.css';
import {equipmentIcon} from './equipment-icon.js';
import {createTankVisual,animateTankVisual} from './tank-visuals.js';
import {batchBattleTank} from './battle-tank-batch.js';
import {setLocalStealthVisual} from './local-stealth-visual.js';
import {battleIdentity,plateWorldScale,tankLabelOccluded} from './battle-nameplate.js';
import {createProjectileAssetCache} from './projectile-visuals.js';
import {createProjectileTrail,updateProjectileTrail,trailStyle,recordTrailPoint} from './projectile-trail.js';
import {localRoomRoster,localRoomSummary} from './local-room.js';
import {createStudioReflection} from './tank-surface.js';
import {placeFirstPersonModel} from './cockpit-framing.js';
import {OnlineConnection} from './online.js';
import {battleWeaponKeys,LEGACY_WEAPON_KEYS} from './weapon-loadout.js';
import {Game, TANKS, WEAPONS, ITEMS, DEFAULT_ITEM_SLOTS, OBSTACLES, MAPS, WIDTH, DEPTH, MAP_SCALE, MAP_SCALE_Z, flagSpawnCandidates, initialTankLayout, projectileVisibleTo} from './simulation.js';

const el = id => document.getElementById(id);
el('gameVersion').textContent='ALPHA '+appVersion+' / 單機・LAN・官方 WSS（需部署）';
// Lobby schematic colors only: the two classic maps must not fall back
// to the same wood palette. Preserve the world rectangles and preview scale.
const classicLobbyMapPalette={
 seoul:{ground:'#422d37',structure:'#dfa883',grid:'#ecd0b748'},
 railway:{ground:'#243948',structure:'#abc6d8',grid:'#c1d7ed40'},
};
function drawMapPreview(){
 const room=document.querySelector('.lobby-local-room'),local=room&&!room.hidden?getLocalRoomSettings(room):null;
 const canvas=el('mapPreview'),id=local?.mapId??el('mapSelect')?.value??'desk';
 if(!canvas||!MAPS[id])return;
 el('mapPreviewTitle').textContent=MAPS[id].name+'（俯視障礙示意）';
 const ctx=canvas.getContext('2d');if(!ctx)return;
 // Render at 2× the 480px CSS limit without changing map coordinates or aspect ratio.
 const previewWidth=240,previewHeight=160,previewScale=4;
 if(canvas.width!==previewWidth*previewScale)canvas.width=previewWidth*previewScale;
 if(canvas.height!==previewHeight*previewScale)canvas.height=previewHeight*previewScale;
 ctx.setTransform(previewScale,0,0,previewScale,0,0);
 const {scale,width:w,height:h,left,top}=fitMapField(previewWidth,previewHeight,WIDTH,DEPTH);
 ctx.fillStyle='#182d45';ctx.fillRect(0,0,previewWidth,previewHeight);
 ctx.save();
 ctx.translate(left,top);
 ctx.beginPath();ctx.rect(0,0,w,h);ctx.clip();
 const palette=classicLobbyMapPalette[id];
 ctx.fillStyle=palette?.ground??(id==='chess'?'#e1d5bc':id==='circuit'?'#183b3c':'#735844');
 ctx.fillRect(0,0,w,h);
 if(id==='chess')for(const tile of chessBoardTiles(WIDTH,DEPTH)){
  ctx.fillStyle=tile.dark?'#45576b':'#ecdfc7';
  ctx.fillRect((tile.x-tile.size/2)*scale,(tile.z-tile.size/2)*scale,tile.size*scale,tile.size*scale);
 }
 ctx.strokeStyle=palette?.grid??'#f2e5d955';ctx.lineWidth=.5;
 for(let x=0;x<=WIDTH;x+=8){ctx.beginPath();ctx.moveTo(x*scale,0);ctx.lineTo(x*scale,h);ctx.stroke();}
 for(let z=0;z<=DEPTH;z+=8){ctx.beginPath();ctx.moveTo(0,z*scale);ctx.lineTo(w,z*scale);ctx.stroke();}
 ctx.fillStyle=palette?.structure??(id==='circuit'?'#74d4bb':'#293d50');
 for(const obstacle of MAPS[id].obstacles){
  ctx.beginPath();
  if(obstacle.type==='circle')ctx.ellipse(obstacle.x*scale,obstacle.z*scale,obstacle.r*scale,obstacle.r*scale,0,0,Math.PI*2);
  else ctx.rect(obstacle.x1*scale,obstacle.z1*scale,(obstacle.x2-obstacle.x1)*scale,(obstacle.z2-obstacle.z1)*scale);
  ctx.fill();
 }
 const mode=local?.mode??el('modeSelect').value;
 const isFlag=mode==='FLAG_HOLD';
 const spawnLegend=el('mapPreviewSpawnLegend');
 const size=local?.capacity??Number(el('roomCapacity').value),teamCount=local?.teamCount??Number(el('roomTeamCount').value);
 if(!local&&el('serverAddress').value.trim()){
  spawnLegend.textContent='線上房間的出生位置由伺服器決定。';
 }else{
  try{
   const teamAssignments=mode==='FFA'||!room?null:room.hidden?
     localRoomRoster({capacity:size,mode,teamCount}).map(seat=>seat.team):selectedLocalRoomTeams();
   const {seats}=initialTankLayout({mode,size,teamCount,teamAssignments});
   spawnLegend.textContent=mode==='FFA'?'AI 練習開局出生點（非重生點）；數字是席位。':
     'AI 練習開局出生點（非重生點）；數字是隊伍。';
   seats.forEach(({x,z,team},i)=>{
    const sx=x*scale,sz=z*scale;
    ctx.fillStyle='#d6ebfa';ctx.beginPath();ctx.arc(sx,sz,5.5,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle='#091923';ctx.lineWidth=1;ctx.stroke();
    ctx.fillStyle='#091923';ctx.font='bold 8px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillText(String(mode==='FFA'?i+1:team+1),sx,sz);
   });
  }catch{
   // Invalid room teams already disable Start; don't show a conflicting layout.
   spawnLegend.textContent='分隊尚未完成，暫不顯示開局出生點。';
  }
 }
 const flagLegend=el('mapPreviewFlagLegend');
 if(isFlag){
  ctx.fillStyle='#ffe07a';
  for(const [x,z] of flagSpawnCandidates(MAPS[id].obstacles)){
   ctx.beginPath();ctx.arc(x*scale,z*scale,4,0,Math.PI*2);ctx.fill();
  }
 }
 canvas.setAttribute('aria-describedby',[spawnLegend.id,...(isFlag?[flagLegend.id]:[])].join(' '));
 flagLegend.hidden=!isFlag;
 canvas.setAttribute('aria-label',isFlag?'地圖障礙、開局出生位置與旗幟可能出現的位置預覽':'地圖障礙與開局出生位置預覽');
 ctx.restore();
}
for(const id of ['mapSelect','modeSelect','roomCapacity','roomTeamCount'])el(id)?.addEventListener('change',drawMapPreview);
el('serverAddress')?.addEventListener('input',drawMapPreview);
document.addEventListener('change',event=>{if(event.target.matches('select[data-local-team]'))drawMapPreview();});
document.addEventListener('xtank-local-room-layout',drawMapPreview);
drawMapPreview();
const viewport = el('viewport');
const scene = new THREE.Scene();
const tankStudioReflection=createStudioReflection();
if(tankStudioReflection){scene.environment=tankStudioReflection;scene.environmentIntensity=.93;}
scene.background = new THREE.Color(0x12253e);
// Widen the fog range to match the 84×56 arena so distant opponents remain visible.
scene.fog = new THREE.Fog(0x31475e, 150, 480);
const camera = new THREE.PerspectiveCamera(60, innerWidth/innerHeight, .08, 650);
camera.position.set(WIDTH/2,24,DEPTH/2+26);
camera.lookAt(WIDTH/2,0,DEPTH/2);
let renderer;
try{renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});}
catch(error){
 const warning=el('startupWarning');
 // The unavailable-graphics lobby stays usable for reading and map selection.
 el('lobbyStartupNotice')?.append(warning);
 warning.hidden=false;
 warning.textContent='此裝置無法啟動 3D 圖形引擎，暫時不能開始對戰。請開啟瀏覽器硬體加速，或改用支援 WebGL 的瀏覽器。';
 warning.setAttribute('role','alert');
 for(const id of ['startButton','startLocalRoomButton','makeRoomButton','joinRoomButton','quickMatchButton','spectateRoomButton']){
  const control=el(id);if(control){control.disabled=true;control.setAttribute('aria-describedby','startupWarning');}
 }
 throw error;
}
let contextLost=false;
const gpuContext=renderer.getContext(),gpuDebug=gpuContext.getExtension('WEBGL_debug_renderer_info');
const gpuRenderer=gpuDebug?gpuContext.getParameter(gpuDebug.UNMASKED_RENDERER_WEBGL):'unknown';
const softwareGPU=/swiftshader|llvmpipe|software|microsoft basic|warp/i.test(gpuRenderer);
// Local screenshot QA may explicitly request native art even on software GL.
// This never affects public gameplay or normal performance samples.
const qaNativeArt=['localhost','127.0.0.1','[::1]'].includes(location.hostname)&&new URLSearchParams(location.search).get('qa_native_art')==='1';
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
// Refresh directional shadows on the simulation cadence rather than every
// high-refresh render. At 60 FPS this avoids two of three shadow passes.
renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.45;
renderer.domElement.tabIndex=-1;
viewport.appendChild(renderer.domElement);
const hemi = new THREE.HemisphereLight(0xc4e5ff,0x59442d,2.2); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffe7c4,3.4);
sun.position.set(WIDTH*.33,45,DEPTH*.38);sun.castShadow=true;
sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-WIDTH*.78;sun.shadow.camera.right=WIDTH*.78;
sun.shadow.camera.top=WIDTH*.78;sun.shadow.camera.bottom=-WIDTH*.78;sun.shadow.bias=-.0005;scene.add(sun);
const mat=(c,rough=.7,metal=0)=>new THREE.MeshStandardMaterial({color:c,roughness:rough,metalness:metal});
// Locally generated material maps: no copied artwork or network asset requests.
function surfaceTexture(kind){
 const c=document.createElement('canvas');
 const resolution=kind==='wood'?1024:kind==='paper'?512:1024;
 c.width=c.height=resolution;
 const ctx=c.getContext('2d');ctx.scale(resolution/256,resolution/256);let seed=7919;
 const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 ctx.fillStyle=kind==='wood'?'#bda88e':kind==='paper'?'#f6f1de':kind==='chess'?'#e3e3e3':'#8caaa3';ctx.fillRect(0,0,256,256);
 if(kind==='wood'){
  // Varied veneer bands, rather than uniform high contrast streaks.
  for(let i=0;i<16;i++){
   const y=i*16;ctx.fillStyle=i%3===0?'rgba(75,53,36,.028)':'rgba(246,232,212,.027)';ctx.fillRect(0,y,256,16);
   ctx.fillStyle='rgba(72,48,32,.045)';ctx.fillRect(0,y,256,.45);
  }
  for(let i=0;i<230;i++){const y=rand()*256;ctx.strokeStyle=i%3?'rgba(79,43,23,.050)':'rgba(255,232,193,.075)';ctx.lineWidth=.30+rand()*1.2;ctx.beginPath();ctx.moveTo(0,y);for(let x=0;x<=256;x+=8)ctx.lineTo(x,y+Math.sin(x*.035+i)*1.25+Math.sin(x*.12+i*.4)*.55);ctx.stroke();}
  for(let i=0;i<1300;i++){ctx.fillStyle=i%2?'rgba(65,45,29,.055)':'rgba(255,248,222,.09)';ctx.fillRect(rand()*256,rand()*256,1+rand()*4,.45);}
 }else if(kind==='chess'){
  for(let i=0;i<3000;i++){ctx.fillStyle=i%2?'rgba(40,40,40,.055)':'rgba(255,255,255,.10)';ctx.fillRect(rand()*256,rand()*256,.4+rand()*2,.4+rand()*2);}
 }else if(kind==='paper'){
  for(let i=0;i<1100;i++){ctx.fillStyle=i%2?'rgba(110,90,65,.08)':'rgba(255,255,255,.20)';ctx.fillRect(rand()*256,rand()*256,1+rand()*2,1);}

 }else{
  ctx.strokeStyle='rgba(19,73,64,.28)';ctx.lineWidth=1;for(let i=0;i<256;i+=16){ctx.strokeRect(i,0,1,256);ctx.strokeRect(0,i,256,1);}
  ctx.fillStyle='rgba(235,215,142,.42)';for(let x=8;x<256;x+=32)for(let y=8;y<256;y+=32){ctx.beginPath();ctx.arc(x,y,1.5,0,Math.PI*2);ctx.fill();}
 }
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(kind==='wood'?12:3,kind==='wood'?18:3);t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return t;
}
// The cylindrical surface is many times wider than it is high. Generate a
// wide unwrap at its physical aspect ratio, not a square stretched logo.
function ceramicTexture(d,strawberry=false){
 const canvas=document.createElement('canvas');
 canvas.width=d.textureWidth;canvas.height=d.textureHeight;
 const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
 const color=strawberry?'#b02124':'#d27a19',paper=strawberry?'#f4eedb':'#f4b749';
 ctx.fillStyle=paper;ctx.fillRect(0,0,w,h);
 // Continuous label stock and slight cylindrical print wear, including the
 // area between the two fruit logos (visible from every spawn angle).
 const stock=ctx.createLinearGradient(0,0,0,h);
 stock.addColorStop(0,'rgba(55,30,12,.18)');stock.addColorStop(.065,'rgba(255,255,255,.11)');
 stock.addColorStop(.38,'rgba(255,255,255,0)');stock.addColorStop(.96,'rgba(40,20,10,.14)');
 stock.addColorStop(1,'rgba(25,15,8,.22)');ctx.fillStyle=stock;ctx.fillRect(0,0,w,h);
 const unit=h/512;
 const rand=i=>((Math.sin(i*127.1+17.4)*43758.5453)%1+1)%1;
 for(let i=0;i<2;i++){
  ctx.save();ctx.translate((i+.5)*w/2,h*.50);ctx.scale(d.inkScale*unit,unit);
  const span=w/(2*d.inkScale*unit);
  const band=ctx.createLinearGradient(0,80,0,256);
  band.addColorStop(0,color);band.addColorStop(.55,strawberry?'#bc292c':'#d98722');band.addColorStop(1,strawberry?'#821c24':'#b65a11');
  ctx.fillStyle=band;ctx.fillRect(-span/2,80,span,176);
  // Repeated narrow ornamental lines and side-label seals make the
  // cylindrical package readable from angles between its main labels.
  ctx.fillStyle=strawberry?'#c78a67':'#fff0bd';ctx.fillRect(-span/2,83,span,2);
  ctx.fillRect(-span/2,228,span,2);
  for(const side of [-1,1]){
   const cx=side*span*.36,cy=155,rad=Math.min(28,span*.045);
   ctx.save();ctx.translate(cx,cy);
   ctx.strokeStyle='#ffefcb';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(0,0,rad,0,Math.PI*2);ctx.stroke();
   ctx.beginPath();ctx.arc(0,0,rad*.81,0,Math.PI*2);ctx.stroke();
   for(let k=0;k<8;k++){const a=k*Math.PI/4;ctx.beginPath();ctx.moveTo(Math.cos(a)*rad*.14,Math.sin(a)*rad*.14);ctx.lineTo(Math.cos(a)*rad*.72,Math.sin(a)*rad*.72);ctx.stroke();}
   ctx.restore();
   ctx.textAlign='center';ctx.fillStyle='#fff0cc';ctx.font='700 9px Arial';ctx.fillText(strawberry?'BERRY RESERVE':'CITRUS SELECT',cx,cy+rad+12,span*.19);
  }
  // Individual painted fruit, seeds and leaves at full texture resolution.
  for(let j=0;j<7;j++){
   const x=(j-3)*Math.min(48,span/8),y=-155+rand(j)*30,r=36+rand(j+12)*8;
   const g=ctx.createRadialGradient(x-r*.35,y-r*.45,2,x,y,r);
   g.addColorStop(0,strawberry?'#fb8b65':'#ffe099');g.addColorStop(.42,strawberry?'#d8372c':'#f7a237');g.addColorStop(1,strawberry?'#70161b':'#ab4d0c');
   ctx.save();ctx.translate(x,y);ctx.rotate((rand(j+22)-.5)*.5);ctx.fillStyle=g;
   ctx.beginPath();if(strawberry){ctx.moveTo(0,r*.96);ctx.bezierCurveTo(-r*1.1,r*.20,-r*1.02,-r*.85,0,-r*.67);ctx.bezierCurveTo(r*1.02,-r*.85,r*1.1,r*.20,0,r*.96);}else ctx.ellipse(0,0,r*.94,r*.83,0,0,Math.PI*2);ctx.fill();
   for(let k=0;k<32;k++){let a=(rand(j*100+k)-.5)*r*1.4,b=(rand(j*100+k+49)-.5)*r*1.4;if(a*a+b*b>r*r*.54)continue;ctx.fillStyle=strawberry?'#f6cb77':'#e88d29';ctx.beginPath();ctx.ellipse(a,b,1.25,2.1,.2,0,Math.PI*2);ctx.fill();}
   ctx.fillStyle='#456a2b';for(let k=0;k<5;k++){ctx.save();ctx.rotate((k-2)*.45);ctx.beginPath();ctx.moveTo(0,-r*.5);ctx.quadraticCurveTo(-12,-r*1.14,0,-r*1.22);ctx.quadraticCurveTo(12,-r*1.02,0,-r*.5);ctx.fill();ctx.restore();}
   ctx.restore();
  }
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=strawberry?'#9c2024':'#73340f';
  ctx.font='italic 800 61px Georgia,serif';ctx.fillText(strawberry?'Strawberry':'Orange',0,-29,span*.83);
  ctx.font='700 19px Arial,sans-serif';ctx.fillStyle='#3e3a29';ctx.fillText(strawberry?'FRUIT PRESERVE':'FRUIT DRINK',0,24,span*.78);
  ctx.fillStyle='#fff2d0';ctx.font='700 15px Arial,sans-serif';ctx.fillText('ORCHARD COLLECTION  •  X-TANK',0,125,span*.45);
  ctx.font='13px Arial,sans-serif';ctx.fillText('ORIGINAL FRUIT RECIPE',0,151,span*.40);
  ctx.restore();
 }
 // Fine rolled-edge print stripe and registration details without a new mesh.
 ctx.fillStyle='rgba(75,48,28,.16)';ctx.fillRect(0,h*.965,w,h*.007);
 ctx.fillStyle='rgba(255,245,215,.22)';ctx.fillRect(0,h*.955,w,h*.005);
 for(let i=0;i<4000;i++){const x=rand(i*3)*w,y=rand(i*3+1)*h;ctx.fillStyle=i%2?'rgba(255,255,255,.035)':'rgba(45,24,12,.025)';ctx.fillRect(x,y,1.3,1.3);}
 const t=new THREE.CanvasTexture(canvas);t.colorSpace=THREE.SRGBColorSpace;
 t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return t;
}
const wood=mat(0xd6b082,.62,.015),paper=mat(0xe5dfcc),bluePaper=mat(0x526784);
applyMapFinish(wood,'wood',{repeatX:8,repeatY:12,bump:.036});
paper.map=surfaceTexture('paper');paper.bumpMap=paper.map;paper.bumpScale=.007;
const steel=mat(0x495c6b,.4,.45),pencilMat=mat(0xf0bd48),dark=mat(0x192430);
function box(w,h,d,material,x,y,z,parent=scene){
  const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);
  m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
}
function cylinder(r,h,material,x,y,z,parent=scene,r2=r){
  const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r2,h,22),material);
  m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
}
// Original-looking miniature household setting; all geometry is newly modeled.
const desk=box(WIDTH,1,DEPTH,wood,WIDTH/2,-.58,DEPTH/2);
const arenaBorders=[];
const grid = new THREE.GridHelper(WIDTH,Math.round(WIDTH/2),0x7b6651,0x937559);
grid.position.set(WIDTH/2,-.064,DEPTH/2);grid.material.transparent=true;grid.material.opacity=.19;scene.add(grid);
arenaBorders.push(box(WIDTH+1,2,.85,steel,WIDTH/2,.50,-.3),box(WIDTH+1,2,.85,steel,WIDTH/2,.50,DEPTH+.3),box(.85,2,DEPTH+1,steel,-.3,.50,DEPTH/2),box(.85,2,DEPTH+1,steel,WIDTH+.3,.50,DEPTH/2));
const levelGroup=new THREE.Group();scene.add(levelGroup);
let arenaProfileReduced=false;
// A dark walnut surround frames the actual central 8x8 board; previously
// the peripheral floor used ivory, making the battlefield seem uniformly flat.
const boardSurround=applyMapFinish(mat(0xffffff,.68,.01),'marble-dark',{repeatX:8,repeatY:8,bump:.018});
const squareMaterials=[applyMapFinish(mat(0xffffff,.59,.015),'marble',{repeatX:1,repeatY:1,bump:.018}),applyMapFinish(mat(0xffffff,.56,.015),'marble-dark',{repeatX:1,repeatY:1,bump:.018})];
const circuitFloor=applyMapFinish(mat(0x42654c,.53,.12),'pcb',{repeatX:16,repeatY:16,bump:.022});
// Keep materials reused by the static arena and shared projectile definitions alive.
const seoulFloor=applyMapFinish(mat(0xb4a797,.86),'stone',{repeatX:22,repeatY:22,bump:.08}),railwayFloor=applyMapFinish(mat(0x687278,.83,.31),'steelplate',{repeatX:22,repeatY:22,bump:.095});
const permanentMaterials=new Set([wood,paper,bluePaper,steel,pencilMat,dark,...squareMaterials,boardSurround,circuitFloor,seoulFloor,railwayFloor]);
function releaseRenderResources(root){
  if(!root)return;
  const geometry=new Set(),materials=new Set();
  root.traverse(object=>{
    if(!object.isMesh&&!object.isSprite)return;
    if(object.isInstancedMesh)object.dispose();
    if(object.geometry)geometry.add(object.geometry);
    for(const g of arenaProfileGeometries(object))geometry.add(g);
    for(const material of Array.isArray(object.material)?object.material:[object.material]){
      if(material&&!permanentMaterials.has(material))materials.add(material);
    }
  });
  for(const item of geometry)item.dispose();
  for(const item of materials){
    // Only map-local materials reach this list; permanent shared materials
    // and their wood/paper textures must remain alive across matches.
    for(const slot of ['map','normalMap','roughnessMap','emissiveMap','bumpMap','metalnessMap','alphaMap'])item[slot]?.dispose?.();
    item.dispose();
  }
}
function removeAndRelease(root){
  if(!root)return;
  root.parent?.remove(root);
  releaseRenderResources(root);
}
function buildLevel(mapId,obstacles){
  renderer.shadowMap.needsUpdate=true;
  // Disposing geometry alone leaks WebGL programs/materials over repeated matches.
  releaseRenderResources(levelGroup);
  levelGroup.clear();
  levelGroup.add(['desk','chess','railway'].includes(mapId)?createReferenceBackdrop(mapId,WIDTH,DEPTH):createArenaBackdrop(mapId,WIDTH,DEPTH));
  if(mapId==='seoul')levelGroup.add(createSeoulSky(WIDTH,DEPTH));
  if(mapId!=='chess')levelGroup.add(createMapSurfaceDetails(mapId,WIDTH,DEPTH,obstacles));
  scene.background=new THREE.Color(mapId==='seoul'?0x8396aa:mapId==='railway'?0x071333:mapId==='circuit'?0x193447:0x020305);
  scene.environmentIntensity=mapId==='railway'?.50:['desk','chess'].includes(mapId)?.30:.93;
  scene.fog.color.copy(scene.background);
  scene.fog.near=mapId==='seoul'||mapId==='railway'?190:220;
  scene.fog.far=mapId==='seoul'||mapId==='railway'?570:520;
  // Separate room lighting rather than a shared orange wash across all maps.
  const lightThemes={
    desk:{sky:0xf8eee0,ground:0x53402b,key:0xffedce,hemi:.72,sun:2.65},
    chess:{sky:0xc8dce8,ground:0x172d32,key:0xfff1dc,hemi:.62,sun:2.8},
    circuit:{sky:0xc9e5dd,ground:0x263c32,key:0xf0f5ec,hemi:1.0,sun:2.3},
    seoul:{sky:0xc5dce7,ground:0x8f826d,key:0xffe1ae,hemi:.95,sun:2.55},
    railway:{sky:0xa6c6e8,ground:0x343b38,key:0xe0e6ce,hemi:.78,sun:2.65}
  };
  const lighting=lightThemes[mapId]||lightThemes.desk;
  hemi.color.setHex(lighting.sky);hemi.groundColor.setHex(lighting.ground);hemi.intensity=lighting.hemi;
  sun.color.setHex(lighting.key);sun.intensity=lighting.sun;
  sun.target.position.set(WIDTH/2,0,DEPTH/2);if(!sun.target.parent)scene.add(sun.target);
  sun.position.set(WIDTH*.22,Math.max(WIDTH,DEPTH)*.44,DEPTH*.16);
  sun.shadow.normalBias=.025;
  desk.material=mapId==='seoul'?seoulFloor:mapId==='railway'?railwayFloor:mapId==='chess'?boardSurround:mapId==='circuit'?circuitFloor:wood;
  grid.visible=false; // Original reference is a continuous tabletop, not a construction grid.
  for(const edge of arenaBorders)edge.visible=mapId!=='desk'&&mapId!=='chess';
  if(mapId==='chess'){
    levelGroup.add(createChessBoardVisual(WIDTH,DEPTH,squareMaterials));
    // Low profile decorative board border; collision arena remains unobstructed.
    const length=Math.min(WIDTH,DEPTH),left=(WIDTH-length)/2,right=left+length;
    const rim=mat(0x172427,.72,.06);
    box(length+.25,.1,.25,rim,WIDTH/2,.01,0,levelGroup).castShadow=false;
    box(length+.25,.1,.25,rim,WIDTH/2,.01,DEPTH,levelGroup).castShadow=false;
    box(.25,.1,length+.25,rim,left,.01,DEPTH/2,levelGroup).castShadow=false;
    box(.25,.1,length+.25,rim,right,.01,DEPTH/2,levelGroup).castShadow=false;
  } else if(mapId==='circuit'){
    const trace=mat(0x718b5e,.56,.28);
    for(let k=0;k<10;k++){
      box(WIDTH-2*MAP_SCALE,.035,.06,trace,WIDTH/2,.015,(1.4+k*3.2)*MAP_SCALE_Z,levelGroup).castShadow=false;
      box(.06,.035,DEPTH-2*MAP_SCALE_Z,trace,(2.4+k*4.8)*MAP_SCALE,.016,DEPTH/2,levelGroup).castShadow=false;
    }
  }
  if(mapId==='railway')levelGroup.add(createRailwayMazeVisual(obstacles));
  for(const o of mapId==='railway'?[]:obstacles){
    if(isClassicMap(mapId)){const root=createClassicObstacle(mapId,o);if(mapId==='seoul')batchStaticBoxes(root,{includeShadowCasters:true});levelGroup.add(root);continue;}
    if(mapId==='desk'&&o.name==='lamp'){levelGroup.add(createDeskLamp(o));continue;}
    if(mapId==='desk'&&o.name.includes('pencil')){levelGroup.add(createPencilVisual(o));continue;}
    if(mapId==='circuit'&&o.name.includes('chip')){levelGroup.add(createChipVisual(o));continue;}
    if(mapId==='circuit'&&o.name.includes('capacitor')){levelGroup.add(createCapacitorVisual(o));continue;}
    if(mapId==='chess'&&/rook/.test(o.name)){
      // Rooks are physical tower silhouettes; their authoritative box obstacle
      // remains unchanged for AI, ray blocking and collision detection.
      levelGroup.add(createChessPieceVisual(o));
      continue;
    }
    if(o.type==='box'){
      let material;
      if(mapId==='chess')material=mat(0x35455e,.4);
      else if(mapId==='circuit')material=mat(0x24445c,.4,.35);
      else material=o.name.includes('notebook')?bluePaper:pencilMat;
      // Recess circuit casing by 3 cm per face so metallic relief remains visible inside the authoritative footprint.
      const recess=0; // visible casing fills the authoritative footprint
      const isNotebook=mapId==='desk'&&o.name.includes('notebook');
      if(!isNotebook)box(o.x2-o.x1-recess,o.height,o.z2-o.z1-recess,material,(o.x1+o.x2)/2,o.height/2,(o.z1+o.z2)/2,levelGroup);
      if(isNotebook){
        const w=o.x2-o.x1,h=o.height,d=o.z2-o.z1,cx=(o.x1+o.x2)/2,cz=(o.z1+o.z2)/2;
        const p=notebookDimensions(w,h,d);
        const edgePaper=mat(0xc4bca7,.91),binding=mat(0x304562,.76);
        box(w,p.cover,d,bluePaper,cx,p.cover/2,cz,levelGroup);
        box(w,p.pagesHeight,d,paper,cx,h/2,cz,levelGroup);
        box(w,p.cover,d,bluePaper,cx,h-p.cover/2,cz,levelGroup);
        box(w*.035,p.pagesHeight,d,binding,o.x1+w*.0175,h/2,cz,levelGroup);
        for(let j=1;j<=18;j++){
          const y=p.cover+p.pagesHeight*j/19;
          for(const sign of [-1,1]){
           box(w*.98,.012,.004,edgePaper,cx,y,cz+sign*(d*.5+.001),levelGroup).castShadow=false;
          }
          box(.004,.012,d*.98,edgePaper,cx+w*.5+.001,y,cz,levelGroup).castShadow=false;
        }
        box(w*.45,.014,d*.30,paper,cx,h+.007,cz-d*.19,levelGroup).castShadow=false;
        for(let i=0;i<5;i++)box(w*.34,.012,.035,steel,cx,h+.020,cz-d*.29+i*d*.045,levelGroup).castShadow=false;
      } else if(mapId==='circuit'){
        const w=o.x2-o.x1,d=o.z2-o.z1,cx=(o.x1+o.x2)/2,cz=(o.z1+o.z2)/2;
        const copper=mat(0xc5ad77,.27,.74),insulator=mat(0x202b30,.68),etch=mat(0x91b2ab,.50,.22);
        {
          box(w*.76,.06,d*.82,insulator,cx,o.height+.03,cz,levelGroup).castShadow=false;
          for(const side of [-1,1])box(w*.12,.065,d*.94,copper,cx+side*w*.41,o.height+.032,cz,levelGroup).castShadow=false;
          for(let i=0;i<4;i++)box(w*.045,.025,d*.81,etch,cx+w*(i-1.5)*.09,o.height+.065,cz,levelGroup).castShadow=false;
          for(const side of [-1,1]){
            for(const end of [-1,1])box(w*.13,o.height*.82,.03,copper,cx+end*w*.41,o.height*.50,cz+side*(d*.5-.015),levelGroup).castShadow=false;
            for(let i=0;i<4;i++)box(w*.045,o.height*.72,.03,etch,cx+w*(i-1.5)*.09,o.height*.5,cz+side*(d*.5-.015),levelGroup).castShadow=false;
          }
        }
        for(let i=-2;i<=2;i++){
          box(.12,.018,.38,steel,(o.x1+o.x2)/2+(i*.8),.019,o.z1-.22,levelGroup);
          box(.12,.018,.38,steel,(o.x1+o.x2)/2+(i*.8),.019,o.z2+.22,levelGroup);
        }
      }
    } else if(mapId==='chess'){
      levelGroup.add(createChessPieceVisual(o));
    } else if(mapId==='desk'){
      const dimensions=ceramicDimensions(o.r,o.height);
      const {baseRadius,thickness}=dimensions;
      const cup=mat(0xffffff,.31,.04),glaze=mat(0xece7db,.27,.04),coffee=mat(0x4a291b,.42);
      cup.map=ceramicTexture(dimensions,o.name==='right-cup');
      cup.roughness=.54;glaze.roughness=.48;
      const wall=new THREE.Mesh(new THREE.CylinderGeometry(o.r,baseRadius,o.height,160,1,true),cup);
      wall.position.set(o.x,o.height/2,o.z);wall.castShadow=true;wall.receiveShadow=true;levelGroup.add(wall);
      const inside=glaze.clone();inside.side=THREE.BackSide;
      const liner=new THREE.Mesh(new THREE.CylinderGeometry(o.r-thickness,baseRadius-thickness,o.height,160,1,true),inside);
      liner.position.copy(wall.position);liner.receiveShadow=true;levelGroup.add(liner);
      const fillY=o.height*.84;
      const coffeeRadius=baseRadius+(o.r-baseRadius)*fillY/o.height-thickness;
      cylinder(coffeeRadius,.07,coffee,o.x,fillY,o.z,levelGroup);
      const rim=new THREE.Mesh(new THREE.RingGeometry(o.r-thickness,o.r,160),glaze);
      rim.rotation.x=-Math.PI/2;rim.position.set(o.x,o.height,o.z);rim.castShadow=true;rim.receiveShadow=true;levelGroup.add(rim);

    }
  }
  batchStaticBoxes(levelGroup);
  levelGroup.add(createArenaContactShadows(mapId,obstacles));
  setArenaProfileDetail(levelGroup,arenaProfileReduced);
}
buildLevel('desk',OBSTACLES);
const roomFloor=box(Math.max(WIDTH,DEPTH)+40,1,Math.max(WIDTH,DEPTH)+40,mat(0x182d3b),WIDTH/2,-5,DEPTH/2);roomFloor.receiveShadow=false;
// No tiny exterior point lights: their six-unit range barely reaches the
// battlefield, but Three evaluates all sixteen lights on every lit fragment.
// Keep the map-specific hemisphere, key light and environment reflection.
const sparks=[];
const projectileSamples=new Map();
function sampleProjectilePaths(now){
 if(!match)return;
 const active=new Set();
 const own=match.tanks[0];
 for(const p of match.projectiles){
  const w=WEAPONS[p.kind],style=trailStyle(p.kind,w);
  if(!style||!projectileVisibleTo(p,spectating?null:own,match.mode))continue;
  active.add(p.id);
  let history=projectileSamples.get(p.id);if(!history){history=[];projectileSamples.set(p.id,history);}
  recordTrailPoint(history,style,new THREE.Vector3(p.x,p.y??.84,p.z),now);
 }
 for(const id of projectileSamples.keys())if(!active.has(id))projectileSamples.delete(id);
}
let models=new Map(), bulletModels=new Map(), zoneModels=new Map(), flagGroup=null, match=null;
let paused=true,resultShown=false,last=performance.now(),accum=0;
let online=null,networkSlot=null,networkSeq=0,networkAccumulator=0,networkRoomId=null;
let spectating=false;
let networkReady=false;
let officialWeaponAllowlist=null;
let officialRound=false,roundSettlementSaved=false;
const keyboard = new Set();
let bindings;
try{bindings=loadBindings(window.localStorage)}catch{bindings={...DEFAULT_BINDINGS}}
let waitingForBinding=null;
let pendingCloudBindings=Promise.resolve();
function persistBindings(){
 const snapshot={...bindings};
 const playerId=window.xtankAccount?.getSignedInPlayerId?.()??null;
 try{saveBindings(window.localStorage,snapshot,playerId);if(playerId)localStorage.setItem('xtankPendingBindings:'+playerId,JSON.stringify(snapshot));}catch{}
 pendingCloudBindings=pendingCloudBindings.catch(()=>{}).then(()=>{
   // Queued guest or previous-account changes must not overwrite another player.
   if(!playerId||window.xtankAccount?.getSignedInPlayerId?.()!==playerId)return;
   return window.xtankAccount?.saveCloudBindings?.(snapshot).then(ok=>{if(ok&&localStorage.getItem('xtankPendingBindings:'+playerId)===JSON.stringify(snapshot))localStorage.removeItem('xtankPendingBindings:'+playerId);});
 }).catch(error=>console.warn('無法同步雲端快捷鍵：',error.message));
}
function renderBindings(){
 const editor=el('controlsEditor');
 if(!editor)return;
 const focusedAction=editor.contains(document.activeElement)?document.activeElement.dataset.bindingAction:null;
 editor.replaceChildren();
 for(const [action,label] of Object.entries(ACTION_LABELS)){
  const row=document.createElement('div');
  row.className='control-binding';
  const name=document.createElement('span');name.textContent=label;
  const button=document.createElement('button');
  button.type='button';button.className='secondary';button.dataset.bindingAction=action;
  button.textContent=waitingForBinding===action?(action.startsWith('zoom')?'請滾動滑鼠或按鍵…':'請按新按鍵…'):displayCode(bindings[action]);
  button.setAttribute('aria-label','修改'+label+'的快捷鍵');
  button.addEventListener('click',()=>{waitingForBinding=action;renderBindings()});
  row.append(name,button);editor.append(row);
  if(focusedAction===action)button.focus({preventScroll:true});
 }
 const hint=el('controlHint');
 if(hint)hint.textContent=`${displayCode(bindings.forward)}/${displayCode(bindings.left)}/${displayCode(bindings.backward)}/${displayCode(bindings.right)} 移動 · ${displayCode(bindings.fire)}/左鍵射擊 · ${displayCode(bindings.useItem)}/右鍵使用所選道具 · 武器／道具快捷鍵見欄位 · ${displayCode(bindings.ability)} 技能 · ${displayCode(bindings.camera)} 視角 · ${displayCode(bindings.zoomIn)}/${displayCode(bindings.zoomOut)} 縮放 · ${displayCode(bindings.menu)} 選單`;
}
el('resetControlBindings')?.addEventListener('click',()=>{
 waitingForBinding=null;bindings={...DEFAULT_BINDINGS};keyboard.clear();
 persistBindings();
 renderBindings();
});
window.addEventListener('keydown',event=>{
 if(!waitingForBinding)return;
 if(event.code==='Tab'){waitingForBinding=null;renderBindings();return;}
 event.preventDefault();event.stopImmediatePropagation();
 if(event.code==='Escape'){waitingForBinding=null;renderBindings();return}
 if(!isAllowedCode(event.code))return;
 try{bindings=assignBinding(bindings,waitingForBinding,event.code)}catch{return;}
 waitingForBinding=null;keyboard.clear();mouseFireHeld=false;fireHeld=false;fireQueued=false;
 persistBindings();
 renderBindings();
},true);
window.addEventListener('wheel',event=>{
 if(!event.deltaY)return;
 const code=event.deltaY<0?'WheelUp':'WheelDown';
 if(waitingForBinding){if(!waitingForBinding.startsWith('zoom'))return;event.preventDefault();event.stopImmediatePropagation();try{bindings=assignBinding(bindings,waitingForBinding,code)}catch{return;}waitingForBinding=null;persistBindings();renderBindings();return;}
 if(!match||paused||resultShown||event.target!==renderer.domElement)return;
 if(code===bindings.zoomIn||code===bindings.zoomOut){event.preventDefault();adjustCameraZoom(code===bindings.zoomIn?-1:1);}
},{passive:false,capture:true});
renderBindings();
let mouseFireHeld=false,fireHeld=false, fireQueued=false, itemQueue=0, abilityQueue=false, mouseX=innerWidth*.5,mouseY=innerHeight*.53, selectedWeapon=0,selectedItem=1;
const fireKey=code=>code===bindings.fire||(['ControlLeft','ControlRight'].includes(code)&&['Space','ControlLeft'].includes(bindings.fire)&&!Object.entries(bindings).some(([a,k])=>a!=='fire'&&k===code));
const useSelectedItem=()=>{if(match&&!paused&&!resultShown&&selectedItem<=7)itemQueue=selectedItem;};
const raycaster=new THREE.Raycaster(), ground=new THREE.Plane(new THREE.Vector3(0,1,0),-.2), cursor=new THREE.Vector3();
const cameraTarget=new THREE.Vector3(WIDTH/2,0,DEPTH/2);
const cameraArena=Object.freeze({width:WIDTH,depth:DEPTH});
const cameraRaycaster=new THREE.Raycaster();
let cameraMode=3; // Original-style chase view; first-person and overhead remain available.
let cameraZoom=1,cameraZoomTarget=1;
function adjustCameraZoom(direction){if(cameraMode===4)return;cameraZoomTarget=Math.max(.55,Math.min(2,cameraZoomTarget*Math.exp(direction*.12)));}
let fpsYaw=0,firstPersonModel=null,firstPersonKind=null,needsSpawnAim=false;
const touchLook=new TouchLookTracker();let lastTouchLookAt=0;
let aimSensitivity=readInputPreference('xtankMouseSensitivity',normalizeSensitivity,1);
function clearBattleInput(){
 keyboard.clear();mouseFireHeld=false;fireHeld=false;fireQueued=false;itemQueue=0;abilityQueue=false;touchLook.reset();
 document.querySelectorAll('[data-touch].pressed').forEach(button=>button.classList.remove('pressed'));
}
function setBattlePaused(value){
 if(!match||resultShown)return;
 if(contextLost&&!value)return;
 const menu=el('pauseBadge'),focusInMenu=menu.contains(document.activeElement);
 paused=Boolean(value);clearBattleInput();battleAudio.stopDrive();menu.hidden=!paused;
 if(paused&&document.pointerLockElement)document.exitPointerLock();
 el('pauseTitle').textContent=online?'選單 · 連線對局持續進行':`暫停中 · 按 ${displayCode(bindings.pause)} 繼續`;
 if(paused&&!focusInMenu)el('resumeButton').focus({preventScroll:true});
 if(!paused&&focusInMenu)renderer.domElement.focus({preventScroll:true});
}
scene.add(camera);
function refreshFirstPersonModel(kind){
 if(firstPersonKind===kind)return;
 if(firstPersonModel){
  // A cockpit model can change while a short-lived muzzle flash is attached.
  for(let i=sparks.length-1;i>=0;i--){let p=sparks[i].mesh;while(p&&p!==firstPersonModel)p=p.parent;if(p){removeAndRelease(sparks[i].mesh);sparks.splice(i,1);}}
  camera.remove(firstPersonModel);releaseRenderResources(firstPersonModel);
 }
 firstPersonModel=createTankVisual(kind);
 batchBattleTank(firstPersonModel);
 placeFirstPersonModel(firstPersonModel);
 firstPersonModel.traverse(object=>{if(object.isMesh){object.castShadow=false;object.receiveShadow=false;}});
 camera.add(firstPersonModel);firstPersonKind=kind;
}
function showCameraMode(){
 const label=CAMERA_VIEWS[cameraMode].name;
 el('cameraModeBadge').textContent='視角 '+(CAMERA_MODES.indexOf(cameraMode)+1)+'/'+CAMERA_MODES.length+' · '+label+
  (matchMedia('(pointer: coarse)').matches?'':' · '+displayCode(bindings.camera)+' 切換視角');
 el('touchCameraButton')?.setAttribute('aria-label','切換視角，目前為'+label);
 if(firstPersonModel)firstPersonModel.visible=cameraMode===4;
 document.body.classList.toggle('xtank-first-person',cameraMode===4);
}
function cycleCamera(){
 cameraMode=CAMERA_MODES[(CAMERA_MODES.indexOf(cameraMode)+1)%CAMERA_MODES.length];
 fpsYaw=normalizeAimYaw(match?.tanks?.[0]?.aimYaw??fpsYaw);
 showCameraMode();
}
function updateFollowCamera(player,dt){
 if(cameraMode<0){
  camera.position.lerp(new THREE.Vector3(player.x,17,player.z+17),Math.min(1,dt*4.7));
  cameraTarget.lerp(new THREE.Vector3(player.x,.85,player.z),Math.min(1,dt*5.2));
  camera.lookAt(cameraTarget);
  return;
 }
 cameraZoom+=(cameraZoomTarget-cameraZoom)*(1-Math.exp(-Math.max(dt,.001)*18));
 const pose=cameraPose({...player,aimYaw:fpsYaw},cameraMode,cameraMode===3?{...cameraArena,obstacles:match?.obstacles}:cameraArena,cameraZoom);
 const desired=new THREE.Vector3(pose.position.x,pose.position.y,pose.position.z);
 const target=new THREE.Vector3(pose.target.x,pose.target.y,pose.target.z);
 cameraTarget.lerp(target,Math.min(1,dt*5.2));
 if(cameraMode===4||cameraMode===3){camera.position.copy(desired);cameraTarget.copy(target);camera.lookAt(target);return;}
 camera.position.lerp(desired,Math.min(1,dt*7));
 camera.lookAt(cameraTarget);
}
const allWeaponKeys=Object.keys(WEAPONS);
const TEAM_COLORS=Object.freeze([0xff8b7b,0x77b3fa,0x6cd8ad,0xf4c36a,0xc39dff,0x63c8e6,0xe785b9,0xb7cf72]);
let activeTeamColors=TEAM_COLORS;
const normalizeTeamColors=colors=>TEAM_COLORS.map((c,i)=>/^#[0-9a-f]{6}$/i.test(colors?.[i]||'')?parseInt(colors[i].slice(1),16):c);
function tankTeamColor(t){return match?.mode==='FFA'?(t.id==='player'?0xffde69:0xff7b70):activeTeamColors[t.team%activeTeamColors.length]??TEAM_COLORS[0];}
function identityFor(t){return battleIdentity(t,match?.tanks[0],match?.mode,spectating,tankTeamColor(t));}
function updateNameplate(sprite,t,identity){
 const name=String(t.name||(t.id==='player'?el('playerName').value:('AI '+t.id))).trim().slice(0,32);
 const accent='#'+identity.color.toString(16).padStart(6,'0'),level=Math.max(1,Number(t.level)||1);
 const hp=Math.round(20*Math.max(0,Math.min(1,t.hp/Math.max(1,t.maxHp))))/20;
 const shield=Math.round(20*Math.max(0,Math.min(1,t.shield/Math.max(1,t.maxShield))))/20;
 const self=identity.kind==='self',key=[name,level,identity.relation,accent,self?'':hp,self?'':shield].join('|');
 if(sprite.userData.key===key)return;
 sprite.userData.key=key;
 const canvas=sprite.material.map.image,ctx=canvas.getContext('2d');
 const w=416,h=self?68:100;
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
 ctx.clearRect(0,0,w,h);
 ctx.fillStyle='#0a1018';ctx.fillRect(2,2,w-4,h-10);
 ctx.strokeStyle='#e8eef5';ctx.lineWidth=2;ctx.strokeRect(2,2,w-4,h-10);
 ctx.fillStyle=accent;ctx.fillRect(4,4,8,h-14);
 ctx.fillStyle=accent;ctx.font='bold 27px sans-serif';ctx.textAlign='left';ctx.textBaseline='middle';
 ctx.fillText(identity.symbol+' '+identity.relation,22,21,145);
 ctx.fillStyle='#e6edf5';ctx.font='bold 25px sans-serif';ctx.textAlign='right';ctx.fillText('Lv.'+level,w-15,21);
 ctx.fillStyle='#fff';ctx.font='bold 32px sans-serif';ctx.textAlign='left';
 let label=name;while(label.length>1&&ctx.measureText(label).width>w-39)label=label.slice(0,-1);
 if(label!==name){while(label.length>1&&ctx.measureText(label+'…').width>w-39)label=label.slice(0,-1);label+='…';}
 ctx.fillText(label,22,49);
 if(!self){
  const bar=(y,fraction,color)=>{ctx.fillStyle='#34404e';ctx.fillRect(22,y,w-44,9);ctx.fillStyle=color;ctx.fillRect(22,y,(w-44)*fraction,9);};
  bar(68,hp,'#62df8d');bar(80,shield,'#a7b5ff');
 }
 ctx.beginPath();ctx.moveTo(w/2-9,h-9);ctx.lineTo(w/2+9,h-9);ctx.lineTo(w/2,h);ctx.closePath();ctx.fillStyle=accent;ctx.fill();
 sprite.userData.identity={relation:identity.relation,name,level,kind:identity.kind};
 sprite.material.map.needsUpdate=true;
}
const labelPositionScratch=new THREE.Vector3(),labelViewScratch=new THREE.Vector3(),labelNdcScratch=new THREE.Vector3();
function placeBattleNameplates(){
 if(!match)return;
 camera.updateMatrixWorld();
 const height=renderer.domElement.clientHeight||innerHeight,width=renderer.domElement.clientWidth||innerWidth;
 const labelWidth=width<600?152:208;
 const candidates=[];
 for(const t of match.tanks){
  const model=models.get(t.id),plate=model?.userData.nameplate;if(!plate)continue;
  plate.visible=false;
  if(!model.visible||!t.alive)continue;
  const identity=identityFor(t),self=identity.kind==='self';
  if(!self&&tankLabelOccluded(camera.position,{x:model.position.x,y:.9,z:model.position.z},match.obstacles))continue;
  if(identity.kind==='enemy'&&(match.smokes||[]).some(s=>s.time>0&&Math.hypot(t.x-s.x,t.z-s.z)<s.radius))continue;
  updateNameplate(plate,t,identity);
  plate.getWorldPosition(labelPositionScratch);labelViewScratch.copy(labelPositionScratch).applyMatrix4(camera.matrixWorldInverse);
  const depth=-labelViewScratch.z;
  const pixelHeight=labelWidth*(self?68:100)/416;
  const scale=plateWorldScale(depth,camera.getEffectiveFOV(),height,labelWidth,pixelHeight);
  if(!scale)continue;
  labelNdcScratch.copy(labelPositionScratch).project(camera);
  if(Math.abs(labelNdcScratch.x)>1.12||Math.abs(labelNdcScratch.y)>1.12||labelNdcScratch.z>1)continue;
  const sx=(labelNdcScratch.x+1)*width/2,sy=(1-labelNdcScratch.y)*height/2;
  const left=sx-labelWidth/2,right=sx+labelWidth/2,top=sy-pixelHeight,bottom=sy;
  candidates.push({plate,identity,depth,scale,left,right,top,bottom,sx,sy,pixelHeight});
 }
 // Avoid stacked unreadable labels: prefer one's own label, then targets
 // closest to the aiming point. Never detach a label from its actual tank.
 candidates.sort((a,b)=>Number(b.identity.kind==='self')-Number(a.identity.kind==='self')||Math.hypot(a.sx-width/2,a.sy-height/2)-Math.hypot(b.sx-width/2,b.sy-height/2)||a.depth-b.depth);
 const placed=[];
 for(const p of candidates){
  if(placed.some(q=>p.left<q.right+4&&p.right>q.left-4&&p.top<q.bottom+3&&p.bottom>q.top-3))continue;
  p.plate.scale.set(p.scale.width,p.scale.height,1);p.plate.visible=true;
  p.plate.userData.screenRect={x:p.left,y:p.top,width:labelWidth,height:p.pixelHeight};
  placed.push(p);
 }
}
let weaponKeys=[...LEGACY_WEAPON_KEYS];
function tankModel(t){
  const group=createTankVisual(t.kind);
  batchBattleTank(group);
  const teamRing=new THREE.Mesh(new THREE.RingGeometry(.90,1.14,32),new THREE.MeshBasicMaterial({color:identityFor(t).color,side:THREE.DoubleSide,transparent:true,opacity:.95,depthWrite:false}));
  teamRing.rotation.x=-Math.PI/2;teamRing.position.y=.052;group.add(teamRing);
  // Persistent status effects use a second ring so team affiliation stays legible.
  const effectRing=new THREE.Mesh(
    new THREE.RingGeometry(1.14,1.31,32),
    new THREE.MeshBasicMaterial({color:0x79c7ff,side:THREE.DoubleSide,transparent:true,opacity:.7,depthWrite:false})
  );
  effectRing.rotation.x=-Math.PI/2;effectRing.position.y=.058;effectRing.visible=false;group.add(effectRing);
  group.userData.effectRing=effectRing;
  if(t.id==='player'){
   // A camera-facing two-tone marker remains readable over both white stone
   // and dark marble/steel, with the same single draw call as the old cone.
   // Keep depth testing: never reveal the tank through solid obstacles.
   const markerCanvas=document.createElement('canvas');
   markerCanvas.width=64;markerCanvas.height=64;
   const markerCtx=markerCanvas.getContext('2d');
   markerCtx.beginPath();markerCtx.moveTo(8,13);markerCtx.lineTo(56,13);markerCtx.lineTo(32,55);markerCtx.closePath();
   markerCtx.lineJoin='round';markerCtx.lineWidth=8;markerCtx.strokeStyle='#121820';markerCtx.stroke();
   markerCtx.fillStyle='#ffde69';markerCtx.fill();
   const markerTexture=new THREE.CanvasTexture(markerCanvas);
   markerTexture.colorSpace=THREE.SRGBColorSpace;
   const point=new THREE.Sprite(new THREE.SpriteMaterial({map:markerTexture,transparent:true,depthWrite:false,depthTest:true,toneMapped:false}));
   point.name='local-tank-contrast-marker';point.position.set(0,1.96,0);point.scale.set(.72,.72,1);group.add(point);
  }
  const canvas=document.createElement('canvas');canvas.width=416;canvas.height=100;
  const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;tex.minFilter=THREE.LinearFilter;tex.generateMipmaps=false;
  const plate=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthWrite:false,depthTest:true,toneMapped:false}));
  plate.center.set(.5,0);plate.position.set(0,t.id==='player'?2.42:1.7,0);plate.visible=false;
  group.add(plate);group.userData.nameplate=plate;
  updateNameplate(plate,t,identityFor(t));
  group.userData.teamRing=teamRing;scene.add(group);return group;
}
const projectileAssets=createProjectileAssetCache();
function releaseBulletModel(model){
 const trail=model.userData.trail;
 if(trail)removeAndRelease(trail.mesh);
 // Geometry and materials belong to the per-match asset cache.
 model.parent?.remove(model);
}
function bulletModel(b){
 const visual=projectileAssets.create(b.kind,WEAPONS[b.kind]);
 const trail=createProjectileTrail(b.kind,WEAPONS[b.kind]);
 if(trail){visual.userData.trail=trail;scene.add(trail.mesh);}
 scene.add(visual);
 return visual;
}
function makeFlag(){
  flagGroup=new THREE.Group();
  cylinder(.07,2.8,steel,0,1.4,0,flagGroup);
  const pennant=new THREE.Group();pennant.position.y=2.35;
  // A subdivided cloth triangle, with the white border baked into the
  // vertex colours and all points displaced together by a light breeze.
  const positions=[],colors=[],steps=48,white=new THREE.Color(0xf4f1e9),red=new THREE.Color(0xc21f2d);
  const point=(u,v)=>[-1.65*u,(1-u)*.46*v,0];
  function vertex(u,v){positions.push(...point(u,v));const border=u<.035||u>.90||Math.abs(v)>.80;const c=border?white:red;colors.push(c.r,c.g,c.b);}
  for(let i=0;i<steps;i++)for(let j=0;j<12;j++){
   const u=i/steps,U=(i+1)/steps,v=-1+2*j/12,V=-1+2*(j+1)/12;
   vertex(u,v);vertex(U,v);vertex(U,V);vertex(u,v);vertex(U,V);vertex(u,V);
  }
  const geo=new THREE.BufferGeometry(),attr=new THREE.Float32BufferAttribute(positions,3);
  geo.setAttribute('position',attr);geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
  const cloth=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:0xffffff,vertexColors:true,side:THREE.DoubleSide,roughness:.96,emissive:0x260606,emissiveIntensity:.12}));
  pennant.add(cloth);pennant.userData.wave=time=>{
   for(let i=0;i<attr.count;i++){const x=positions[i*3],u=-x/1.65;attr.setZ(i,u*.11*Math.sin(time*5-u*9+positions[i*3+1]*2));}
   attr.needsUpdate=true;geo.computeVertexNormals();
  };
  flagGroup.add(pennant);
  const orb=new THREE.Mesh(new THREE.SphereGeometry(.10,12,12),mat(0xe3e8ec));orb.position.y=2.85;flagGroup.add(orb);
  const ring=new THREE.Mesh(new THREE.RingGeometry(1,1.16,32),new THREE.MeshBasicMaterial({color:0xffd749,side:THREE.DoubleSide}));
  ring.rotation.x=-Math.PI/2;ring.position.y=.03;flagGroup.add(ring);
  scene.add(flagGroup);
}
makeFlag();
function clearModels(){
  clearTimeout(hitMarkerTimer);lastHitText='';lastHitUntil=0;el('hitMarker').hidden=true;
  // Remove transient children before releasing their host tank meshes.
  for(const p of sparks)removeAndRelease(p.mesh);
  for(const m of models.values())removeAndRelease(m);
  for(const m of bulletModels.values())releaseBulletModel(m);
  projectileAssets.clear();
  for(const m of zoneModels.values())removeAndRelease(m);
  models=new Map();bulletModels=new Map();zoneModels=new Map();sparks.length=0;projectileSamples.clear();
}
function selectedLocalRoomTeams(){
 const room=document.querySelector('.lobby-local-room:not([hidden])');
 const local=room?getLocalRoomSettings(room):null;
 if(!local||local.mode==='FFA')return null;
 const selectors=[...room.querySelectorAll('select[data-local-team]')];
 return normalizeLocalRoomTeams(selectors.map(select=>select.value),local);
}
function selectedLocalRoomBots(){
 const room=document.querySelector('.lobby-local-room:not([hidden])');
 const local=room?getLocalRoomSettings(room):null;
 if(!local)return null;
 return normalizeLocalRoomBotKinds([...room.querySelectorAll('select[data-local-tank]')].map(select=>select.value),local);
}
function start(){
  if(contextLost)return;
  el('startupWarning').hidden=true;
  const vehicle=window.xtankAccount?.getActiveVehicle?.();if(!vehicle&&!window.xtankAccount?.isQaGuest?.())return window.xtankAccount?.show?.();
  el('battleChat').hidden=true;
  paused=true;qaEvents.length=0;qaEffectFrames.clear();
  spectating=false;officialRound=false;roundSettlementSaved=false;
  online?.close();online=null;networkSlot=null;
  try {
    clearModels();
    const room=document.querySelector('.lobby-local-room:not([hidden])'),local=room?getLocalRoomSettings(room):null;
    if(room&&!local)throw Error('請重新建立本機 AI 房間');
    const config=local??{mode:el('modeSelect').value,mapId:el('mapSelect').value,capacity:el('roomCapacity').value,
      minutes:el('roomMinutes').value,flagTarget:el('roomFlagTarget').value,killTarget:el('roomKillTarget').value,
      teamCount:el('roomTeamCount').value,ruleClass:el('ruleClass').value};
    match=new Game({mode:config.mode,selectedTank:el('tankSelect').value,mapId:config.mapId,seed:Date.now()>>>0,size:Number(config.capacity),minutes:Number(config.minutes),flagTarget:Number(config.flagTarget),killTarget:Number(config.killTarget),teamCount:Number(config.teamCount),teamAssignments:selectedLocalRoomTeams(),botKinds:selectedLocalRoomBots()});
    activeTeamColors=normalizeTeamColors(config.teamColors);
    match.tanks.forEach((t,i)=>{t.name=i===0?(window.xtankAccount?.getNickname?.()||el('playerName').value||'玩家'):'電腦 AI '+i;});
    buildLevel(match.mapId,match.obstacles);
    const practice=readPracticeGear(window.localStorage);
     officialWeaponAllowlist=vehicle?new Set(vehicle.weapons.filter(k=>allWeaponKeys.includes(k))):null;
     weaponKeys=battleWeaponKeys(officialWeaponAllowlist,practice.weapon);
      if(vehicle&&!officialWeaponAllowlist.size)throw Error('此坦克未配裝武器');
     match.tanks[0].weapon=vehicle?[...officialWeaponAllowlist][0]:practice.weapon;
     match.tanks[0].equippedWeapons=vehicle?[...officialWeaponAllowlist]:[...weaponKeys];
     if(vehicle){const t=match.tanks[0];t.upgrades=config.ruleClass==='growth'?vehicle.upgrades:{};t.level=vehicle.level||1;t.totalXp=vehicle.total_xp||0;t.maxShield=Math.round(t.maxShield*(1+.02*effectiveUpgrade(t.upgrades.energy||0)));t.shield=t.maxShield;}
     match.tanks[0].itemSlots=vehicle?vehicle.items.slice(0,7):practice.slots;match.tanks[0].itemsRemaining=Object.fromEntries(Object.keys(ITEMS).map(id=>[id,(vehicle?vehicle.items.includes(id):practice.slots.includes(id)&&practice.items[id])?999:0]));
     for(const t of match.tanks)models.set(t.id,tankModel(t));
    cameraMode=3;needsSpawnAim=false;
    fpsYaw=headingToward(match.tanks[0].x,match.tanks[0].z,WIDTH/2,DEPTH*.36);
    refreshFirstPersonModel(match.tanks[0].kind);showCameraMode();
   resultShown=false;accum=0;keyboard.clear();mouseFireHeld=false;fireHeld=false;fireQueued=false;itemQueue=0;abilityQueue=false;selectedWeapon=Math.max(0,weaponKeys.indexOf(match.tanks[0].weapon));selectedItem=1;
    el('startMenu').hidden=true;el('resultMenu').hidden=true;el('hud').hidden=false;el('pauseBadge').hidden=true;
    camera.position.set(match.tanks[0].x,1.2,match.tanks[0].z+.8);cameraTarget.set(match.tanks[0].x,1.2,match.tanks[0].z-15);
    viewUpdate(0);renderer.render(scene,camera);
    last=performance.now();accum=0;paused=false;
    updateHUD();
  } catch(e){console.error(e);goHome();const warning=el('startupWarning');warning.hidden=false;warning.textContent='啟動失敗：'+e.message+'。請返回房間設定後重試。';}
}
function openLocalRoom(){
 // The authenticated lobby owns its separate local room component.
 if(!el('localRoomPanel'))return;
 const vehicle=window.xtankAccount?.getActiveVehicle?.();
 if(!vehicle&&!window.xtankAccount?.isQaGuest?.())return window.xtankAccount?.show?.();
 const config={
  capacity:Number(el('roomCapacity').value),
  mode:el('modeSelect').value,
  mapName:MAPS[el('mapSelect').value]?.name||'戰場',
  teamCount:Number(el('roomTeamCount').value),
  minutes:Number(el('roomMinutes').value),
  killTarget:Number(el('roomKillTarget').value),
  flagTarget:Number(el('roomFlagTarget').value),
  playerName:window.xtankAccount?.getNickname?.()||el('playerName').value.trim()||'玩家',
  tankKind:vehicle?.tank_id||el('tankSelect').value
 };
 el('localRoomSummary').textContent=localRoomSummary(config);
 el('localRoomRoster').replaceChildren(...localRoomRoster(config).map(seat=>{
  const li=document.createElement('li'),name=document.createElement('strong'),team=document.createElement('span');
  name.textContent=seat.isHuman?seat.name+' · '+seat.tankKind+'-TANK':seat.name;
  team.textContent=seat.team===null?'自由混戰':
   config.mode==='FLAG_HOLD'?(seat.team===0?'紅隊':'藍隊'):'第'+(seat.team+1)+'隊';
  li.append(name,team);li.className=seat.isHuman?'is-player':'is-ai';
  return li;
 }));
 el('localRoomPanel').hidden=false;
 el('localRoomPanel').scrollIntoView?.({block:'nearest',behavior:'smooth'});
}
function goHome(){
  battleAudio.stopDrive();clearBattleInput();
  el('battleChat').hidden=true;
  spectating=false;
  online?.close();online=null;networkSlot=null;networkRoomId=null;officialWeaponAllowlist=null;
  officialRound=false;roundSettlementSaved=false;
  el('networkLobby').hidden=true;if(el('localRoomPanel'))el('localRoomPanel').hidden=true;
  // The authenticated lobby builds a different AI-room panel. Clear it when
  // returning from battle; otherwise the previous room remains over the hub.
  const authenticatedRoom=document.querySelector('.lobby-local-room');
  if(authenticatedRoom)authenticatedRoom.hidden=true;
  const createPanel=document.querySelector('.lobby-create');
  if(createPanel)createPanel.hidden=true;
  paused=true;match=null;clearModels();el('startMenu').hidden=false;el('resultMenu').hidden=true;
  el('hud').hidden=true;el('pauseBadge').hidden=true;el('matchInfo').textContent='未開始';
  if(document.pointerLockElement)document.exitPointerLock();
}
function muzzleFlash(color,x,z,yaw,size=.2,model=null){
 const mount=(parent,position,angle,scale)=>{
  if(sparks.length>=218)return;
  const {mesh,corona}=createMuzzleFlash(color,angle,scale);
  mesh.position.copy(position);corona.position.copy(position);
  parent.add(mesh,corona);
  sparks.push({mesh,life:.16,total:.16,opacity:.58,muzzle:true},{mesh:corona,life:.10,total:.10,opacity:.52,muzzle:true});
 };
 let attached=false;
 for(const barrel of model?.userData?.barrels||[]){
  const tip=muzzleLocalPosition(barrel,.09);
  if(!tip)continue;
  // Never draw a world-sized flash directly in front of the cockpit lens.
  mount(barrel.parent,tip,0,Math.min(.11,size*.52));attached=true;
 }
 if(!attached)mount(scene,new THREE.Vector3(x,.82,z),yaw,Math.min(.15,size));
}
function flash(color, x, z, size=.22){
  if(sparks.length>=220)return;
  const mesh=new THREE.Mesh(new THREE.SphereGeometry(size,16,12),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.58,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}));
  mesh.position.set(x,.65,z);scene.add(mesh);sparks.push({mesh,life:.20,total:.20,opacity:.58,expansion:.65,coverageGuard:true});
}
function pulseRing(color,x,z,radius=.75){
  if(sparks.length>=220)return;
  const mesh=new THREE.Mesh(
   new THREE.RingGeometry(radius*.91,radius,48),
   new THREE.MeshBasicMaterial({color,transparent:true,opacity:.48,side:THREE.DoubleSide,depthWrite:false}));
  mesh.rotation.x=-Math.PI/2;mesh.position.set(x,.09,z);scene.add(mesh);
  sparks.push({mesh,life:.42,total:.42,opacity:.48,expansion:.22,coverageGuard:true});
}
// Bounded transient debris: directional sparks rise and fall, instead of
// spawning more stationary expanding spheres. Visual only; no damage or RNG
// from the authoritative simulation is consumed.
function burstDebris(color,x,z,count=8,power=1,y=.55){
  const n=Math.min(count,Math.max(0,160-sparks.length));
  for(let i=0;i<n;i++){
    const a=i*2.39996323, speed=(1.4+(i%5)*.41)*power;
    const mesh=new THREE.Mesh(new THREE.BoxGeometry(.035,.035,.13),
      new THREE.MeshBasicMaterial({color,transparent:true,opacity:.95,depthWrite:false}));
    mesh.position.set(x,y,z);mesh.rotation.y=-a;scene.add(mesh);
    const life=.32+(i%4)*.085;
    sparks.push({mesh,life,total:life,opacity:.95,velocity:new THREE.Vector3(Math.sin(a)*speed,(1.1+(i%3)*.5)*power,Math.cos(a)*speed)});
  }
}
// Layered smoke puffs persist after a real blast and drift upward.
function explosionVolume(x,z,color,power=1,y=.44){
 if(sparks.length>217)return;
 for(const layer of createExplosionLayers(color,power)){
  layer.mesh.position.set(x,y,z);scene.add(layer.mesh);sparks.push(layer);
 }
}
function blastCloud(x,z,power=1,y=.45){
  for(let i=0;i<Math.min(5,Math.max(0,200-sparks.length));i++){
    const a=i*2.39996323;
    const mesh=new THREE.Mesh(new THREE.IcosahedronGeometry(.15*power,1),
      new THREE.MeshBasicMaterial({color:i%2?0x49474a:0x746b64,transparent:true,opacity:.24,depthWrite:false}));
    mesh.position.set(x+Math.cos(a)*.12,y,z+Math.sin(a)*.12);scene.add(mesh);
    const life=.9+i*.18;
    sparks.push({mesh,life,total:life,opacity:.24,smoke:true,coverageGuard:true,velocity:new THREE.Vector3(Math.cos(a)*.32,.45+i*.09,Math.sin(a)*.32)});
  }
}
let hitMarkerTimer,lastHitText='',lastHitUntil=0;
function handleEvents(events){
  for(const e of events){
    const effectStart=sparks.length;
    const own=e.id==='player'||e.owner==='player';
    const player=match?.tanks.find(t=>t.id==='player'),source=match?.tanks.find(t=>t.id===(e.owner||e.id));
    // Both local and remote cues use the tank in the current engine snapshot.
    const concealedPlacement=e.type==='fire'&&WEAPONS[e.weapon]?.hidden&&!projectileVisibleTo({kind:e.weapon,owner:e.owner,team:source?.team,x:e.x,z:e.z},spectating?null:player,match?.mode);
    if(!concealedPlacement&&!document.hidden&&!contextLost)battleAudio.event(e,own,eventAudibility(e,player,source,own),
      e.type==='ability'?TANKS[source?.kind]?.ability:undefined);
    if(e.type==='fire'&&!WEAPONS[e.weapon]?.mine){
      const colors={hurricane:0xffb45b,death_knight:0xff526e,vulcan:0xfff2cc,plasma:0x769cff,chemical:0x56ffc7,ion_missile:0x58eaff,mine:0xf0d44e,flak:0xffb24c,tomahawk:0xff7357};
      const t=match?.tanks.find(t=>t.id===e.owner);
      const x=e.x-(t?Math.sin(t.aimYaw)*1.0:0),z=e.z-(t?Math.cos(t.aimYaw)*1.0:0);
      const model=e.owner==='player'&&cameraMode===4?firstPersonModel:models.get(e.owner);
      muzzleFlash(colors[e.weapon]||WEAPONS[e.weapon]?.color||0xffd16c,x,z,t?.aimYaw||0,e.weapon==='death_knight'?.30:.21,model);
    }
    if(e.type==='beam'){
      const dx=e.endX-e.x,dz=e.endZ-e.z,length=Math.hypot(dx,dz);
      if(length>.01){
        const color=WEAPONS[e.weapon]?.color||0xff4040;
        for(const [radius,opacity,col] of [[.075,1,0xfff6ee],[.20,.55,color],[.42,.18,color]]){
          const mesh=new THREE.Mesh(new THREE.CylinderGeometry(radius,radius,length,10),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity,depthWrite:false}));
          mesh.position.set((e.x+e.endX)/2,.84,(e.z+e.endZ)/2);
          mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(dx,0,dz).normalize());scene.add(mesh);
          sparks.push({mesh,life:.65,total:.65,beam:true,opacity});
        }
        flash(color,e.endX,e.endZ,.38);
      }
    }
    if(e.type==='death'){
      pulseRing(0xff7739,e.x,e.z,1.65);
      burstDebris(0xffb15e,e.x,e.z,16,1.5);
      explosionVolume(e.x,e.z,0xff8a39,1.8);
      blastCloud(e.x,e.z,1.8);
      for(let j=0;j<3;j++){const a=j*Math.PI*2/3;flash(j%2?0xffa13f:0xffe1a0,e.x+Math.cos(a)*.42,e.z+Math.sin(a)*.42,.14);}
    }
    if(e.type==='shield'||e.type==='radar'||e.type==='ability'||e.type==='teamRepair')
      pulseRing(e.type==='radar'?0x72e8ed:e.type==='ability'?0xf9d65d:0x6ba8ff,e.x,e.z,e.type==='radar'?2.8:1.25);
    if(e.type==='explosion'){
      pulseRing(WEAPONS[e.weapon]?.color||0xff923d,e.x,e.z,WEAPONS[e.weapon]?.splash||1.25);
      // The impact height comes from the same authoritative projectile that was stopped.
      const y=Number.isFinite(e.y)?Math.max(.13,e.y):.44;
      burstDebris(WEAPONS[e.weapon]?.color||0xffb35e,e.x,e.z,10,1.1,y);
      const power=Math.min(3,1+(WEAPONS[e.weapon]?.splash||0)*.09);
      explosionVolume(e.x,e.z,WEAPONS[e.weapon]?.color||0xff9838,power,y);
      blastCloud(e.x,e.z,power,y);
    }
    if(e.type==='hit'){
      pulseRing(e.hpDamage>0?0xffa260:0x66d7ff,e.x,e.z,.62);
      burstDebris(e.hpDamage>0?0xffc078:0x8beaff,e.x,e.z,7,.85);
      flash(e.hpDamage>0?0xffcb83:0x88e7ff,e.x,e.z,.16);
      if(e.owner==='player'&&e.id!=='player'){
        lastHitText=`命中：血量 -${(e.hpDamage||0).toFixed(1)} ／護盾 -${(e.shieldDamage||0).toFixed(1)}`;lastHitUntil=performance.now()+1600;
        const marker=el('hitMarker');marker.hidden=false;clearTimeout(hitMarkerTimer);hitMarkerTimer=setTimeout(()=>{marker.hidden=true},180);
      }
    }
    // The five special items have independent, visible combat effects.
    // A combat event is the only source of truth: do not show an effect when
    // the server rejected the item or when it was still on cooldown.
    if(e.type==='itemEffect'){
      const effects={
        battlefield:{color:0xff493f,radius:3.2},
        vampire:{color:0xb57aff,radius:2.3},
        ammo_double:{color:0xffd15a,radius:1.6},
        stun:{color:0x79c7ff,radius:1.7},
        slow:{color:0x6de7dd,radius:2.1}
      };
      const effect=effects[e.item];
      if(effect){
        pulseRing(effect.color,e.x,e.z,effect.radius);
        flash(effect.color,e.x,e.z,.28);
        if(e.item==='vampire'){
          const caster=match?.tanks.find(t=>t.id===e.id);
          if(caster)for(const enemy of match.tanks){
            if(!enemy.alive||enemy.id===caster.id||(match.mode!=='FFA'&&enemy.team===caster.team))continue;
            pulseRing(effect.color,enemy.x,enemy.z,.75);
          }
        }
      }
    }
    if(e.type==='repair')pulseRing(0x60e2a9,e.x,e.z,.9);
    if(e.type==='boost')pulseRing(0xffdb58,e.x,e.z,.68);
    if(e.type==='flagScore')pulseRing(e.team===0?0xff655d:0x65a9fc,e.x||WIDTH/2,e.z||DEPTH/2,1.4);
    if(e.type==='respawn'){
      pulseRing(0x8be4ff,e.x,e.z,1.1);
      // A player may respawn on the opposite edge from their former position.
      // Retaining the old first-person heading can face the blank outside wall.
      // Events already alias the local authoritative slot to "player".
      fpsYaw=yawAfterPlayerRespawn(e,fpsYaw,{cameraMode,spectating,width:WIDTH,depth:DEPTH});
    }
    if(e.type==='hit'&&e.id==='player'){
      el('statusText').textContent='受到攻擊！';
    }
    if(e.type==='death'&&e.id==='player')el('statusText').textContent='坦克被擊毀 · 等待重生';
    if(e.type==='flagPickup')el('statusText').textContent=e.id==='player'?'你拿到旗幟！':'有人拿到旗幟！';
    if(e.type==='flagScore')el('statusText').textContent=e.team===0?'紅隊成功得分！':'藍隊成功得分！';
    const bornAt=performance.now();
    for(let i=effectStart;i<sparks.length;i++){const s=sparks[i];s.bornAt=bornAt;s.updatedAt=bornAt;s.opacity=s.opacity??s.mesh.material.opacity;}
    if(qaEffectCapture&&['fire','beam','hit','explosion','death'].includes(e.type)){
      const key=e.type==='hit'||e.type==='death'||e.type==='fire'||e.type==='beam'?(e.owner==='player'?'player-'+e.type:'npc-'+e.type):e.type;
      for(let i=effectStart;i<sparks.length;i++)sparks[i].evidence={key,event:{...e,tick:match?.tick}};
    }
  }
}
const renderHeadingScratch=new THREE.Quaternion(),renderTravelScratch=new THREE.Vector3(),renderUp=new THREE.Vector3(0,1,0);
function viewUpdate(dt){
  const effectNow=performance.now();
  for(const s of sparks){
    if(!Number.isFinite(s.bornAt)){s.bornAt=effectNow;s.updatedAt=effectNow;}
    const step=effectStep(s,effectNow);s.life=step.life;s.updatedAt=step.updatedAt;
    if(!s.life)continue;
    const phase=s.life/s.total;
    s.mesh.material.opacity=phase*(s.opacity??1);
    if(s.smoke){s.mesh.position.addScaledVector(s.velocity,step.dt);s.mesh.scale.setScalar(1+(1-phase)*4);}
    else if(s.velocity){s.velocity.y-=5*step.dt;s.mesh.position.addScaledVector(s.velocity,step.dt);s.mesh.position.y=Math.max(.04,s.mesh.position.y);s.mesh.scale.setScalar(Math.max(.15,phase));}
    else if(s.muzzle)s.mesh.scale.setScalar(.60+phase*.40);
    else if(s.expansion)s.mesh.scale.setScalar(1+(1-phase)*s.expansion);
    else if(!s.beam)s.mesh.scale.setScalar(1+(1-phase)*2);
  }
  for(let i=sparks.length-1;i>=0;i--){if(sparks[i].life<=0){removeAndRelease(sparks[i].mesh);sparks.splice(i,1);}}
  if(!match||!match.tanks.length)return;
  // First-person cockpit is animated using the same weapon cooldown as the outside model.
  const playerTank=match.tanks[0];
  if(firstPersonModel&&firstPersonKind===playerTank.kind){
    setLocalStealthVisual(firstPersonModel,!spectating&&playerTank.alive&&playerTank.kind==='S'&&playerTank.abilityTime>0);
    if(firstPersonModel.visible)animateTankVisual(firstPersonModel,playerTank,dt,performance.now()/1000);
  }
  for(const t of match.tanks){
    let m=models.get(t.id);
    if(!m){m=tankModel(t);models.set(t.id,m);}
    m.visible=t.alive&&!(cameraMode===4&&t.id==='player');
    const snap=!m.userData.motionReady||!t.alive||Math.hypot(m.position.x-t.x,m.position.z-t.z)>4;
    const blend=snap?1:1-Math.exp(-Math.max(dt,.001)*26);
    m.position.x+=(t.x-m.position.x)*blend;m.position.y=.04;m.position.z+=(t.z-m.position.z)*blend;
    m.rotation.y+=normalizeAimYaw(t.yaw-m.rotation.y)*blend;
    const turret=m.userData.turret;turret.rotation.y+=normalizeAimYaw(t.aimYaw-t.yaw-turret.rotation.y)*blend;
    m.userData.motionReady=t.alive;
    setLocalStealthVisual(m,!spectating&&t.id==='player'&&t.alive&&t.kind==='S'&&t.abilityTime>0);
    animateTankVisual(m,t,dt,performance.now()/1000);
    m.userData.teamRing.material.color.setHex(identityFor(t).color);
    const effectRing=m.userData.effectRing;
    if(effectRing){
      const stunned=t.stunTime>0,slowed=t.slowTime>0,draining=t.vampireTime>0;
      effectRing.visible=stunned||slowed||draining;
      if(effectRing.visible){
        effectRing.material.color.setHex(stunned?0x79c7ff:slowed?0x6de7dd:0xb57aff);
        effectRing.material.opacity=.52+.20*Math.sin(performance.now()/190);
      }
    }
    const ownTeam=t.id==='player'||match.mode!=='FFA'&&t.team===match.tanks[0].team;
    if(t.kind==='S'&&t.abilityTime>0&&!ownTeam)m.visible=false;
  }
  const live=new Set(match.projectiles.map(b=>b.id));
  for(const [id,m] of bulletModels)if(!live.has(id)){releaseBulletModel(m);bulletModels.delete(id);}
  for(const b of match.projectiles){
    let mesh=bulletModels.get(b.id);
    if(!mesh){mesh=bulletModel(b);bulletModels.set(b.id,mesh);}
    const w=WEAPONS[b.kind];
    const own=match.tanks[0];
    mesh.visible=projectileVisibleTo(b,spectating?null:own,match.mode);
    mesh.position.set(b.x,b.y??(w.mine?.13:.84),b.z);
    if(!w.mine&&Number.isFinite(b.vx)&&Number.isFinite(b.vz)){
      const flightRange=Math.max(.01,b.arcRange??w.range??1);
      // Arc shells point along the local trajectory tangent, not straight up.
      const climb=w.arc?4*w.arc*(1-2*Math.min(1,(b.travel||0)/flightRange))*w.speed/flightRange:0;
      const travel=renderTravelScratch.set(b.vx,climb,b.vz);
      if(travel.lengthSq()>1e-8)
        mesh.quaternion.setFromUnitVectors(renderUp,travel.normalize());
    }
    // Spin only the projectile artwork, without undoing its flight direction.
    if(['chemical','roller','blade'].includes(b.kind)&&mesh.userData.spinCore)
      mesh.userData.spinCore.rotation.y+=dt*6;

  }
  const zones=[...(match.smokes||[]).map(z=>({...z,zone:'smoke'})),
    ...(match.repairFields||[]).map(z=>({...z,zone:'repair'}))];
  const liveZones=new Set(zones.map(z=>z.zone+'-'+z.id));
  for(const [key,obj] of zoneModels)if(!liveZones.has(key)){removeAndRelease(obj);zoneModels.delete(key);}
  for(const zone of zones){
    const key=zone.zone+'-'+zone.id;
    let mesh=zoneModels.get(key);
    if(!mesh){
      const material=new THREE.MeshBasicMaterial({color:zone.zone==='smoke'?0xbec6d0:0x70e7a9,
        transparent:true,opacity:zone.zone==='smoke'?.13:.38,depthWrite:false,side:THREE.DoubleSide});
      mesh=zone.zone==='smoke'
       ?new THREE.Mesh(new THREE.CylinderGeometry(zone.radius,zone.radius,1.8,24),material)
       :new THREE.Mesh(new THREE.RingGeometry(zone.radius-.14,zone.radius,40),material);
      if(zone.zone==='repair')mesh.rotation.x=-Math.PI/2;
      scene.add(mesh);zoneModels.set(key,mesh);
    }
    mesh.position.set(zone.x,zone.zone==='smoke'?.85:.10,zone.z);
    mesh.material.opacity=(zone.zone==='smoke'?.13:.38)*Math.min(1,zone.time);
  }
  flagGroup.visible=match.mode==='FLAG_HOLD'&&!match.flag.respawn;
  if(flagGroup.visible){
    flagGroup.position.set(match.flag.x,.03,match.flag.z);
    flagGroup.children[1].rotation.y=Math.atan2(camera.position.x-flagGroup.position.x,camera.position.z-flagGroup.position.z)+Math.sin(performance.now()*.003)*.14;
    flagGroup.children[1].userData.wave?.(performance.now()/1000);
  }
  const followed=match.tanks[0],visual=models.get(followed.id);
  updateFollowCamera(visual?{...followed,x:visual.position.x,z:visual.position.z}:followed,dt);
  // Use the actual frame's camera for the view-facing ribbon and its bounds.
  for(const [id,mesh] of bulletModels)if(mesh.userData.trail)updateProjectileTrail(mesh.userData.trail,mesh,camera,effectNow,online?null:projectileSamples.get(id));
  placeBattleNameplates();
  // Apply after the current camera pose, not the previous frame's pose.
  for(const s of sparks)if(s.coverageGuard&&s.life>0){
   s.mesh.material.opacity=guardedEffectOpacity(s.mesh,camera,s.mesh.material.opacity);
  }
}
function aimYaw(){
  const reticle=el('aimReticle');if(reticle){reticle.style.left='50%';reticle.style.top='50%';}
  if(CAMERA_MODES.includes(cameraMode))return normalizeAimYaw(fpsYaw);
  const r=renderer.domElement.getBoundingClientRect();
  const x=((mouseX-r.left)/r.width)*2-1,y=-((mouseY-r.top)/r.height)*2+1;
  raycaster.setFromCamera(new THREE.Vector2(x,y),camera);
  if(!raycaster.ray.intersectPlane(ground,cursor))return match?.tanks?.[0]?.aimYaw||0;
  const t=match?.tanks[0];if(!t)return 0;
  return Math.atan2(-(cursor.x-t.x),-(cursor.z-t.z));
}
function tick(dt){
  const dx=paused?0:Number(keyboard.has(bindings.right))-Number(keyboard.has(bindings.left));
  const dz=paused?0:Number(keyboard.has(bindings.backward))-Number(keyboard.has(bindings.forward));
  const moveX=Math.cos(fpsYaw)*dx+Math.sin(fpsYaw)*dz;
  const moveZ=-Math.sin(fpsYaw)*dx+Math.cos(fpsYaw)*dz;
  if(online){
    if(spectating)return;
    networkAccumulator+=dt;
    if(networkAccumulator>=.05){
      networkAccumulator=0;
      online.send({type:'INPUT',seq:++networkSeq,dx:moveX,dz:moveZ,aimYaw:aimYaw(),fire:!paused&&(fireHeld||fireQueued),
        weapon:weaponKeys[selectedWeapon],item:paused?0:itemQueue,ability:!paused&&abilityQueue});
      itemQueue=0;abilityQueue=false;fireQueued=false;
    }
  }else{
    const events=match.update(dt,{dx:moveX,dz:moveZ,aimYaw:aimYaw(),fire:fireHeld||fireQueued,item:itemQueue,ability:abilityQueue});
    itemQueue=0;abilityQueue=false;fireQueued=false;sampleProjectilePaths(performance.now());handleEvents(events);
    if(match.ended)showResult();
  }
}
function showResult(){
  if(!match||resultShown)return;
  el('pauseBadge').hidden=true;
  resultShown=true;paused=true;clearBattleInput();battleAudio.stopDrive();if(document.pointerLockElement)document.exitPointerLock();
  const info=match.summary();
  const own=match.tanks.find(t=>t.id==='player');
  el('resultTitle').textContent=spectating?'觀戰結束':info.title;
  el('resultStats').textContent=(spectating?'觀戰紀錄':('擊破 '+info.kills+' / 被擊破 '+info.deaths+
    ' / 助攻 '+(own?.assists||0)+' / 傷害 '+Math.round(own?.damage||0)+
    (match.mode==='FLAG_HOLD'?' / 旗分 '+(own?.score||0):'')))+
    (!spectating&&info.rank?' / 名次 第 '+info.rank+' 名':'')+
    (info.teamScore?' / '+info.teamScore.map((score,i)=>(match.mode==='FLAG_HOLD'?(i===0?'紅隊':'藍隊'):'第'+(i+1)+'隊')+' '+score).join('、'):'');
  el('resultRewards').textContent=spectating?'觀戰不會獲得正式獎勵':
    !online?'單機練習不發放正式獎勵':
    !officialRound?'LAN 練習不發放正式獎勵':'等待官方資料庫結算與入帳…';
  if(own&&!spectating)el('resultRewards').textContent+=' · 本場坦克經驗 +'+(own.earnedXp||0);
  el('resultMenu').hidden=false;
  updateRematchAvailability();
}
function updateRematchAvailability(){
  const pending=!!online&&officialRound&&!roundSettlementSaved&&!spectating;
  const button=el('againButton');
  button.disabled=pending;
  button.textContent=spectating?'結束觀戰':pending?'官方獎勵入帳中…':'重新開戰';
  if(resultShown&&pending&&!el('resultStats').textContent.includes('獎勵結算中'))
    el('resultStats').textContent+='  /  獎勵結算中，請保留此畫面';
}
function updateHUD(){
  const p=match?.tanks[0];
  // Own applied battle state only: standard/LAN practice and spectators never
  // borrow the garage value or a followed opponent's upgrade.
  const level=!spectating&&p?.id==='player'?p.upgrades?.collision:null;
  const collision=el('hudCollisionUpgrade');
  const collisionText=Number.isInteger(level)&&level>0?'碰撞傷害 Lv.'+level:'';
  if(collision.textContent!==collisionText)collision.textContent=collisionText;
  collision.hidden=!collisionText;
  if(!p)return;
  if(firstPersonKind!==p.kind)refreshFirstPersonModel(p.kind);
  const xp=xpProgress((p.totalXp||0)+(p.earnedXp||0));const xpHud=el('hudExperience');if(xpHud){xpHud.textContent='LV. '+xp.level+' · '+(xp.required?xp.current+' / '+xp.required:'MAX')+' XP · 本場 +'+(p.earnedXp||0)+(officialRound?'（待結算）':'（練習）');el('hudExperienceBar').value=xp.percent;}
  el('hpText').textContent=Math.ceil(p.hp)+'/'+p.maxHp;
  el('shieldText').textContent=Math.ceil(p.shield)+'/'+p.maxShield;
  el('hpBar').style.width=(100*p.hp/p.maxHp)+'%';
  el('shieldBar').style.width=(100*p.shield/p.maxShield)+'%';
  const mode=match.mode==='FFA'?'個人死鬥':match.mode==='TDM'?'團隊死鬥':'奪旗';
  el('matchInfo').textContent=mode+' · '+MAPS[match.mapId].name+' · '+match.tanks.length+' 台坦克';
  const score=matchScoreboard(match,p);
  const scoreEntries=el('scoreEntries'),scoreKey=score.entries.join('|');
  if(scoreEntries.dataset.current!==scoreKey){
    scoreEntries.replaceChildren(...score.entries.map(text=>{
      const cell=document.createElement('span');cell.className='score-entry';cell.textContent=text;return cell;
    }));
    scoreEntries.dataset.current=scoreKey;
  }
  const target=el('scoreTarget'),clock=el('scoreClock');
  if(target.textContent!==score.target)target.textContent=score.target;
  target.hidden=!score.target;
  if(clock.textContent!==score.clock)clock.textContent=score.clock;
  const abilityButton=el('hudAbilityButton');if(abilityButton){abilityButton.disabled=spectating||paused||!p.alive||(p.abilityTime<=0&&p.hp<=1);const abilityLabel='特殊技能 ['+displayCode(bindings.ability)+'] '+(p.abilityTime>0?'已啟用 · 關閉':p.hp<=1?'能量不足':'啟用');if(abilityButton.textContent!==abilityLabel)abilityButton.textContent=abilityLabel;const pressed=String(p.abilityTime>0);if(abilityButton.getAttribute('aria-pressed')!==pressed)abilityButton.setAttribute('aria-pressed',pressed);}
  if(!p.alive)el('statusText').textContent='重生倒數 '+Math.ceil(p.respawn)+' 秒';
  else if(p.abilityTime>0)el('statusText').textContent='特殊技能啟用中 · 消耗能量';
  else if(performance.now()<lastHitUntil)el('statusText').textContent=lastHitText;
  else if(match.mode==='FLAG_HOLD'&&match.flag.holder===p.id)el('statusText').textContent='奪旗成功，帶回'+(p.team===0?'紅':'藍')+'隊基地得分';
  else if(p.stunTime>0)el('statusText').textContent='定身中 '+p.stunTime.toFixed(1)+' 秒';
  else if(p.slowTime>0)el('statusText').textContent='減速中 '+p.slowTime.toFixed(1)+' 秒';
  else el('statusText').textContent='技能：'+(p.hp<=1?'能量不足':'就緒');
   const weapons=weaponKeys.map((k,i)=>{
    const w=WEAPONS[k],ammo=w.ammo<0?'∞':p.ammo[k]||0;
     const locked=officialWeaponAllowlist&&!officialWeaponAllowlist.has(k);
    return '<div class="slot '+(k===p.weapon?'selected':'')+(locked?' locked':'')+'">'+displayCode(bindings['weapon'+(i+1)])+'. '+equipmentIcon(k)+'<span class="weapon-name">'+w.name+'</span>'+'<small>'+(locked?'未配裝':'彈量 '+ammo)+'</small></div>';
  }).join('');
  const weaponList=el('weaponList');if(weaponList.dataset.lastMarkup!==weapons){weaponList.innerHTML=weapons;weaponList.dataset.lastMarkup=weapons;}
  const itemList=el('itemList'),slots=(p.itemSlots||DEFAULT_ITEM_SLOTS).slice(0,7);
  if(itemList){
    const markup=Array.from({length:7},(_,i)=>{
      const id=slots[i],item=ITEMS[id];
      const state=hudItemState(p,item?id:null);
      return '<div class="item-slot '+(state.empty?'empty':state.seconds>0?'cooldown':'')+
       (selectedItem===i+1?' selected':'')+'" data-item-slot="'+(i+1)+'">'+(item?equipmentIcon(id):'◇')+
       ' '+displayCode(bindings['item'+(i+1)])+' '+(item?.name||'空槽')+'<small>'+state.label+
       (state.remaining===null?'':' · '+state.remaining)+'</small></div>';
    }).join('');
    if(itemList.dataset.lastMarkup!==markup){itemList.innerHTML=markup;itemList.dataset.lastMarkup=markup;}
  }
  // Original-style wing displays reuse current combat truth; no duplicate game state.
  const currentWeapon=p.weapon,activeWeapon=WEAPONS[currentWeapon];
  if(activeWeapon){
    const icon=el('hudWeaponIcon');
    if(icon&&icon.dataset.asset!==currentWeapon){icon.innerHTML=equipmentIcon(currentWeapon);icon.dataset.asset=currentWeapon;}
    el('hudWeaponName').textContent=activeWeapon.name;
    el('hudWeaponAmmo').textContent=activeWeapon.ammo<0?'∞':'×'+(p.ammo[currentWeapon]??0);
  }
  const currentItemId=slots[selectedItem-1],activeItem=ITEMS[currentItemId];
  const icon=el('hudItemIcon');
  if(icon&&icon.dataset.asset!==(currentItemId||'empty')){
    icon.innerHTML=activeItem?equipmentIcon(currentItemId):'<span class="classic-empty-item">—</span>';
    icon.dataset.asset=currentItemId||'empty';
  }
  el('hudItemName').textContent=activeItem?.name||'空槽';
  const itemState=hudItemState(p,activeItem?currentItemId:null);
  const itemStatus=el('hudItemStatus');
  itemStatus.hidden=!activeItem;
  const ready=String(!itemState.disabled);if(itemStatus.dataset.ready!==ready)itemStatus.dataset.ready=ready;
  if(itemStatus.textContent!==itemState.label)itemStatus.textContent=itemState.label;
  el('hudItemCount').textContent=!activeItem?'—':itemState.remaining===null?'F'+selectedItem:'×'+itemState.remaining;
  const touchItem=el('touchItemButton'),touchUse=el('touchUseItem');
  const touchLabel=activeItem?selectedItem+' '+activeItem.name:'選道具';
  const touchStatus=itemState.label+(itemState.remaining===null?'':' · ×'+itemState.remaining);
  const touchName=el('touchItemName'),touchState=el('touchItemState');
  if(touchName.textContent!==touchLabel)touchName.textContent=touchLabel;
  if(touchState.textContent!==touchStatus)touchState.textContent=touchStatus;
  touchItem.disabled=!slots.some(id=>Object.hasOwn(ITEMS,id));
  const touchAria=activeItem?'切換道具，目前第 '+selectedItem+' 格 '+activeItem.name:'切換道具，目前未選用';
  if(touchItem.getAttribute('aria-label')!==touchAria)touchItem.setAttribute('aria-label',touchAria);
  touchUse.disabled=itemState.disabled;
  drawMap();
}
function drawMap(){
  const canvas=el('minimap'),ctx=canvas.getContext('2d');const w=canvas.width,h=canvas.height;
  const {scale,width,height,left,top}=fitMapField(w,h-16,WIDTH,DEPTH);
  ctx.fillStyle='#131c20';ctx.fillRect(0,0,w,h);
  ctx.save();ctx.translate(left,top);
  ctx.beginPath();ctx.rect(0,0,width,height);ctx.clip();
  ctx.fillStyle='#10293b';ctx.fillRect(0,0,width,height);
  ctx.fillStyle='#526078';
  for(const o of match.obstacles){
    if(o.type==='box')ctx.fillRect(o.x1*scale,o.z1*scale,(o.x2-o.x1)*scale,(o.z2-o.z1)*scale);
    else{ctx.beginPath();ctx.arc(o.x*scale,o.z*scale,o.r*scale,0,2*Math.PI);ctx.fill();}
  }
  if(match.mode==='FLAG_HOLD'&&!match.flag.respawn){
    drawRadarSymbol(ctx,'flag',match.flag.x*scale,match.flag.z*scale,'#ffdc42');
  }
  const own=match.tanks[0];
  for(const t of match.tanks){
    const symbol=radarContact(own,t,match.mode);
    if(!symbol)continue;
    const color='#'+identityFor(t).color.toString(16).padStart(6,'0');
    drawRadarSymbol(ctx,symbol,t.x*scale,t.z*scale,color);
  }
  // Small amber X marks a mine only when the shared visibility rule permits it.
  for(const b of match.projectiles){
    if(!WEAPONS[b.kind]?.mine||!projectileVisibleTo(b,spectating?null:own,match.mode))continue;
    if(b.owner!=='player'&&!(match.mode!=='FFA'&&b.team===own.team)&&!(own.radarTime>0||(own.kind==='A'&&own.abilityTime>0)))continue;
    const x=b.x*scale,y=b.z*scale;ctx.beginPath();ctx.moveTo(x-2.5,y-2.5);ctx.lineTo(x+2.5,y+2.5);ctx.moveTo(x+2.5,y-2.5);ctx.lineTo(x-2.5,y+2.5);ctx.strokeStyle='#ffbd63';ctx.lineWidth=1.5;ctx.stroke();
  }
  ctx.restore();
  drawRadarLegend(ctx,w,h-16);
}
let savedLowPower=false;try{savedLowPower=sessionStorage.getItem('xtankLowPower')==='1';}catch{}
let hudAccumulator=0,slowFrames=0,frameMs=0,qualityReduced=!qaNativeArt&&(softwareGPU||savedLowPower);
let graphicsQuality=loadGraphicsQuality(window.localStorage);
let highContrast=loadHighContrast(window.localStorage);
function applyGraphicsQuality(){
 if(contextLost)return;
 const quality=GRAPHICS_PRESETS[graphicsQuality];
 const shadows=quality.shadows&&!qualityReduced;
 arenaProfileReduced=qualityReduced&&!qaNativeArt;
 setArenaProfileDetail(levelGroup,arenaProfileReduced);
 renderer.shadowMap.enabled=shadows;
 sun.castShadow=shadows;
 if(sun.shadow.mapSize.width!==quality.shadowSize||sun.shadow.mapSize.height!==quality.shadowSize){
  sun.shadow.map?.dispose();sun.shadow.map=null;
  sun.shadow.mapSize.set(quality.shadowSize,quality.shadowSize);
 }
 renderer.shadowMap.needsUpdate=true;
 // No per-fragment exterior point lights to toggle.
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,qualityReduced ? (softwareGPU?.5:.75) : quality.pixelRatioCap));
 renderer.setSize(innerWidth,innerHeight);
}
function reduceGraphics(){applyGraphicsQuality();}
const graphicsChoice=el('graphicsQuality');
if(graphicsChoice){
 graphicsChoice.value=graphicsQuality;
 graphicsChoice.addEventListener('change',()=>{
  graphicsQuality=saveGraphicsQuality(window.localStorage,graphicsChoice.value);
  qualityReduced=softwareGPU&&!qaNativeArt;slowFrames=0;try{sessionStorage.removeItem('xtankLowPower');}catch{}
  applyGraphicsQuality();
  // A guest's local choice is retained; authenticated players also sync to their account.
  window.xtankAccount?.savePreferences?.({graphics_quality:graphicsQuality})
    ?.catch(error=>console.warn('無法同步雲端畫質：',error.message));
 });
}
const contrastChoice=el('highContrastToggle');
if(contrastChoice){
 contrastChoice.checked=highContrast;
 contrastChoice.addEventListener('change',()=>{
  highContrast=saveHighContrast(window.localStorage,contrastChoice.checked);
  document.body.classList.toggle('xtank-high-contrast',highContrast);
 });
}
document.body.classList.toggle('xtank-high-contrast',highContrast);
applyGraphicsQuality();
document.addEventListener('xtank-player-preferences',event=>{
 const settings=event.detail||{};
 if(settings.master_volume!=null)setVolume(settings.master_volume);
 if(settings.mouse_sensitivity!=null)setSensitivity(settings.mouse_sensitivity);
 if(settings.keybindings&&typeof settings.keybindings==='object'
     &&[21,24,Object.keys(DEFAULT_BINDINGS).length].includes(Object.keys(settings.keybindings).length)){
   const playerId=window.xtankAccount?.getSignedInPlayerId?.()??null;
   let pending=null;try{if(playerId)pending=JSON.parse(localStorage.getItem('xtankPendingBindings:'+playerId)||'null');}catch{}
   bindings=normalizeBindings(pending||settings.keybindings);
   keyboard.clear();mouseFireHeld=false;fireHeld=false;fireQueued=false;waitingForBinding=null;
   try{saveBindings(window.localStorage,bindings,playerId)}catch{}
   if(pending)persistBindings();
   renderBindings();
 }
 if(Object.hasOwn(GRAPHICS_PRESETS,settings.graphics_quality)){
   graphicsQuality=saveGraphicsQuality(window.localStorage,settings.graphics_quality);
   if(graphicsChoice)graphicsChoice.value=graphicsQuality;
   applyGraphicsQuality();
 }
});
// The menu, account and shop have their own UI/garage renderer. Never
// continuously render the entire battlefield behind those overlays. A game
// start explicitly renders its first frame, so the scene is not stale in battle.
// A software rasterizer can starve screenshot capture and controls if every
// requestAnimationFrame redraws eight highly detailed vehicles. Hardware GPUs
// retain normal high refresh; software GPUs limit *rendering only*, never
// the authoritative 20 Hz simulation or input processing.
// Frame lag is measured on the callback AFTER an actual render; skipped
// frames never erase the slow-GPU estimate, avoiding cadence oscillations.
let lastBattleRender=-Infinity,renderLagEstimate=16,renderedPreviousFrame=false,lastShadowRender=-Infinity,lastSlowSample=-Infinity;
function animate(now){
  requestAnimationFrame(animate);
  const elapsed=Math.max(0,(now-last)/1000||0);
  const dt=Math.min(.06,elapsed);last=now;frameMs=elapsed*1000;
  if(renderedPreviousFrame&&Number.isFinite(frameMs))
    renderLagEstimate=Math.min(1200,renderLagEstimate*.82+frameMs*.18);
  // Use sustained real battle frame times, not lobby loads or deliberately
  // skipped frames. Reduce expensive rendering before it falls to 12 FPS.
  if(!document.hidden&&match&&!paused&&renderedPreviousFrame){
    const sampleSeconds=Number.isFinite(lastSlowSample)?Math.min(.5,Math.max(0,(now-lastSlowSample)/1000)):0;
    lastSlowSample=now;
    if(renderLagEstimate>34)slowFrames+=sampleSeconds;
    else slowFrames=Math.max(0,slowFrames-sampleSeconds);
  }else if(!match||paused||document.hidden){slowFrames=0;lastSlowSample=-Infinity;}
  renderedPreviousFrame=false;
  if(!qaNativeArt&&!qualityReduced&&slowFrames>1.2){
    qualityReduced=true;try{sessionStorage.setItem('xtankLowPower','1');}catch{}if(!contextLost)reduceGraphics();
  }
  if(match&&(!paused||online)&&!document.hidden){
    // This is the same authoritative 20 Hz interval used by the game host.
    // Six allowed catch-up steps cover 300 ms, rather than 100 ms at 60 Hz.
    // This avoids half-speed matches on weak GPUs while still discarding
    // minutes of work after a suspended/background tab.
    const budget=frameBudget(elapsed,accum,{frequency:20,maxSteps:6});
    accum=budget.remainder;
    for(let i=0;i<budget.steps;i++){
      tick(1/20);
      if(paused&&!online){accum=0;break;}
    }
  }else accum=0;
  const driver=match?.tanks.find(t=>t.id==='player');
  if(driver?.alive&&!paused&&!resultShown&&!document.hidden&&!contextLost&&!spectating){battleAudio.drive(driver.kind,Math.hypot(driver.vx||0,driver.vz||0),TANKS[driver.kind]?.speed);}else battleAudio.stopDrive();
  if(match&&!document.hidden&&!contextLost){
    if(!el('hud').hidden){hudAccumulator+=dt;if(hudAccumulator>=.1){updateHUD();hudAccumulator=0;}}
    const cadence=renderCadenceMs({softwareGPU,qualityReduced,renderFrameLagMs:renderLagEstimate});
    if(!cadence||now-lastBattleRender>=cadence){
      viewUpdate(Math.min(.12,Math.max(dt,(now-lastBattleRender)/1000||0)));
      if(renderer.shadowMap.enabled&&now-lastShadowRender>=100){renderer.shadowMap.needsUpdate=true;lastShadowRender=now;}
      renderer.render(scene,camera);
      captureCombatFrame();
      lastBattleRender=now;
      renderedPreviousFrame=true;
    }
  }
}
window.xtankAudio=battleAudio;
const volumeSlider=el('masterVolume'),sensitivitySlider=el('aimSensitivity');
function syncPreference(patch){window.xtankAccount?.savePreferences?.(patch)?.catch(error=>console.warn('無法同步玩家設定：',error.message));}
function setVolume(value){
 const volume=normalizeVolume(value);battleAudio.setMasterVolume(volume);
 saveInputPreference('xtankWebVolume',volume);
 if(volumeSlider){volumeSlider.value=String(Math.round(volume*100));el('volumeValue').textContent=volumeSlider.value+'%';}
}
function setSensitivity(value){
 aimSensitivity=normalizeSensitivity(value);saveInputPreference('xtankMouseSensitivity',aimSensitivity);
 if(sensitivitySlider){sensitivitySlider.value=String(aimSensitivity);el('aimSensitivityValue').textContent=aimSensitivity.toFixed(1)+'×';}
}
setVolume(readInputPreference('xtankWebVolume',normalizeVolume,.7));setSensitivity(aimSensitivity);
volumeSlider?.addEventListener('input',()=>setVolume(Number(volumeSlider.value)/100));
volumeSlider?.addEventListener('change',()=>syncPreference({master_volume:Number(volumeSlider.value)/100}));
sensitivitySlider?.addEventListener('input',()=>setSensitivity(sensitivitySlider.value));
sensitivitySlider?.addEventListener('change',()=>syncPreference({mouse_sensitivity:aimSensitivity}));
const displayMode=el('gameDisplayMode');
if(displayMode)displayMode.value=readInputPreference('xtankDisplayMode',v=>v==='fullscreen'?'fullscreen':'windowed','windowed');
async function applyBattleDisplayMode(){try{if(displayMode?.value==='fullscreen'&&!document.fullscreenElement){if(!document.fullscreenEnabled)throw Error('瀏覽器不支援全螢幕');await document.documentElement.requestFullscreen();}else if(displayMode?.value==='windowed'&&document.fullscreenElement)await document.exitFullscreen();if(el('displayModeStatus'))el('displayModeStatus').textContent='';}catch(error){if(el('displayModeStatus'))el('displayModeStatus').textContent='無法切換：'+error.message;}}
displayMode?.addEventListener('change',()=>{saveInputPreference('xtankDisplayMode',displayMode.value);void applyBattleDisplayMode();});
const fullscreenButtons=[el('fullscreenGlobal'),el('fullscreenMenu'),el('fullscreenPause')].filter(Boolean);
for(const button of fullscreenButtons){
 button.disabled=!document.fullscreenEnabled;
 button.addEventListener('click',async()=>{
  try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}
  catch(error){button.title='無法切換全螢幕：'+error.message;if(el('displayModeStatus'))el('displayModeStatus').textContent=button.title;if(button.id==='fullscreenGlobal')window.alert(button.title);}
 });
}
function syncFullscreenButtons(){const full=Boolean(document.fullscreenElement);for(const button of fullscreenButtons){button.textContent=full?'退出全螢幕':'全螢幕';button.setAttribute('aria-pressed',String(full));button.setAttribute('aria-label',full?'退出全螢幕':'進入全螢幕');if(!document.fullscreenEnabled)button.title='此瀏覽器不支援全螢幕';}}
syncFullscreenButtons();
document.addEventListener('fullscreenchange',()=>{syncFullscreenButtons();if(displayMode){displayMode.value=document.fullscreenElement?'fullscreen':'windowed';saveInputPreference('xtankDisplayMode',displayMode.value);}});

document.addEventListener('pointerdown',()=>battleAudio.unlock(),{passive:true});
document.addEventListener('keydown',()=>battleAudio.unlock(),{passive:true});
el('startButton').addEventListener('click',()=>{void applyBattleDisplayMode();start();});
el('againButton').addEventListener('click',()=>{
 if(!online)return start();
 if(spectating)return goHome();
 // The authoritative room must accept the transition before UI leaves results.
 // Official rewards may still be settling; keeping the result visible prevents
 // a false appearance that the next round is ready.
 if(online.send({type:'BACK_TO_LOBBY'}))onlineStatus('正在返回房間，等待伺服器確認結算…');
});
el('returnButton').addEventListener('click',goHome);

function onlineStatus(message){el('networkStatus').textContent=message;if(match&&online&&message.includes('斷線'))el('statusText').textContent=message;}
let publicRooms=[],roomListAddress='';
function renderPublicRooms(){
 const query=el('publicRoomSearch').value.trim().toLowerCase();
 const matches=publicRooms.filter(room=>[room.name||'公開房間',room.roomId].some(value=>
  String(value??'').toLowerCase().includes(query)));
 el('publicRoomSearchStatus').textContent=!publicRooms.length?'沒有開放中的公開房間':
  !matches.length?'找不到符合搜尋的公開房間':(query?'找到 '+matches.length+' 間公開房間':'');
 el('publicRoomResults').replaceChildren(...matches.map(room=>{
  const button=document.createElement('button');button.type='button';button.className='secondary';
  button.textContent=(room.name||'公開房間')+' · '+(room.ruleClass==='standard'?'標準競技':'經典成長')+' · '+(room.region||'區域未設定')+' · '+room.roomId+' · '+room.mode+' · '+(MAPS[room.mapId]?.name||room.mapId)+' · '+room.players+'/'+room.capacity+' 人 · '+(room.mode==='FLAG_HOLD'?room.flagTarget+' 旗勝利':room.killTarget+' 擊殺勝利');
  button.addEventListener('click',()=>{
   el('roomCode').value=room.roomId;
   el('roomPassword').value='';
   el('publicRoomList').hidden=true;
   establishNetwork('JOIN');
  });
  return button;
 }));
}
el('publicRoomSearch').addEventListener('input',renderPublicRooms);
function onlineMessage(msg){
 if(msg.type==='NETWORK_LATENCY'){
  const meter=el('networkLatency');
  if(meter)meter.textContent='連線延遲：約 '+msg.ms+' 毫秒（往返）';
  const hudMeter=el('hudLatency');
  if(hudMeter)hudMeter.textContent='連線往返：約 '+msg.ms+' 毫秒';
  return;
 }
 if(msg.type==='REMATCH_WAITING'){
  const remaining=Math.max(0,Number(msg.playersRemaining)||0);
  onlineStatus('等待其他 '+remaining+' 位仍在線上的玩家確認返回房間。');
  if(resultShown){
   const summary=el('resultStats');
   summary.textContent=summary.textContent.replace(/\s*\/\s*等待其他玩家：\d+ 人/g,'')+
     '  /  等待其他玩家：'+remaining+' 人';
  }
  return;
 }
 if(msg.type==='ROUND_REFUND_PENDING'){
  onlineStatus('對戰異常，正在處理道具退還；伺服器將於 '+(msg.retrySeconds||5)+' 秒後重新嘗試。請勿開始新一場。');
  return;
 }
 if(msg.type==='ROUND_REFUNDED'){
  onlineStatus('已確認道具退還，可以重新準備下一場對戰。');
  return;
 }
 if(msg.type==='ROUND_ABORTED'){
  paused=true;resultShown=false;match=null;networkSlot=null;
  officialRound=false;roundSettlementSaved=false;
  keyboard.clear();mouseFireHeld=false;fireHeld=false;fireQueued=false;itemQueue=0;abilityQueue=false;
  el('hud').hidden=true;el('battleChat').hidden=true;
  el('resultMenu').hidden=true;el('startMenu').hidden=false;
  el('networkLobby').hidden=false;el('pauseBadge').hidden=true;
  onlineStatus('對戰因伺服器異常中止，正在確認道具退還；完成後才可重新準備。');
  return;
 }

  if(msg.type==='ROOM_MODERATION'){
   if(msg.action==='suspend'){
    goHome();
    onlineStatus('帳號已被管理員停權，請透過客服申訴');
    return;
   }
   onlineStatus(msg.action==='kick'?'你已被房主移出房間':'已被房主禁言至 '+new Date(msg.until).toLocaleTimeString('zh-TW'));
   if(msg.action==='kick')goHome();
   return;
  }
  if(msg.type==='COUNTDOWN'){
    onlineStatus('正式對戰倒數 '+msg.seconds+' 秒，所有玩家保持準備');
    return;
  }
  if(msg.type==='COUNTDOWN_CANCELLED'){
    onlineStatus('有人取消準備或離線，已取消開局倒數');
    return;
  }
 if(msg.type==='ROOM_CHAT'){
    const log=el('roomChatMessages'),entry=document.createElement('p');
    entry.textContent=(msg.name||'玩家')+': '+String(msg.text||'').slice(0,140);
    log.append(entry);
    while(log.childElementCount>30)log.firstElementChild.remove();
    log.scrollTop=log.scrollHeight;
    const battle=el('battleChatLog'),battleEntry=document.createElement('p');
    battleEntry.textContent=entry.textContent;
    battle.append(battleEntry);
    while(battle.childElementCount>50)battle.firstElementChild.remove();
    battle.scrollTop=battle.scrollHeight;
    return;
  }
  if(msg.type==='MATCH_SAVED'){
    roundSettlementSaved=true;
    onlineStatus('官方戰績及獎勵已寫入永久資料庫 · '+msg.matchId);
    if(resultShown&&!spectating){
      el('resultRewards').textContent='官方賽果已入帳，正在讀取本人實際獎勵明細…';
      const lookup=window.xtankAccount?.getMatchReceipt;
      if(typeof lookup==='function')lookup(msg.matchId)
        .then(receipt=>{
          if(!resultShown||spectating||!match)return;
          el('resultRewards').textContent='官方已入帳：經驗 +'+receipt.xp+
            ' ／ '+(receipt.currency_code||'COIN')+' +'+receipt.currency_amount+
            ' （資料庫確認）';
        })
        .catch(error=>{
          if(resultShown)el('resultRewards').textContent=
            '官方賽果已入帳，但獎勵明細讀取失敗：'+error.message;
        });
      else el('resultRewards').textContent='已儲存正式戰績；請在玩家中心查看交易紀錄';
    }
    updateRematchAvailability();
    window.xtankAccount?.refresh?.().catch(e=>console.warn('Profile refresh after match:',e.message));
    return;
  }
  if(msg.type==='ROOMS'){
    if(roomListAddress!==el('serverAddress').value.trim())return;
    publicRooms=Array.isArray(msg.rooms)?msg.rooms:[];
    renderPublicRooms();
    el('publicRoomList').hidden=false;
    onlineStatus('已取得 '+publicRooms.length+' 間公開房間');return;
  }
 if(msg.type==='ERROR'){
  if(msg.code==='GLOBAL_CHAT_MUTED'||msg.code==='ROOM_CHAT_MUTED'){
   const time=msg.until?new Date(msg.until).toLocaleString('zh-TW'):'目前';
   onlineStatus((msg.code==='GLOBAL_CHAT_MUTED'?'全域':'房間')+'禁言中，至 '+time);
   return;
  }
  onlineStatus(msg.code==='SERVER_MAINTENANCE'?'官方服務維護中：'+(msg.message||'暫時不接受新對局'):'伺服器拒絕：'+msg.code);
  if(resultShown&&msg.code==='MATCH_SETTLEMENT_PENDING')updateRematchAvailability();
  return;
 }
 if(msg.type==='JOINED'){
  networkRoomId=msg.roomId;networkReady=false;spectating=msg.spectator===true;
  el('roomChatMessages').replaceChildren();
  onlineStatus((spectating?'正在觀戰 ':'已加入房間 ')+msg.roomId);
  el('roomCode').value=msg.roomId;el('networkLobby').hidden=false;return;
 }
 if(msg.type==='LOBBY'){
  el('networkLobby').hidden=false;
  el('roomDetails').textContent=(msg.name||'房間')+' ('+msg.roomId+') · '+(msg.ruleClass==='standard'?'標準競技房':'經典成長房')+' · '+(msg.region||'區域未設定')+' · '+msg.mode+' · '+(MAPS[msg.mapId]?.name||'地圖')+' · '+msg.phase+' · '+msg.people.length+'/'+(msg.capacity??8)+' 人 · '+(msg.mode==='FLAG_HOLD'?(msg.flagTarget??5)+' 旗勝利':(msg.killTarget??30)+' 擊殺勝利');
  const settings=el('xtankRoomSettings');
  settings.hidden=!msg.people.some(person=>person.id===online?.playerId&&person.host)||msg.phase!=='lobby';
  if(!settings.hidden){
   if(document.activeElement?.closest('#xtankRoomSettings')!==settings){
    settings.elements.name.value=msg.name||'';
    settings.elements.mode.value=msg.mode;
    settings.elements.ruleClass.value=msg.ruleClass||'growth';
    settings.elements.mapId.value=msg.mapId;settings.elements.capacity.value=msg.capacity??8;settings.elements.minutes.value=msg.minutes??10;settings.elements.flagTarget.value=msg.flagTarget??5;settings.elements.killTarget.value=msg.killTarget??30;settings.elements.teamCount.value=msg.teamCount??2;
    const colorFields=el('networkTeamColors');if(colorFields){colorFields.replaceChildren(...normalizeTeamColors(msg.teamColors).map((c,i)=>{const label=document.createElement('label');label.textContent='第 '+(i+1)+' 隊 ';const input=document.createElement('input');input.type='color';input.value='#'+c.toString(16).padStart(6,'0');input.dataset.color=String(i);label.append(input);return label;}));}
   }
  }
  el('roomPeople').replaceChildren(...msg.people.map(p=>{const b=document.createElement(p.accountUserId?'button':'span');if(p.accountUserId){b.type='button';b.onclick=()=>window.xtankAccount?.showBattleStats?.(p.accountUserId);}b.textContent=(p.host?'房主 ':'')+p.name+(msg.mode==='FFA'?'':' [第'+(p.team+1)+'隊]')+(p.ready?' ✓已準備':' · 未準備')+(p.connected?' ●':' ○');b.style.borderLeft='4px solid #'+normalizeTeamColors(msg.teamColors)[p.team%8].toString(16).padStart(6,'0');b.style.marginRight='8px';return b;}));
  const me=msg.people.find(player=>player.id===online?.playerId);
   const teamPicker=el('teamChoose');if(teamPicker){const count=msg.mode==='FLAG_HOLD'?2:Math.max(2,Number(msg.teamCount)||2);const current=me?.team??0;teamPicker.replaceChildren(...Array.from({length:count},(_,i)=>{const o=document.createElement('option');o.value=String(i);o.textContent=msg.mode==='FLAG_HOLD'?(i===0?'紅隊':'藍隊'):'第'+(i+1)+'隊';return o}));teamPicker.hidden=msg.mode==='FFA'||msg.phase!=='lobby';teamPicker.value=String(current);}
  const moderator=el('roomModeration');
  moderator.hidden=!me?.host||spectating||msg.phase!=='lobby';
  const battleModeration=el('battleChatModeration');
  battleModeration.hidden=!me?.host||spectating;
  if(!battleModeration.hidden){
   const target=el('battleChatTarget'),selected=target.value;
   target.replaceChildren();
   for(const person of msg.people.filter(person=>person.id!==me.id&&person.connected)){
    const option=document.createElement('option');option.value=person.id;option.textContent=person.name;target.append(option);
   }
   if([...target.options].some(option=>option.value===selected))target.value=selected;
  }
  if(!moderator.hidden){
   const target=el('roomModerationTarget');
   const current=target.value;
   target.replaceChildren();
   for(const person of msg.people.filter(person=>person.id!==me.id)){
     const option=document.createElement('option');
     option.value=person.id;option.textContent=person.name;target.append(option);
   }
   if([...target.options].some(option=>option.value===current))target.value=current;
   el('roomSlowMode').value=String(msg.slowModeMs||0);
  }
  el('teamChoose').hidden=msg.mode==='FFA'||msg.phase!=='lobby';
  if(me&&msg.mode!=='FFA')el('teamChoose').value=String(me.team);
   networkReady=!!msg.people.find(p=>p.id===online?.playerId)?.ready;
   el('readyNetworkButton').hidden=msg.phase!=='lobby'&&msg.phase!=='countdown';
   el('readyNetworkButton').textContent=networkReady?'取消準備':'準備';
  el('startNetworkButton').hidden=msg.hostId!==online?.playerId||msg.phase!=='lobby';
  if(msg.phase==='lobby')el('battleChat').hidden=true;
  if(msg.phase==='lobby'&&match&&resultShown){
    match=null;paused=true;resultShown=false;officialRound=false;roundSettlementSaved=false;
    el('resultMenu').hidden=true;el('startMenu').hidden=false;el('hud').hidden=true;
  }
  return;
 }
 if(msg.type==='START'){
  void applyBattleDisplayMode();
  officialRound=msg.official===true;roundSettlementSaved=false;
  spectating=msg.spectator===true;
  qaEvents.length=0;
  networkSlot=msg.slotId;networkSeq=0;networkAccumulator=0;
   officialWeaponAllowlist=msg.official&&Array.isArray(msg.allowedWeapons)?new Set(msg.allowedWeapons):null;
    weaponKeys=battleWeaponKeys(officialWeaponAllowlist,readPracticeGear(window.localStorage).weapon);
  clearModels();
  activeTeamColors=normalizeTeamColors(msg.teamColors);
  match=new Game({mode:msg.mode||el('modeSelect').value,selectedTank:el('tankSelect').value,mapId:msg.mapId||'desk',teamCount:msg.teamCount??2,killTarget:msg.killTarget??30});
  cameraMode=3;needsSpawnAim=true;fpsYaw=0;
   refreshFirstPersonModel(el('tankSelect').value);showCameraMode();
  buildLevel(match.mapId,match.obstacles);
  // Rendering uses snapshots; never run a second combat simulation in this client.
  match.tanks=[];match.projectiles=[];
  match.mode=msg.mode||match.mode;
  paused=false;resultShown=false;accum=0;
  keyboard.clear();mouseFireHeld=false;fireHeld=false;fireQueued=false;itemQueue=0;abilityQueue=false;
  selectedWeapon=officialWeaponAllowlist?Math.max(0,weaponKeys.findIndex(k=>officialWeaponAllowlist.has(k))):0;selectedItem=1;
  el('hudCollisionUpgrade').hidden=true;
  el('startMenu').hidden=true;el('resultMenu').hidden=true;el('hud').hidden=false;
  el('battleChat').hidden=spectating;
  el('pauseBadge').hidden=true;
  onlineStatus(spectating?'觀戰模式（唯讀）：'+msg.roomId:'已進入真正的連線房間 '+msg.roomId);
  return;
 }
 if(msg.type==='SNAPSHOT'&&online&&networkSlot&&match){
  qaNetworkFrames.push(msg);if(qaNetworkFrames.length>10)qaNetworkFrames.shift();
  if(msg.mapId&&msg.mapId!==match.mapId&&MAPS[msg.mapId]){
    match.mapId=msg.mapId;match.obstacles=MAPS[msg.mapId].obstacles;
    buildLevel(match.mapId,match.obstacles);
  }
  const alias=id=>id===networkSlot?'player':id==='player'?'remote-host':id;
  match.mode=msg.mode;match.time=msg.time;match.tick=msg.tick;
  match.scores=msg.score;match.target=msg.target;match.ended=msg.ended;
  match.flag={...msg.flag,holder:msg.flag.holder?alias(msg.flag.holder):null};
  const tanks=msg.tanks.map(t=>({...t,id:alias(t.id)}));
  const me=tanks.find(t=>t.id==='player');
   if(me&&needsSpawnAim){fpsYaw=headingToward(me.x,me.z,WIDTH/2,DEPTH*.36);needsSpawnAim=false;}
   if(me&&firstPersonKind!==me.kind)refreshFirstPersonModel(me.kind);
  tanks.sort((a,b)=>Number(b.id==='player')-Number(a.id==='player'));
  match.tanks=tanks;
  match.projectiles=msg.projectiles.map(b=>({...b,owner:alias(b.owner)}));
  match.smokes=msg.smokes||[];match.repairFields=msg.repairFields||[];
  handleEvents((msg.events||[]).map(e=>({...e,id:e.id?alias(e.id):e.id,
    owner:e.owner?alias(e.owner):e.owner})));
  if(match.ended)showResult();
 }
}
// A public WSS address can be configured at site build time. Never expose
// Supabase service credentials or other secrets via VITE_ variables.
const officialWss=String(import.meta.env.VITE_XTANK_PUBLIC_WSS_URL||'').trim();
if(/^wss:\/\/[^\s/]+(?:\/[^\s]*)?$/.test(officialWss)){
  el('serverAddress').value=officialWss;
  el('networkStatus').textContent='官方多人伺服器已設定，可登入並連線。';
}else{
  el('networkStatus').textContent='本機 AI 模式可直接開始，不必設定伺服器。';
}
if(!window.xtankHost)el('hostServerButton').hidden=true;
async function establishNetwork(action){
  const vehicle=window.xtankAccount?.getActiveVehicle?.();const localQA=window.xtankAccount?.isQaGuest?.();if(!vehicle&&!localQA)return window.xtankAccount?.show?.();
  const address=el('serverAddress').value.trim();
  // Multiplayer creation must never silently fall back to an offline AI match.
  // Offline practice is the separate explicit startButton action.
  if(!address&&action==='CREATE'){openLocalRoom();return;}
  if(!address){onlineStatus('未連接多人主機。可先建立本機 AI 房間，或直接開始 AI 對戰。');return;}
  if(location.protocol==='https:'&&!address.startsWith('wss://')){onlineStatus('HTTPS 網站只能連接安全的 wss:// 遊戲主機。');return;}
  const trusted=officialWss&&new URL(address).href===new URL(officialWss).href;const accessToken=trusted&&window.xtankAccount?.getAccessToken?await window.xtankAccount.getAccessToken().catch(()=>null):null;
 spectating=false;online?.close();match=null;paused=true;networkSlot=null;
 online=new OnlineConnection(onlineMessage,onlineStatus,()=>trusted?window.xtankAccount?.getAccessToken?.():null);
 try{
  online.open(address,{
    type:action,name:el('playerName').value.trim()||'Player',roomName:el('roomName').value.trim(),ruleClass:el('ruleClass').value,accessToken,
    tank:vehicle?.tank_id||el('tankSelect').value,vehicleId:vehicle?.vehicle_id||null,mode:el('modeSelect').value,mapId:el('mapSelect').value,
    capacity:Number(el('roomCapacity').value),minutes:Number(el('roomMinutes').value),flagTarget:Number(el('roomFlagTarget').value),killTarget:Number(el('roomKillTarget').value),teamCount:Number(el('roomTeamCount').value),itemSlots:readPracticeGear(window.localStorage).slots.filter(Boolean),roomId:el('roomCode').value.trim().toUpperCase(),password:action==='CREATE'?el('createRoomPassword').value:['JOIN','SPECTATE'].includes(action)?el('roomPassword').value:''
  });
 }catch(e){onlineStatus('設定錯誤：'+e.message);online=null;}
}
el('xtankRoomSettings').addEventListener('submit',event=>{
 event.preventDefault();
 const form=event.currentTarget;
 online?.send({type:'ROOM_SETTINGS',name:form.elements.name.value.trim(),
  mode:form.elements.mode.value,mapId:form.elements.mapId.value,ruleClass:form.elements.ruleClass.value,capacity:Number(form.elements.capacity.value),minutes:Number(form.elements.minutes.value),flagTarget:Number(form.elements.flagTarget.value),killTarget:Number(form.elements.killTarget.value),teamCount:Number(form.elements.teamCount.value),teamColors:[...el('networkTeamColors').querySelectorAll('input')].map(c=>c.value)});
});
el('startLocalRoomButton')?.addEventListener('click',()=>{
 el('localRoomPanel').hidden=true;
 start();
});
el('cancelLocalRoomButton')?.addEventListener('click',()=>{if(el('localRoomPanel'))el('localRoomPanel').hidden=true;});
for(const id of ['roomCapacity','roomTeamCount','mapSelect','modeSelect','roomMinutes','roomKillTarget','roomFlagTarget']){
 el(id).addEventListener('change',()=>{if(el('localRoomPanel')&&!el('localRoomPanel').hidden)openLocalRoom();});
}
const updateRoomEntry=()=>{
 const address=el('serverAddress').value.trim();
 const connected=Boolean(address);
 if(address!==roomListAddress){
  roomListAddress='';publicRooms=[];el('publicRoomSearch').value='';
  renderPublicRooms();el('publicRoomList').hidden=true;
 }
 el('makeRoomButton').textContent=connected?'建立多人房間':'建立本機 AI 房間';
 for(const id of ['joinRoomButton','quickMatchButton','listRoomsButton','spectateRoomButton','roomCodeField','roomPasswordField','createRoomPasswordField'])
  el(id).hidden=!connected;
 if(!connected){
   el('networkStatus').textContent='本機 AI 模式：設定人數與勝利條件後即可開房。真人 1 位，剩餘由電腦補足。';
   el('publicRoomList').hidden=true;
 }
};
el('serverAddress').addEventListener('input',updateRoomEntry);
updateRoomEntry();
el('makeRoomButton').addEventListener('click',()=>establishNetwork('CREATE'));
el('spectateRoomButton').addEventListener('click',()=>{
 if(!el('roomCode').value.trim())return onlineStatus('請先輸入公開房間代碼');
 establishNetwork('SPECTATE');
});
el('joinRoomButton').addEventListener('click',()=>establishNetwork('JOIN'));
 el('listRoomsButton').addEventListener('click',()=>{
  roomListAddress=el('serverAddress').value.trim();
  establishNetwork('LIST_ROOMS');
 });
 el('quickMatchButton').addEventListener('click',()=>establishNetwork('QUICK_MATCH'));
 el('readyNetworkButton').addEventListener('click',()=>online?.send({type:'READY',ready:!networkReady}));
el('roomMuteButton').addEventListener('click',()=>online?.send({type:'MODERATE',action:'mute',seconds:300,targetId:el('roomModerationTarget').value}));
el('roomUnmuteButton').addEventListener('click',()=>online?.send({type:'MODERATE',action:'mute',seconds:0,targetId:el('roomModerationTarget').value}));
el('roomKickButton').addEventListener('click',()=>{
 if(confirm('確定將此玩家移出房間？'))online?.send({type:'MODERATE',action:'kick',targetId:el('roomModerationTarget').value});
});
el('roomSlowMode').addEventListener('change',()=>online?.send({type:'MODERATE',action:'slowmode',milliseconds:Number(el('roomSlowMode').value)}));
 el('teamChoose').addEventListener('change',()=>online?.send({type:'TEAM',team:Number(el('teamChoose').value)}));
el('battleChatForm').addEventListener('submit',event=>{
 event.preventDefault();
 const input=el('battleChatInput'),text=input.value.trim();
 if(text&&online?.send({type:'CHAT',text}))input.value='';
 input.blur();
 clearBattleInput();
});
el('battleChatInput').addEventListener('focus',clearBattleInput);
el('battleChatMute').addEventListener('click',()=>online?.send({type:'MODERATE',action:'mute',seconds:300,targetId:el('battleChatTarget').value}));
el('battleChatUnmute').addEventListener('click',()=>online?.send({type:'MODERATE',action:'mute',seconds:0,targetId:el('battleChatTarget').value}));
el('battleChatKick').addEventListener('click',()=>{
 if(confirm('確定移出這名玩家？'))online?.send({type:'MODERATE',action:'kick',targetId:el('battleChatTarget').value});
});
 el('roomChatForm').addEventListener('submit',event=>{
   event.preventDefault();
   const input=el('roomChatInput'),text=input.value.trim();
   if(text&&online?.send({type:'CHAT',text}))input.value='';
 });
el('startNetworkButton').addEventListener('click',()=>{void applyBattleDisplayMode();online?.send({type:'START'});});
el('leaveNetworkButton').addEventListener('click',()=>{
 el('battleChat').hidden=true;spectating=false;online?.close();online=null;networkSlot=null;el('networkLobby').hidden=true;
 onlineStatus('已離開多人房間');
});
el('hostServerButton').addEventListener('click',async()=>{
 if(!window.xtankHost){onlineStatus('瀏覽器不能開伺服器。請使用 Windows EXE，或在主機執行 npm run server。');return;}
 try{
  onlineStatus('正在啟動 LAN 伺服器…');
  const details=await window.xtankHost.start();
  el('serverAddress').value='ws://127.0.0.1:'+details.port;
  onlineStatus('LAN 伺服器已啟動！\n將下列網址告訴同一網路的朋友：\n'+details.urls.join('\n'));
 }catch(e){onlineStatus('無法啟動：'+e.message);}
});
el('hudAbilityButton')?.addEventListener('click',()=>{if(match&&!paused&&!resultShown&&!spectating)abilityQueue=true;});
window.addEventListener('keydown',e=>{
  if(e.target instanceof HTMLElement&&e.target.closest('input,textarea,select,[contenteditable="true"]'))return;
  const pauseKey=e.code===bindings.pause||e.code===bindings.menu||e.code==='Escape';
  // Paused buttons retain native keyboard activation and focus movement even
  // if one of these keys is mapped to an action during combat.
  if(paused&&e.target instanceof HTMLElement&&e.target.closest('#pauseBadge')&&
    ['Space','Enter','NumpadEnter','Tab'].includes(e.code))return;
  if(match&&!resultShown&&(pauseKey||(!paused&&(Object.values(bindings).includes(e.code)||fireKey(e.code)))))e.preventDefault();
  if(e.repeat&&(pauseKey||e.code===bindings.useItem||e.code===bindings.ability||
    Object.keys(bindings).some(action=>(action.startsWith('item')||action==='camera')&&bindings[action]===e.code)))return;
  if(pauseKey&&match&&!resultShown){setBattlePaused(!paused);return;}
  if(!match||paused||resultShown)return;
  keyboard.add(e.code);
  if(e.code===bindings.camera)cycleCamera();
  if(e.code===bindings.zoomIn)adjustCameraZoom(-1);
  if(e.code===bindings.zoomOut)adjustCameraZoom(1);
  for(let index=1;index<=7;index++)if(e.code===bindings['weapon'+index]){
    const candidate=index-1;
    if(!officialWeaponAllowlist||officialWeaponAllowlist.has(weaponKeys[candidate])){
      selectedWeapon=candidate;
      if(match.tanks[0])match.tanks[0].weapon=weaponKeys[selectedWeapon];
    }else el('statusText').textContent='此武器尚未裝備，請到機庫配裝';
  }
  for(let index=1;index<=7;index++)if(e.code===bindings['item'+index])selectedItem=index;
  if(e.code===bindings.useItem&&!e.repeat)useSelectedItem();
  if(e.code===bindings.ability)abilityQueue=true;
  if(fireKey(e.code)){fireHeld=true;fireQueued=true;}
});
window.addEventListener('keyup',e=>{keyboard.delete(e.code);if(fireKey(e.code))fireHeld=mouseFireHeld||[...keyboard].some(fireKey);});

/* Touch buttons update the same keyboard and fire state as desktop inputs. */
for(const button of document.querySelectorAll('[data-touch]')){
 const action=button.dataset.touch;
 const release=()=>{
  button.classList.remove('pressed');
  if(['forward','backward','left','right'].includes(action))keyboard.delete(bindings[action]);
  if(action==='fire')fireHeld=false;
 };
 button.addEventListener('pointerdown',event=>{
  if(!match||resultShown||(paused&&action!=='pause'))return;
  event.preventDefault();button.setPointerCapture?.(event.pointerId);
  button.classList.add('pressed');
  if(['forward','backward','left','right'].includes(action))keyboard.add(bindings[action]);
  if(action==='fire'&&!paused){fireHeld=true;fireQueued=true;}
  if(action==='ability')abilityQueue=true;
  if(action==='camera')cycleCamera();
  if(action==='nextItem'){
   const slots=match.tanks[0]?.itemSlots??DEFAULT_ITEM_SLOTS;
   for(let i=1;i<=7;i++){
    const index=(selectedItem-1+i)%7;
    if(Object.hasOwn(ITEMS,slots[index])){selectedItem=index+1;break;}
   }
  }
   if(action==='useItem')useSelectedItem();
  if(action==='weapon'){
   for(let i=1;i<=weaponKeys.length;i++){
    const n=(selectedWeapon+i)%weaponKeys.length;
    if(!officialWeaponAllowlist||officialWeaponAllowlist.has(weaponKeys[n])){
     selectedWeapon=n;if(match.tanks[0])match.tanks[0].weapon=weaponKeys[n];break;
    }
   }
  }
  if(action==='pause')setBattlePaused(!paused);
 });
 button.addEventListener('pointerup',release);
 button.addEventListener('pointercancel',release);
 button.addEventListener('lostpointercapture',release);
}
renderer.domElement.addEventListener('pointerdown',event=>{
 if(event.pointerType==='touch'){
  mouseX=event.clientX;mouseY=event.clientY;
  if(CAMERA_MODES.includes(cameraMode)&&match&&!paused&&touchLook.begin(event.pointerId,event.clientX)){
   lastTouchLookAt=performance.now();
   event.preventDefault();
  }
 }
});
renderer.domElement.addEventListener('pointermove',event=>{
 if(event.pointerType!=='touch'||!event.buttons)return;
 mouseX=event.clientX;mouseY=event.clientY;
 if(CAMERA_MODES.includes(cameraMode)&&match&&!paused){
  const delta=touchLook.move(event.pointerId,event.clientX);
  if(delta){fpsYaw=normalizeAimYaw(fpsYaw-aimDelta(delta,.006,aimSensitivity));lastTouchLookAt=performance.now();}
 }
});
renderer.domElement.addEventListener('pointerup',event=>{if(event.pointerType==='touch')touchLook.end(event.pointerId);});
renderer.domElement.addEventListener('pointercancel',event=>{if(event.pointerType==='touch')touchLook.end(event.pointerId);});
renderer.domElement.addEventListener('mousemove',event=>{
 if(CAMERA_MODES.includes(cameraMode)&&match&&!paused&&performance.now()-lastTouchLookAt>300)
   fpsYaw=normalizeAimYaw(fpsYaw-aimDelta(event.movementX,.0026,aimSensitivity));
 mouseX=event.clientX;mouseY=event.clientY;
});
renderer.domElement.addEventListener('click',event=>{
 // Touchscreen gestures must never trigger desktop mouse pointer lock.
 if(event.pointerType==='touch'||event.sourceCapabilities?.firesTouchEvents)return;
 if(match&&!paused&&CAMERA_MODES.includes(cameraMode)&&document.pointerLockElement!==renderer.domElement){
  try{renderer.domElement.requestPointerLock?.()?.catch?.(()=>{});}catch{}
 }
});
renderer.domElement.addEventListener('mousedown',e=>{if(e.button===0&&match&&!paused){mouseFireHeld=true;fireHeld=true;fireQueued=true;}if(e.button===2&&match&&!paused){e.preventDefault();useSelectedItem();}});
window.addEventListener('mouseup',e=>{if(e.button===0){mouseFireHeld=false;fireHeld=[...keyboard].some(fireKey);}});
renderer.domElement.addEventListener('contextmenu',e=>e.preventDefault());
function onWindowUnfocused(){
 clearBattleInput();battleAudio.stopDrive();
 // Official games continue on the authority server; only solo play pauses.
 if(match&&!online&&!paused&&!resultShown){
  paused=true;el('pauseBadge').hidden=false;
  el('pauseTitle').textContent='視窗已失焦 · 單機練習暫停中';
 }
 accum=0;networkAccumulator=0;last=performance.now();
}
window.addEventListener('blur',onWindowUnfocused);
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)onWindowUnfocused();
 accum=0;networkAccumulator=0;last=performance.now();
});
renderer.domElement.addEventListener('webglcontextlost',event=>{
 event.preventDefault();contextLost=true;clearBattleInput();battleAudio.stopDrive();
 if(match&&!resultShown)setBattlePaused(true);
 const warning=el('startupWarning');warning.hidden=false;warning.textContent='3D 顯示暫時中斷，正在嘗試恢復。線上對局仍會在伺服器繼續；若無法恢復請重新整理。';
});
renderer.domElement.addEventListener('webglcontextrestored',()=>{
 contextLost=false;applyGraphicsQuality();accum=0;networkAccumulator=0;last=performance.now();lastBattleRender=-Infinity;
 el('startupWarning').hidden=true;
 if(match&&!resultShown){setBattlePaused(true);el('pauseTitle').textContent=online?'3D 顯示已恢復 · 線上對局持續進行':'3D 顯示已恢復 · 請繼續對戰';}
});
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();if(!contextLost)renderer.setSize(innerWidth,innerHeight);});
requestAnimationFrame(animate);

// Read-only diagnostics: real inputs still pass through normal DOM handlers.
const qaEvents=[];
const qaNetworkFrames=[];
// This read-only evidence endpoint is not active on deployed public sites.
const qaEffectCapture=['localhost','127.0.0.1','[::1]'].includes(location.hostname)&&new URLSearchParams(location.search).get('qa_effects')==='1';
const qaEffectFrames=new Map();
const qaProjectileCapture=qaEffectCapture&&new URLSearchParams(location.search).get('qa_projectiles')==='1';
function captureProjectileFrame(){
 if(!qaProjectileCapture||!match)return;
 for(const projectile of match.projectiles){
  if(projectile.owner!=='player')continue;
  const pilot=match.tanks.find(t=>t.id==='player');
  if(WEAPONS[projectile.kind]?.mine&&pilot&&Math.hypot(pilot.x-projectile.x,pilot.z-projectile.z)<1.5)continue;
  const key='projectile-'+projectile.kind,model=bulletModels.get(projectile.id);
  if(qaEffectFrames.has(key)||!model?.visible)continue;
  let visible=false;
  model.traverse(mesh=>{if(!visible&&mesh.isMesh&&visibleCombatEffect({mesh,life:1},camera))visible=true;});
  if(!visible)continue;
  const image=renderer.domElement.toDataURL('image/png');
  if(image.startsWith('data:image/png;base64,'))qaEffectFrames.set(key,{key,projectile:{id:projectile.id,kind:projectile.kind,owner:projectile.owner,x:projectile.x,y:projectile.y,z:projectile.z},renderTick:match.tick,frame:renderer.info.render.frame,camera:cameraMode,image});
  return;
 }
}
function captureCombatFrame(){
 if(!qaEffectCapture||!match)return;
 captureProjectileFrame();
 const candidates=sparks.filter(s=>s.evidence&&!qaEffectFrames.has(s.evidence.key)&&visibleCombatEffect(s,camera));
 if(!candidates.length)return;
 // Prefer a genuinely readable active effect instead of the first tiny particle.
 const score=s=>{const r=effectScreenRadius(s.mesh,camera);return Number.isFinite(r)?Math.min(r,.35)*Math.sqrt(s.mesh.material.opacity):0;};
 const effect=candidates.reduce((best,s)=>score(s)>score(best)?s:best);
 const {key,event}=effect.evidence;
 // Captured synchronously from the real WebGL frame, before the drawing buffer
 // is discarded; no fake images, test-generated geometry or simulation writes.
 const image=renderer.domElement.toDataURL('image/png');
 if(image.startsWith('data:image/png;base64,'))qaEffectFrames.set(key,{key,event,renderTick:match.tick,frame:renderer.info.render.frame,camera:cameraMode,effectRadiusNdc:Number.isFinite(effectScreenRadius(effect.mesh,camera))?effectScreenRadius(effect.mesh,camera):null,effectOpacity:effect.mesh.material.opacity,image});
}
if(qaEffectCapture)Object.defineProperty(window,'xtankCombatFrames',{value:()=>[...qaEffectFrames.values()].map(v=>({...v})),writable:false});
const qaHandle=handleEvents;
handleEvents=function(events){
 qaEvents.push(...events.map(e=>({...e,tick:match?.tick})));
 if(qaEvents.length>4000)qaEvents.splice(0,qaEvents.length-4000);
 return qaHandle(events);
};
// A minimal local QA sampler avoids serializing all projectiles, events,
 // tanks and camera projections on every animation callback during benchmarks.
if(['localhost','127.0.0.1','[::1]'].includes(location.hostname))Object.defineProperty(window,'xtankFrameSample',{value:()=>({frame:renderer.info.render.frame,tick:match?.tick??0}),writable:false});
Object.defineProperty(window,'xtankDiagnostics',{value:()=>JSON.parse(JSON.stringify({
 now:performance.now()/1000,gpuRenderer,softwareGPU,frameMs,viewport:{width:innerWidth,height:innerHeight},view:{mode:cameraMode,name:CAMERA_VIEWS[cameraMode].name,yaw:fpsYaw},mapBounds:{width:WIDTH,depth:DEPTH},qualityReduced,graphics:{quality:graphicsQuality,pixelRatio:renderer.getPixelRatio(),shadows:renderer.shadowMap.enabled,highContrast,arenaProfileReduced},paused,contextLost,controls:{bindings,selectedItem,selectedWeapon,aimSensitivity},online:!!online,networkSlot,networkRoomId,
 match:match?{mode:match.mode,mapId:match.mapId,target:match.target,time:match.time,tick:match.tick,ended:match.ended,
 tanks:match.tanks,projectiles:match.projectiles,scores:match.scores,flag:match.flag,
 smokes:match.smokes,repairFields:match.repairFields}:null,
 nameplates:match?.tanks.map(t=>{const plate=models.get(t.id)?.userData.nameplate;return {id:t.id,visible:!!plate?.visible,identity:plate?.userData.identity,rect:plate?.visible?plate.userData.screenRect:null};}),
 events:qaEvents,networkFrames:qaNetworkFrames,networkStatus:el('networkStatus').textContent,screen:match?.tanks.map(t=>{const v=new THREE.Vector3(t.x,.84,t.z).project(camera);return {id:t.id,x:(v.x+1)*innerWidth/2,y:(1-v.y)*innerHeight/2,visible:v.z<1};}),render:{calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,
 frame:renderer.info.render.frame,geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures},camera:camera.position.toArray()
})),writable:false});

// Move the existing preferences panel, leaving anchors at its live lobby
// location. The same controls, storage and listeners serve both screens.
const pauseSettings=el('pauseSettings'),settingsHome=[];
const keySettings=el('controlsEditor').closest('.control-settings');
let lobbyKeySettingsExpanded;
function restoreLobbySettings(){
 if(!settingsHome.length)return;
 if(waitingForBinding){waitingForBinding=null;renderBindings();}
 for(const {section,anchor} of settingsHome.splice(0))anchor.replaceWith(section);
 keySettings.open=lobbyKeySettingsExpanded;
}
pauseSettings.addEventListener('toggle',()=>{
 if(!pauseSettings.open||el('pauseBadge').hidden){restoreLobbySettings();return;}
 if(settingsHome.length)return;
 lobbyKeySettingsExpanded=keySettings.open;
 keySettings.open=false;
 for(const section of [el('masterVolume').closest('.web-audio-display'),el('graphicsQuality').closest('.display-settings'),keySettings]){
  const anchor=document.createComment('settings home');
  section.replaceWith(anchor);
  el('pauseSettingsContent').append(section);
  settingsHome.push({section,anchor});
 }
});
// Match exit, round end and network transitions already all hide the menu.
new MutationObserver(()=>{
 if(el('pauseBadge').hidden){
  pauseSettings.open=false;
  restoreLobbySettings();
 }
}).observe(el('pauseBadge'),{attributes:true,attributeFilter:['hidden']});

el('resumeButton').addEventListener('click',()=>setBattlePaused(false));
el('pauseHomeButton').addEventListener('click',goHome);

let lobbyChatTimer=null,lobbyChatBusy=false,chatGeneration=0;
const globalStatus=t=>{el('globalChatStatus').textContent=t;};
function stopGlobalChat(){clearInterval(lobbyChatTimer);lobbyChatTimer=null;chatGeneration++;el('globalChatSend').disabled=true;el('globalChatLog').replaceChildren();}
async function syncGlobalChat(body=null){
 const account=window.xtankAccount;if(!account?.getActiveVehicle?.()||lobbyChatBusy)return false;
 const gen=chatGeneration;lobbyChatBusy=true;try{const messages=await account.lobbyChat(body);if(gen!==chatGeneration)return false;const log=el('globalChatLog'),atBottom=log.scrollHeight-log.scrollTop-log.clientHeight<40;log.replaceChildren(...messages.map(m=>{const p=document.createElement('p');if(m.player_id){const name=document.createElement('button');name.type='button';name.className='player-stats-link';name.textContent=m.name;name.onclick=()=>account.showBattleStats(m.player_id);p.append(name,document.createTextNode('：'+m.text));}else p.textContent=m.name+'：'+m.text;return p;}));if(atBottom||body)log.scrollTop=log.scrollHeight;globalStatus('聊天室已連線');el('globalChatSend').disabled=false;return true;}catch(e){if(gen===chatGeneration)globalStatus(({GLOBAL_CHAT_MUTED:'目前禁言中',CHAT_RATE_LIMIT:'發言太快，請稍後再試',VEHICLE_NOT_SELECTED:'請重新選擇坦克'})[e.message]||'聊天室連線異常：'+e.message);return false;}finally{lobbyChatBusy=false;}
}
function connectGlobalChat(){stopGlobalChat();if(!window.xtankAccount?.getActiveVehicle?.())return;globalStatus('連線中');void syncGlobalChat();lobbyChatTimer=setInterval(()=>{if(!document.hidden&&!el('startMenu').hidden)void syncGlobalChat();},3000);}
el('globalChatConnect').addEventListener('click',connectGlobalChat);
el('globalChatForm').addEventListener('submit',async e=>{e.preventDefault();const input=el('globalChatInput'),text=input.value.trim();if(text&&await syncGlobalChat(text)&&input.value.trim()===text)input.value='';});
const onlineBox=el('onlineOptions');const startButton=el('startButton');startButton.parentNode.insertBefore(onlineBox,startButton);
function syncTeamChoices(){
 const capacity=Math.max(2,Math.min(8,Number(el('roomCapacity').value)||8));
 const teams=el('roomTeamCount');
 for(const option of teams.options)option.disabled=Number(option.value)>capacity;
 if(Number(teams.value)>capacity)teams.value=String(capacity);
}
el('roomCapacity').addEventListener('change',()=>{
 syncTeamChoices();
 if(el('localRoomPanel')&&!el('localRoomPanel').hidden)openLocalRoom();
});
syncTeamChoices();
function showRoomModeFields(){
 const mode=el('modeSelect').value;
 el('roomMinutes').closest('label').hidden=mode==='FLAG_HOLD';
 el('roomFlagTarget').closest('label').hidden=mode!=='FLAG_HOLD';
 el('roomKillTarget').closest('label').hidden=mode!=='TDM';
 el('roomTeamCount').closest('label').hidden=mode!=='TDM';
}
function updateModeCards(){
 for(const button of document.querySelectorAll('[data-mode-choice]'))
  button.setAttribute('aria-pressed',String(button.dataset.modeChoice===el('modeSelect').value));
}
el('modeSelect').addEventListener('change',showRoomModeFields);
el('modeSelect').addEventListener('change',updateModeCards);
for(const button of document.querySelectorAll('[data-mode-choice]')){
 button.addEventListener('click',()=>{
  el('modeSelect').value=button.dataset.modeChoice;
  el('modeSelect').dispatchEvent(new Event('change',{bubbles:true}));
  if(el('serverAddress').value.trim()){
   el('onlineOptions').open=true;
   el('roomName').focus();
  }else openLocalRoom();
 });
}
showRoomModeFields();updateModeCards();

document.addEventListener('xtank-vehicle-entered',()=>{online?.close();online=null;networkSlot=null;el('networkLobby').hidden=true;connectGlobalChat();});
document.addEventListener('xtank-auth-changed',()=>{if(!window.xtankAccount?.getSignedInPlayerId?.()){bindings=loadBindings(window.localStorage);waitingForBinding=null;renderBindings();}if(!window.xtankAccount?.getActiveVehicle?.()){if(match&&!window.xtankAccount?.isQaGuest?.())goHome();else {online?.close();online=null;}stopGlobalChat();}});
if(!['localhost','127.0.0.1','[::1]'].includes(location.hostname)||new URLSearchParams(location.search).get('qa_guest')!=='1'){
 // Browser users cannot launch a Node/Electron server, but they must be
 // allowed to CONNECT to a LAN or user-configured WSS host. Hiding the
 // server address field made the room list / Join controls unusable.
 for(const id of ['tankTypeField','playerNameField','hostServerButton'])el(id).hidden=true;
 el('serverAddressField').hidden=false;
}

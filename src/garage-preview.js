import * as THREE from 'three';
import {TANKS} from './simulation.js';
import {createTankVisual,disposeTankVisual,animateTankVisual} from './tank-visuals.js';
import {garageOrbitDistance} from './garage-framing.js';
import {createStudioReflection} from './tank-surface.js';

const thumbnailCache=new Map();
// One low-cost 3D renderer per open garage, disposed when the panel changes.
export function mountGaragePreview(root,initialTank='X',onChoose=()=>{},thumbTargets=[]){
 if(!root)return ()=>{};
 const scene=new THREE.Scene();
 scene.background=new THREE.Color(0x101720);
 scene.fog=new THREE.Fog(0x101720,7,15);
 const studioReflection=createStudioReflection();
 if(studioReflection){scene.environment=studioReflection;scene.environmentIntensity=1.05;}
 const camera=new THREE.PerspectiveCamera(38,1.8,.1,100);
 // Front three-quarter angle: forward is -Z, so show the actual cannon and armour.
 const cameraDirection=new THREE.Vector3(3.1,2.3,-4.8).normalize();
 const orbitCenter=new THREE.Vector3();
 const bounds=new THREE.Box3();
 let orbitProfile=[];
 const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,preserveDrawingBuffer:true,powerPreference:'high-performance'});
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
 renderer.outputColorSpace=THREE.SRGBColorSpace;
 renderer.toneMapping=THREE.ACESFilmicToneMapping;
 renderer.toneMappingExposure=1.02;
 renderer.shadowMap.enabled=true;
 renderer.shadowMap.type=THREE.PCFSoftShadowMap;
 root.appendChild(renderer.domElement);
 const light=new THREE.HemisphereLight(0xd4e7ff,0x343037,1.05);scene.add(light);
 const sun=new THREE.DirectionalLight(0xfff4dc,2.8);
 sun.position.set(-3,6,-4);sun.castShadow=true;
 sun.shadow.mapSize.set(1024,1024);
 sun.shadow.camera.left=-3;sun.shadow.camera.right=3;
 sun.shadow.camera.top=3;sun.shadow.camera.bottom=-3;
 sun.shadow.camera.near=.5;sun.shadow.camera.far=18;
 sun.shadow.bias=-.0003;
 sun.shadow.normalBias=.015;sun.shadow.radius=3;
 scene.add(sun);
 const rim=new THREE.DirectionalLight(0x93caff,2.25);
 rim.position.set(-2,3,5);scene.add(rim);
 const fill=new THREE.DirectionalLight(0xc9ddff,.85);
 fill.position.set(4,2,2);scene.add(fill);
 const floor=new THREE.Mesh(new THREE.CylinderGeometry(1.72,1.72,.13,64),
   new THREE.MeshStandardMaterial({color:0x34383f,roughness:.72,metalness:.2}));
 floor.position.y=-.10;floor.receiveShadow=true;scene.add(floor);
 const stageEdge=new THREE.Mesh(new THREE.TorusGeometry(1.66,.012,5,64),
   new THREE.MeshStandardMaterial({color:0x59636d,metalness:.6,roughness:.33}));
 stageEdge.rotation.x=Math.PI/2;stageEdge.position.y=-.029;scene.add(stageEdge);
 // Actual 3D studio floor and hangar accents, behind the tank.
 const showroom=new THREE.Group();scene.add(showroom);
 // Camera looks from +X/-Z; rotate the original rear wall to the opposite
 // hemisphere so the designed hangar is actually visible behind the vehicle.
 showroom.rotation.y=2.57;
 const backdrop=new THREE.Mesh(new THREE.PlaneGeometry(10,5),
   new THREE.MeshStandardMaterial({color:0x111722,roughness:.93,metalness:.2}));
 backdrop.position.set(0,1.9,-3.15);showroom.add(backdrop);
 const panelMaterial=new THREE.MeshStandardMaterial({color:0x27313f,roughness:.58,metalness:.38});
 const recessMaterial=new THREE.MeshStandardMaterial({color:0x0e1823,roughness:.66,metalness:.32});
 for(let i=-3;i<=3;i++){
  const panel=new THREE.Mesh(new THREE.BoxGeometry(.88,2.6,.11),panelMaterial);panel.position.set(i*1.05,1.2,-3.06);showroom.add(panel);
  const recess=new THREE.Mesh(new THREE.BoxGeometry(.73,1.65,.045),recessMaterial);recess.position.set(i*1.05,1.25,-2.98);showroom.add(recess);
 }
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(12,12),
   new THREE.MeshStandardMaterial({color:0x191e27,roughness:.65,metalness:.24}));
 ground.rotation.x=-Math.PI/2;ground.position.y=-.19;
 ground.receiveShadow=true;showroom.add(ground);
 const grid=new THREE.GridHelper(8,24,0x435060,0x242a36);
 grid.position.y=-.185;grid.material.transparent=true;grid.material.opacity=.34;
 showroom.add(grid);
 const warmStrip=new THREE.MeshStandardMaterial({
  color:0xc28b52,emissive:0xe6a65b,emissiveIntensity:.8,roughness:.32,metalness:.28
 });
 const coldStrip=new THREE.MeshStandardMaterial({
  color:0x7cbada,emissive:0x579cc8,emissiveIntensity:.55,roughness:.35,metalness:.2
 });
 for(const x of [-2.35,2.35]){
  const post=new THREE.Mesh(new THREE.BoxGeometry(.11,2.7,.10),
   new THREE.MeshStandardMaterial({color:0x384350,metalness:.63,roughness:.36}));
  post.position.set(x,1.15,-2.92);showroom.add(post);
  const beam=new THREE.Mesh(new THREE.BoxGeometry(.028,2.2,.028),coldStrip);
  beam.position.set(x,1.18,-2.85);showroom.add(beam);
 }
 for(const z of [-2.15,-1.65]){
  const rail=new THREE.Mesh(new THREE.BoxGeometry(4.4,.023,.04),warmStrip);
  rail.position.set(0,2.3+(z+2.15)*.18,z);showroom.add(rail);
 }
 for(let i=-3;i<=3;i++){
  const strip=new THREE.Mesh(new THREE.BoxGeometry(.65,.035,.045),coldStrip);strip.position.set(i*1.05,2.15,-2.93);showroom.add(strip);
 }
 const litRing=new THREE.Mesh(new THREE.TorusGeometry(1.60,.015,6,64),warmStrip);
 litRing.rotation.x=Math.PI/2;litRing.position.y=-.023;scene.add(litRing);
 const model=new THREE.Group();scene.add(model);
 let displayedTank=null;
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 let spinning=!motion.matches;
 const frontYaw=Math.atan2(cameraDirection.x,cameraDirection.z)-Math.PI;
 const presetAngles=[['front','正面',0],['side','側面',Math.PI/2],
                    ['rear','背面',Math.PI],['quarter','斜前 45°',Math.PI/4]];
 const idleTankState={vx:0,vz:0,cooldown:0,x:0};
 function previewHeight(width){return Math.max(220,Math.min(440,Math.round(width*.56)));}
 function collectOrbitProfile(){
  bounds.setFromObject(model);bounds.getCenter(orbitCenter);
  orbitCenter.x=orbitCenter.z=0;
  const floating=displayedTank?.userData.hover;
  if(floating)orbitCenter.y+=.045;
  orbitProfile=[];model.updateWorldMatrix(true,true);
  const v=new THREE.Vector3();
  model.traverse(node=>{
   const p=node.isMesh&&node.geometry.getAttribute('position');if(!p)return;
   const instance=new THREE.Matrix4();
   for(let j=0;j<(node.isInstancedMesh?node.count:1);j++){
    if(node.isInstancedMesh)node.getMatrixAt(j,instance);else instance.identity();
    for(let i=0;i<p.count;i++){
     v.fromBufferAttribute(p,i).applyMatrix4(instance).applyMatrix4(node.matrixWorld);
     const r=Math.hypot(v.x,v.z),y=v.y-orbitCenter.y;
     orbitProfile.push([r,y]);
     if(floating)orbitProfile.push([r,y+.14]);
    }
   }
  });
 }
 function frameModel(width,height){
  if(!orbitProfile.length)return;
  camera.aspect=width/height;camera.updateProjectionMatrix();
  const distance=garageOrbitDistance(orbitProfile,camera.fov,camera.aspect,cameraDirection.y,1.07);
  camera.position.copy(orbitCenter).addScaledVector(cameraDirection,distance);
  camera.lookAt(orbitCenter);
 }
 function clear(){
  for(const child of [...model.children]){model.remove(child);disposeTankVisual(child);}
  displayedTank=null;
 }
 function choose(tank){
  const kind=Object.hasOwn(TANKS,tank)?tank:'X';
  clear();displayedTank=createTankVisual(kind);model.add(displayedTank);collectOrbitProfile();
  const width=Math.max(180,Math.round(root.clientWidth||480));frameModel(width,previewHeight(width));
 }
 // The generated meshes share materials; dispose them only when the entire model is cleared.
 const select=document.createElement('select');
 select.setAttribute('aria-label','選擇預覽坦克');
 for(const name of Object.keys(TANKS)){
  const option=document.createElement('option');option.value=name;option.textContent=name+'-TANK';select.appendChild(option);
 }
 root.prepend(select);select.value=Object.hasOwn(TANKS,initialTank)?initialTank:'X';
 select.addEventListener('change',()=>{choose(select.value);onChoose(select.value)});
 const toolbar=document.createElement('div');
 toolbar.className='xtank-garage-angles';toolbar.setAttribute('role','group');
 toolbar.setAttribute('aria-label','模型觀看角度');
 // The turntable, not the vehicle, owns the angle. The same pose survives a
 // change of model; only the operator or enabled auto rotation may move it.
 const fine=document.createElement('div');fine.className='xtank-garage-fine';
 const slider=document.createElement('input');slider.type='range';
 slider.min='0';slider.max='359';slider.step='1';slider.setAttribute('aria-label','模型水平角度');
 const degrees=document.createElement('span');degrees.setAttribute('aria-hidden','true');
 const spin=document.createElement('button');spin.type='button';spin.textContent='自動旋轉';
 fine.append(slider,degrees,spin);
 function syncDegrees(){
  const n=((Math.round((model.rotation.y-frontYaw)*180/Math.PI)%360)+360)%360;
  if(slider.value!==String(n))slider.value=String(n);
  if(degrees.textContent!==n+'°'){degrees.textContent=n+'°';slider.setAttribute('aria-valuetext',n+' 度');}
 }
 let pointer=null;
 function setMode(auto,preset=null){
  spinning=auto;spin.setAttribute('aria-pressed',String(auto));
  if(preset)root.dataset.previewAngle=preset;else delete root.dataset.previewAngle;
  for(const button of toolbar.children)button.setAttribute('aria-pressed',String(button.dataset.previewAngle===preset));
 }
 function setView(yaw,preset=null){model.rotation.y=yaw;setMode(false,preset);syncDegrees();}
 for(const [name,label,offset] of presetAngles){
  const button=document.createElement('button');
  button.type='button';button.dataset.previewAngle=name;button.textContent=label;
  button.addEventListener('click',()=>setView(frontYaw+offset,name));
  toolbar.append(button);
 }
 slider.addEventListener('input',()=>setView(frontYaw+Number(slider.value)*Math.PI/180));
 spin.addEventListener('click',()=>setMode(!spinning));
 const onMotionChange=()=>{if(motion.matches&&spinning)setMode(false);};
 motion.addEventListener('change',onMotionChange);
 root.append(toolbar,fine);setMode(spinning);syncDegrees();
 let frameId=0,disposed=false,lastFrameSeconds=performance.now()/1000;
 const onDown=e=>{
  if(pointer||!e.isPrimary||e.button!==0)return;
  pointer={id:e.pointerId,x:e.clientX,yaw:model.rotation.y,dragged:false};
  renderer.domElement.setPointerCapture(e.pointerId);
 };
 const onMove=e=>{
  if(!pointer||pointer.id!==e.pointerId)return;
  const delta=e.clientX-pointer.x;
  if(!pointer.dragged&&Math.abs(delta)<3)return;
  pointer.dragged=true;setView(pointer.yaw+delta*.012);
 };
 const onUp=e=>{if(pointer?.id===e.pointerId)pointer=null;};
 renderer.domElement.addEventListener('pointerdown',onDown);
 renderer.domElement.addEventListener('pointermove',onMove);
 renderer.domElement.addEventListener('pointerup',onUp);
 renderer.domElement.addEventListener('pointercancel',onUp);
 renderer.domElement.addEventListener('lostpointercapture',onUp);
 function draw(){
  if(disposed)return;
  const width=Math.max(180,Math.round(root.clientWidth||480));
  const height=previewHeight(width);
  if(renderer.domElement.width!==Math.round(width*renderer.getPixelRatio())||renderer.domElement.height!==Math.round(height*renderer.getPixelRatio())){
   renderer.setSize(width,height,false);frameModel(width,height);
  }
  const now=performance.now()/1000;
  const dt=Math.min(.05,Math.max(0,now-lastFrameSeconds));
  if(root.isConnected&&root.offsetParent!==null){
   if(!pointer&&spinning){model.rotation.y+=.36*dt;syncDegrees();}
   if(displayedTank)animateTankVisual(displayedTank,idleTankState,dt,now);
   renderer.render(scene,camera);
  }
  lastFrameSeconds=now;
  frameId=requestAnimationFrame(draw);
 }
 // The actual game meshes share this renderer; no extra WebGL contexts.
 for(const target of thumbTargets){
  const kind=target.dataset.tankThumb;
  if(!Object.hasOwn(TANKS,kind))continue;
  try{
   let src=thumbnailCache.get(kind);
   if(!src){
    choose(kind);
    // Clean vehicle portrait, not a tiny crop of the showroom.
    // Restore every presentation property even if PNG capture throws.
    const previousBackground=scene.background;
    const decor=[showroom,floor,stageEdge,litRing],visibility=decor.map(o=>o.visible);
    try{
     scene.background=new THREE.Color(0x131d29);
     decor.forEach(o=>o.visible=false);
     renderer.setSize(384,224,false);frameModel(384,224);
     renderer.render(scene,camera);
     src=renderer.domElement.toDataURL('image/png');thumbnailCache.set(kind,src);
    }finally{scene.background=previousBackground;decor.forEach((o,i)=>o.visible=visibility[i]);}
   }
   const img=document.createElement('img');img.alt=kind+'-TANK';img.src=src;target.replaceChildren(img);
  }catch(error){console.warn('Tank thumbnail unavailable',kind,error.message);}
 }
 choose(select.value);draw();
 return ()=>{
  disposed=true;cancelAnimationFrame(frameId);clear();
  floor.geometry.dispose();floor.material.dispose();
  stageEdge.geometry.dispose();stageEdge.material.dispose();
  showroom.traverse(child=>{child.geometry?.dispose?.();if(child.material)for(const m of Array.isArray(child.material)?child.material:[child.material])m.dispose?.();});
  litRing.geometry.dispose();
  warmStrip.dispose();coldStrip.dispose();
  renderer.domElement.removeEventListener('pointerdown',onDown);
  renderer.domElement.removeEventListener('pointermove',onMove);
  renderer.domElement.removeEventListener('pointerup',onUp);
  renderer.domElement.removeEventListener('pointercancel',onUp);
  renderer.domElement.removeEventListener('lostpointercapture',onUp);motion.removeEventListener('change',onMotionChange);
  studioReflection?.dispose();
  renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();select.remove();toolbar.remove();fine.remove();delete root.dataset.previewAngle;
 };
}

import * as THREE from 'three';
import {TANKS} from './simulation.js';
import {createTankVisual,disposeTankVisual,animateTankVisual} from './tank-visuals.js';
import {garageCameraDistance} from './garage-framing.js';
import {createStudioReflection} from './tank-surface.js';

const thumbnailCache=new Map();
// One low-cost 3D renderer per open garage, disposed when the panel changes.
export function mountGaragePreview(root,initialTank='X',onChoose=()=>{},thumbTargets=[]){
 if(!root)return ()=>{};
 const scene=new THREE.Scene();
 scene.background=new THREE.Color(0x14171b);
 const studioReflection=createStudioReflection();
 if(studioReflection){scene.environment=studioReflection;scene.environmentIntensity=1.35;}
 const camera=new THREE.PerspectiveCamera(38,1.8,.1,100);
 const cameraDirection=new THREE.Vector3(3.1,2.3,4.8).normalize();
 const sphere=new THREE.Sphere();
 const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,preserveDrawingBuffer:true,powerPreference:'high-performance'});
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
 renderer.outputColorSpace=THREE.SRGBColorSpace;
 renderer.toneMapping=THREE.ACESFilmicToneMapping;
 renderer.toneMappingExposure=1.28;
 renderer.shadowMap.enabled=true;
 renderer.shadowMap.type=THREE.PCFSoftShadowMap;
 root.appendChild(renderer.domElement);
 const light=new THREE.HemisphereLight(0xedf5ff,0x525058,2.2);scene.add(light);
 const sun=new THREE.DirectionalLight(0xfff6e9,3.0);
 sun.position.set(-3,7,5);sun.castShadow=true;
 sun.shadow.mapSize.set(1024,1024);
 sun.shadow.camera.left=-3;sun.shadow.camera.right=3;
 sun.shadow.camera.top=3;sun.shadow.camera.bottom=-3;
 sun.shadow.camera.near=.5;sun.shadow.camera.far=18;
 sun.shadow.bias=-.0003;
 sun.shadow.normalBias=.015;sun.shadow.radius=3;
 scene.add(sun);
 const rim=new THREE.DirectionalLight(0x99c8ff,1.45);
 rim.position.set(3,3,-5);scene.add(rim);
 const fill=new THREE.DirectionalLight(0xffffff,.7);
 fill.position.set(4,2,2);scene.add(fill);
 const floor=new THREE.Mesh(new THREE.CylinderGeometry(1.72,1.72,.13,64),
   new THREE.MeshStandardMaterial({color:0x34383f,roughness:.72,metalness:.2}));
 floor.position.y=-.10;floor.receiveShadow=true;scene.add(floor);
 const stageEdge=new THREE.Mesh(new THREE.TorusGeometry(1.66,.012,5,64),
   new THREE.MeshStandardMaterial({color:0x59636d,metalness:.6,roughness:.33}));
 stageEdge.rotation.x=Math.PI/2;stageEdge.position.y=-.029;scene.add(stageEdge);
 const model=new THREE.Group();scene.add(model);
 let displayedTank=null;
 const idleTankState={vx:0,vz:0,cooldown:0,x:0};
 function previewHeight(width){return Math.max(220,Math.min(440,Math.round(width*.56)));}
 function frameModel(width,height){
  new THREE.Box3().setFromObject(model).getBoundingSphere(sphere);
  camera.aspect=width/height;camera.updateProjectionMatrix();
  const distance=garageCameraDistance(Math.max(.1,sphere.radius),camera.fov,camera.aspect,1.08);
  camera.position.copy(sphere.center).addScaledVector(cameraDirection,distance);
  camera.lookAt(sphere.center);
 }
 function clear(){
  for(const child of [...model.children]){model.remove(child);disposeTankVisual(child);}
  displayedTank=null;
 }
 function choose(tank){
  const kind=Object.hasOwn(TANKS,tank)?tank:'X';
  clear();model.rotation.y=0;displayedTank=createTankVisual(kind);model.add(displayedTank);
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
 let pointerX=null,frameId=0,disposed=false,lastFrameSeconds=performance.now()/1000;
 const onDown=e=>{pointerX=e.clientX;renderer.domElement.setPointerCapture(e.pointerId)};
 const onMove=e=>{if(pointerX===null)return;model.rotation.y+=(e.clientX-pointerX)*.012;pointerX=e.clientX};
 const onUp=()=>{pointerX=null};
 renderer.domElement.addEventListener('pointerdown',onDown);
 renderer.domElement.addEventListener('pointermove',onMove);
 renderer.domElement.addEventListener('pointerup',onUp);
 renderer.domElement.addEventListener('pointercancel',onUp);
 function draw(){
  if(disposed)return;
  const width=Math.max(180,Math.round(root.clientWidth||480));
  const height=previewHeight(width);
  if(renderer.domElement.width!==Math.round(width*renderer.getPixelRatio())||renderer.domElement.height!==Math.round(height*renderer.getPixelRatio())){
   renderer.setSize(width,height,false);frameModel(width,height);
  }
  const now=performance.now()/1000;
  if(root.isConnected&&root.offsetParent!==null){
   if(pointerX===null)model.rotation.y+=.006;
   if(displayedTank)animateTankVisual(displayedTank,idleTankState,Math.min(.05,Math.max(0,now-lastFrameSeconds)),now);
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
   if(!src){choose(kind);renderer.setSize(180,116,false);frameModel(180,116);renderer.render(scene,camera);src=renderer.domElement.toDataURL('image/png');thumbnailCache.set(kind,src);}
   const img=document.createElement('img');img.alt=kind+'-TANK';img.src=src;target.replaceChildren(img);
  }catch(error){console.warn('Tank thumbnail unavailable',kind,error.message);}
 }
 choose(select.value);draw();
 return ()=>{
  disposed=true;cancelAnimationFrame(frameId);clear();
  floor.geometry.dispose();floor.material.dispose();
  stageEdge.geometry.dispose();stageEdge.material.dispose();
  renderer.domElement.removeEventListener('pointerdown',onDown);
  renderer.domElement.removeEventListener('pointermove',onMove);
  renderer.domElement.removeEventListener('pointerup',onUp);
  renderer.domElement.removeEventListener('pointercancel',onUp);
  studioReflection?.dispose();
  renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();select.remove();
 };
}

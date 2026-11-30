import * as THREE from 'three';
import {TANKS} from './simulation.js';
import {createTankVisual,disposeTankVisual,animateTankVisual} from './tank-visuals.js';
import {garageCameraDistance} from './garage-framing.js';

// One low-cost 3D renderer per open garage, disposed when the panel changes.
export function mountGaragePreview(root,initialTank='X',onChoose=()=>{}){
 if(!root)return ()=>{};
 const scene=new THREE.Scene();
 scene.background=new THREE.Color(0x191b1d);
 const camera=new THREE.PerspectiveCamera(40,1.8,.1,100);
 const cameraDirection=new THREE.Vector3(3,2.4,4.6).normalize();
 const sphere=new THREE.Sphere();
 const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
 root.appendChild(renderer.domElement);
 const light=new THREE.HemisphereLight(0xe8e7e1,0x565654,1.7);scene.add(light);
 const sun=new THREE.DirectionalLight(0xffffff,2.2);sun.position.set(3,6,4);scene.add(sun);
 const floor=new THREE.Mesh(new THREE.CylinderGeometry(1.75,1.75,.10,48),
   new THREE.MeshStandardMaterial({color:0x34383a,roughness:.85}));
 floor.position.y=-.06;scene.add(floor);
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
 choose(select.value);draw();
 return ()=>{
  disposed=true;cancelAnimationFrame(frameId);clear();
  floor.geometry.dispose();floor.material.dispose();
  renderer.domElement.removeEventListener('pointerdown',onDown);
  renderer.domElement.removeEventListener('pointermove',onMove);
  renderer.domElement.removeEventListener('pointerup',onUp);
  renderer.domElement.removeEventListener('pointercancel',onUp);
  renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();select.remove();
 };
}

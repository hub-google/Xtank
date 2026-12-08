// Body-only local stealth visual. Tank models own their materials; HUD, markers
// and other players are deliberately outside this traversal.
const states=new WeakMap();
export function setLocalStealthVisual(root,active){
 if(!root?.userData?.body)return;
 const previous=states.get(root);
 if(active&&previous||!active&&!previous)return;
 if(active){
  const materials=new Map(),shadows=new Map();
  root.userData.body.traverse(mesh=>{
   if(!mesh.isMesh)return;
   shadows.set(mesh,mesh.castShadow);mesh.castShadow=false;
   for(const m of Array.isArray(mesh.material)?mesh.material:[mesh.material]){
    // Already-transparent engine glow is animated separately.
    if(!m||m.transparent||materials.has(m))continue;
    materials.set(m,{opacity:m.opacity,transparent:m.transparent,depthWrite:m.depthWrite});
    m.opacity=.42;m.transparent=true;m.depthWrite=false;m.needsUpdate=true;
   }
  });
  states.set(root,{materials,shadows});
 }else{
  for(const [m,state] of previous.materials){Object.assign(m,state);m.needsUpdate=true;}
  for(const [mesh,castShadow] of previous.shadows)mesh.castShadow=castShadow;
  states.delete(root);
 }
}

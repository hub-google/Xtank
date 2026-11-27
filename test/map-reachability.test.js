import test from 'node:test';
import assert from 'node:assert/strict';
import {Game,MAPS,WIDTH,DEPTH} from '../src/simulation.js';
test('all current flag areas are reachable from every legal eight-player spawn',()=>{
 const step=.25,nx=Math.round(WIDTH/step)+1,nz=Math.round(DEPTH/step)+1;
 for(const mapId of Object.keys(MAPS)){
  const g=new Game({mapId,mode:'TDM',seed:42});
  const valid=new Uint8Array(nx*nz);
  for(let z=0;z<nz;z++)for(let x=0;x<nx;x++)valid[z*nx+x]=g.isWalkable(x*step,z*step)?1:0;
  const component=new Int32Array(nx*nz);let label=0;
  for(let i=0;i<valid.length;i++){
   if(!valid[i]||component[i])continue;
   const q=[i];component[i]=++label;
   for(let j=0;j<q.length;j++){
    const a=q[j],x=a%nx,z=Math.floor(a/nx);
    for(const [xx,zz] of [[x-1,z],[x+1,z],[x,z-1],[x,z+1]]){
     if(xx<0||xx>=nx||zz<0||zz>=nz)continue;
     const b=zz*nx+xx;if(!valid[b]||component[b])continue;
     if(!g.isWalkable((x+xx)*step/2,(z+zz)*step/2))continue;
     component[b]=label;q.push(b);
    }
   }
  }
  const at=(x,z)=>component[Math.round(z/step)*nx+Math.round(x/step)];
  const spawnLabel=at(g.tanks[0].x,g.tanks[0].z);assert.ok(spawnLabel);
  for(const t of g.tanks)assert.equal(at(t.x,t.z),spawnLabel,mapId+' isolated team spawn '+t.id);
  for(let i=0;i<1000;i++){
   g.spawnFlag();assert.ok(g.isWalkable(g.flag.x,g.flag.z,.8));
   // The pickup threshold is 1.6, so a reachable cell near the flag is sufficient.
   let reachable=false;
   for(let x=Math.floor((g.flag.x-1.6)/step);x<=Math.ceil((g.flag.x+1.6)/step);x++)
    for(let z=Math.floor((g.flag.z-1.6)/step);z<=Math.ceil((g.flag.z+1.6)/step);z++)
     if(x>=0&&x<nx&&z>=0&&z<nz&&Math.hypot(x*step-g.flag.x,z*step-g.flag.z)<1.6&&component[z*nx+x]===spawnLabel)reachable=true;
   assert.ok(reachable,mapId+' unreachable flag '+g.flag.x+','+g.flag.z);
  }
  const ffa=new Game({mapId,mode:'FFA',size:8});
  for(const t of ffa.tanks)assert.equal(at(t.x,t.z),spawnLabel,mapId+' isolated FFA spawn '+t.id);
 }
});

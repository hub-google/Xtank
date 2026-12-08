import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {MAPS} from '../src/simulation.js';
import {railwayArmorProfile,intersectsClassicRoof,hasSteppedRoof} from '../src/classic-map-volumes.js';
import {createClassicObstacle} from '../src/classic-map-art.js';
for(const o of MAPS.railway.obstacles)test(o.name+' rendered sloped solid and shell collision agree',()=>{
 const p=railwayArmorProfile(o),cx=(o.x1+o.x2)/2,cz=(o.z1+o.z2)/2,half=-p.points[0][0],top=p.points[3][0];
 const at=(x,y,z=0)=>intersectsClassicRoof(o,cx+(p.alongZ?x:z),y,cz+(p.alongZ?z:x),.03);
 assert.ok(hasSteppedRoof(o));
 assert.ok(at(half-.1,.84));assert.ok(at(0,o.height-.1));
 assert.equal(at(half-.1,o.height-.1),false);
 assert.equal(at(0,o.height+.5),false);assert.equal(at(0,1,p.length/2+.5),false);
 const root=createClassicObstacle('railway',o),solid=root.children.find(m=>m.name==='railway-sloped-armor');
 assert.deepEqual(solid.userData.railwayProfile,p);
 const geo=solid.geometry,normal=geo.getAttribute('normal');
 assert.ok(Array.from({length:normal.count},(_,i)=>Math.abs(normal.getY(i))).some(y=>y>.1&&y<.95),'true sloped face');
 const bounds=new THREE.Box3().setFromObject(root);
 assert.ok(Math.abs(bounds.min.x-o.x1)<.01&&Math.abs(bounds.max.x-o.x2)<.01);
 assert.ok(Math.abs(bounds.min.z-o.z1)<.01&&Math.abs(bounds.max.z-o.z2)<.01);
 assert.ok(Math.abs(bounds.max.y-o.height)<.01);
 // Mid-slope interior and exterior samples: no ghost box in empty air.
 const mid=(half+top)/2,y=(p.points[2][1]+o.height)/2;
 assert.ok(at(mid-.25,y));assert.equal(at(mid+.25,y),false);
});

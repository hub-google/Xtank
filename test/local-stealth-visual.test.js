import test from 'node:test';
import assert from 'node:assert/strict';
import {setLocalStealthVisual} from '../src/local-stealth-visual.js';
test('local stealth makes body translucent, restores materials and shadows, leaves markers alone',()=>{
 const armor={opacity:1,transparent:false,depthWrite:true},glass={opacity:.2,transparent:true,depthWrite:false},marker={opacity:1,transparent:false,depthWrite:true};
 const a={isMesh:true,material:armor,castShadow:true},b={isMesh:true,material:armor,castShadow:false},g={isMesh:true,material:glass,castShadow:true};
 const root={userData:{body:{traverse:fn=>[a,b,g].forEach(fn)}},marker};
 setLocalStealthVisual(root,true);setLocalStealthVisual(root,true);
 assert.equal(armor.opacity,.42);assert.equal(armor.transparent,true);assert.equal(armor.depthWrite,false);assert.equal(a.castShadow,false);assert.equal(marker.opacity,1);assert.equal(glass.opacity,.2);
 setLocalStealthVisual(root,false);setLocalStealthVisual(root,false);
 assert.equal(armor.opacity,1);assert.equal(armor.transparent,false);assert.equal(armor.depthWrite,true);assert.equal(a.castShadow,true);assert.equal(b.castShadow,false);assert.equal(g.castShadow,true);
});

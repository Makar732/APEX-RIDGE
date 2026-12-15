import {vehicle,cars} from './src/auto.js';
import {bodywork} from './src/impact.js';
import {finishBody} from './src/coachLight.js';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
// No texture rendering needed for mesh and deformation tests.
globalThis.document={createElement(){return {getContext(){return new Proxy({canvas:this},{get:(o,k)=>o[k]??(()=>{})})}}}};
function checksum(model){let h=createHash('sha256'),tris=0;model.updateMatrixWorld(true);model.traverse(o=>{if(!o.isMesh)return;
 h.update(JSON.stringify(o.matrixWorld.elements));const g=o.geometry;
 for(const a of [g.index,...Object.values(g.attributes)])if(a)h.update(a.array);
 tris+=(g.index?.count??g.attributes.position.count)/3;});return [tris,h.digest('hex')]}
for(let i=0;i<cars.length;i++){
 const {model,wheels}=vehicle(i,0xc31f2d);const layer=bodywork(model,wheels);const before=checksum(model);
 finishBody(model);assert.deepEqual(checksum(model),before);assert.equal(wheels.length,4);
 layer.dent({a:-1.9,b:.47,nx:-.6,nz:.8,severity:.6});assert.notDeepEqual(checksum(model),before);
 layer.repair();assert.deepEqual(checksum(model),before);console.log(cars[i],...before);
}

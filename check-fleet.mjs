import {vehicle,cars} from './src/auto.js';
import {opponent} from './src/pack.js';
import {bodywork} from './src/impact.js';
import {finishBody} from './src/coachLight.js';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
globalThis.document={createElement(){return {getContext(){return new Proxy({canvas:this},{get:(o,k)=>o[k]??(()=>{})})}}}};
function scan({model,wheels,shadow}){
 model.updateMatrixWorld(true);let hash=createHash('sha256'),t=0;
 model.traverseVisible(o=>{if(!o.isMesh||o===shadow)return;hash.update(JSON.stringify(o.matrixWorld.elements));let g=o.geometry;
 for(let attr of [g.index,g.attributes.position,g.attributes.normal,g.attributes.uv]){assert(attr.array.every(Number.isFinite));hash.update(attr.array)}t+=g.index.count/3});
 for(let [i,{mount,w}] of wheels.entries()){
  assert.deepEqual(mount.position.toArray(),[i%2?-.965:.965,.384,i<2?1.485:-1.314]);assert(w.userData.front===(i<2));
  let radius=0;w.traverseVisible(o=>{if(o.material?.name!=='Sidewall')return;let p=o.geometry.attributes.position;for(let j=0;j<p.count;j++)radius=Math.max(radius,Math.hypot(p.getY(j),p.getZ(j))) });assert(Math.abs(radius-.384)<1e-6)
 }return [hash.digest('hex'),t]
}
for(let i=0;i<7;i++){
 let car=vehicle(i,0xee1031);bodywork(car.model,car.wheels);finishBody(car.model);car.model.userData.raise?.(1);
 let rival=opponent({car:i,color:0xee1031});let a=scan(car);assert.deepEqual(a,scan(rival));
 function phase(d){rival.model.userData.range(d);for(let o of rival.lod)o.geometry=o.userData.lods[+(d>51)];return scan(rival)}
 let mid=phase(30);assert(mid[1]<a[1]);assert.deepEqual(phase(26),mid);let low=phase(100);assert(low[1]<mid[1]);assert.deepEqual(phase(17),a);
 console.log(cars[i],a[1],mid[1],low[1],a[0]);
}

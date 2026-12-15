import {Vehicle,step} from './src/physics.js';import {DynamicCamera} from './src/dynamicCamera.js';import {height,useRoute} from './src/routes.js';import {build} from './src/economy.js';import assert from 'node:assert/strict';import {seed,stepCase,tests} from './scenarios.js';
let count=0,maxD=[0,0,0,0],stats=[];
for(let zone=0;zone<3;zone++)for(let car=0;car<7;car++)for(let n=0;n<5;n++){
 useRoute(zone);let v=new Vehicle,ref=new Vehicle,d=new DynamicCamera;v.setup=ref.setup=build(car,undefined,zone);seed(v,n);seed(ref,n);let path=[],last=[0,0,0,0];
 for(let i=0;i<Math.round(tests[n][3]*120);i++){
  stepCase(v,n,i);stepCase(ref,n,i);d.tick(v,height(v.z,v.x),step);count++;
  assert.deepEqual(v,ref);let curr=[d.pull,d.turn,d.lift,d.fov];curr.forEach((a,k)=>{assert(Number.isFinite(a));maxD[k]=Math.max(maxD[k],Math.abs(a-last[k]))});last=curr;
  assert(Math.abs(d.turn)<.109&&Math.abs(d.fov)<1.361&&Math.abs(d.roll)<.01&&d.pull>=-.461&&d.pull<=.531);
  if(zone===1&&car===0)path.push([v.speed,v.airborne,d.pull,d.turn,d.lift,d.fov,d.compression,v.side].map(x=>+x.toFixed(5)));
 }
 if(path.length){stats.push(path);assert.equal(v.impacts,0);console.log(tests[n][0],path[0].map((_,j)=>path.reduce((b,p)=>Math.abs(p[j])>Math.abs(b)?p[j]:b,0)))}
 d.reset();assert.deepEqual(d,new DynamicCamera);
}
console.log({count,maxD});assert(stats[0].every(a=>Math.abs(a[2])<.04));assert(stats[1].some(a=>a[2]>.42));assert(stats[2].some(a=>a[2]<-.4));assert(stats[3].some(a=>Math.abs(a[3])>.08));assert(stats[4].some(a=>a[1]>.2)&&stats[4].some(a=>a[6]<-.04));
import fs from 'node:fs';fs.writeFileSync('camera-data.json',JSON.stringify(stats));

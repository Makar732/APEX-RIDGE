import assert from 'node:assert/strict';
import {drawEvent,poseEvent,stepEvent,eventPay} from './src/events.js';
import {route,useRoute,width} from './src/routes.js';
import {step} from './src/physics.js';
import {overlaps} from './src/roadMotion.js';
import {vehicle,cars} from './src/auto.js';
import {opponent} from './src/pack.js';
import {finishBody} from './src/coachLight.js';
import {bodywork} from './src/impact.js';
import {drivingLights} from './src/roadLights.js';
import * as T from 'three';
import {createHash} from 'node:crypto';
globalThis.document={createElement:()=>({getContext:()=>new Proxy({canvas:{},createRadialGradient(){return {addColorStop(){}}},createLinearGradient(){return {addColorStop(){}}}},{get:(o,k)=>o[k]??(()=>{})})})};
const baseline=new Map();let paths=0,rolls=0,teams=0;
for(let zone=0;zone<3;zone++){
 useRoute(zone);
 for(let index=0;index<cars.length;index++){
  const hero=vehicle(index,0xcc1010);bodywork(hero.model,hero.wheels);finishBody(hero.model);const rival=opponent({car:index,color:0xcc1010});
  const mount=new T.Group();drivingLights(mount,index);assert.equal(mount.children.filter(o=>o.isSpotLight).length,2);
  for(let view of [hero,rival]){
   assert.equal(view.wheels.length,4);view.model.userData.raise?.(1);
   for(let low of (view===hero?[0]:[0,1])){
    const h=createHash('sha256'),stats=new Set();view.model.updateMatrixWorld(true);
    view.model.traverse(o=>{if(!o.isMesh)return;const g=o.userData.lods?.[low]||o.geometry,m=o.material;stats.add(m.name);if(m.isMeshPhysicalMaterial&&m.transparent)stats.add('glass');assert(o.visible);assert(!o.frustumCulled);assert(g.attributes.position.count>0);if(g.index){assert(g.index.count>0);h.update(g.index.array)}h.update(g.attributes.position.array);h.update(JSON.stringify(o.matrixWorld.elements))});
    for(let tag of ['glass','Headlight','Brakelight',view===hero?'Paint':'Rival'])assert(stats.has(tag));
    const key=`${index}/${view===hero?'P':'AI'}/${low}`,sig=h.digest('hex');if(zone===0)baseline.set(key,sig);assert.equal(baseline.get(key),sig);teams++;
   }
  }
 }
 const expected=[[0,2,5,1],[2,0,5,3],[4,4,5,5]][zone];
 for(const k of new Set(expected)){
  for(let n=0;n<100;n++){
   const v=[.12,(n+.5)/100,.45,.3];let e=drawEvent(4,()=>v.shift());assert.equal(e.k,expected[Math.floor(n/25)]);assert.equal(Math.floor(e.target/route.length),2);rolls++;
  }
  for(const site of [[319,535,696,1035,1357],[356,472,728,862],[220,406,950,1410,1525]][zone]){
  const target=route.length+site;let e={target,k};
  for(let i=0;i<=600;i++){
   let t=i/60;poseEvent(e,t);
   if(k===4||k===1&&e.y>=1.45)assert.equal(e.boxes.length,0);
   if(k===5)assert.equal(e.boxes.length,2);
   if(k===0&&t===2)assert.equal(e.boxes.length,10);
   if(k===3&&t===2)assert(e.boxes.length>17);
   for(let [x,z,w,d,a,c] of e.boxes){assert([x,z,w,d].every(Number.isFinite));assert(!overlaps((k===3?2.45:-2.45)-x,0,.04,w,d,a||0,c))}
  }
  for(let speed of [18,27,36,48])for(let mode of ['avoid','direct','AI','test','stop']){
   const lane=[2.6,2.12,1.73,-2.6,0,2.92][k],safe=k===3?2.45:-2.45;
   const car={z:target-speed*4.05,x:mode==='direct'?lane:safe,time:0,speed},ai=mode==='AI'?[{id:1,x:lane,z:car.z,v:speed,vx:0}]:[];
   const scene={target,k,focus:target,side:k===3?-1:1,test:mode==='test'};let alerts=0,hits=0;
   const heat={ai,crash:()=>hits++};for(let i=0;i<2000;i++){
    car.time=i*step;
    if(mode==='stop'&&i>=300&&i<1080)car.speed=0;
    if(mode==='stop'&&i===1080){assert(!scene.passed);assert(!hits);car.speed=speed}
    car.z+=car.speed*step;for(let a of ai)a.z+=a.v*step;
    stepEvent(scene,car,heat,()=>alerts++);car.speed=Math.min(speed,car.speed+10*step);
   }
   assert.equal(alerts,1);assert(Math.abs(scene.active-scene.start-2.4)<.01);assert.equal(hits,+(k!==4&&['direct','AI'].includes(mode)),`${zone} ${k} ${speed} ${mode}`);assert(scene.passed);assert.equal(eventPay(scene,1),mode==='test'||(mode==='direct'&&k!==4)?0:80);paths++;
  }
 }
 }
 console.log('OK',zone,route.length,'metres');
}
console.log({paths,rolls,teams});
const {newsFlight,balloons}=await import('./src/aerial.js');
const {fans}=await import('./src/stands.js');
const {hauler}=await import('./src/logHauler.js');
const {slide,festival,windfall}=await import('./src/roadShow.js');
const {dispose}=await import('./src/kit.js');
for(let zone of [0,1]){
 useRoute(zone);let root=new T.Group(),ticks=[];balloons(root,zone===1,ticks);assert.equal(ticks.length,zone?4:7);let h;if(!zone){h=newsFlight(root);ticks.push((s,t)=>h(s,1,t))}
 let prior=null,dist=0;
 for(let n=0;n<240;n++){for(let f of ticks)f(146,n/24,1);let current=root.children.map(o=>o.position.clone());for(let j=0;j<current.length;j++){
  const p=current[j];assert(p.y>5);if(prior){const d=p.distanceTo(prior[j]);assert(d<.4);dist+=d}
 }prior=current}
 assert(dist>2);console.log('sky',zone,'sampled',240,'steps; objects',root.children.length);dispose(root);
}
for(let [zone,k,make] of [[0,0,slide],[1,3,windfall],[0,5,hauler],[2,4,festival]]){
 useRoute(zone);const root=new T.Group(),outer=new T.Group();outer.add(root);let tick=make(root),e={target:460,k};let maxInstances=0,now=performance.now();
 for(let i=0;i<180;i++){let t=i/40;poseEvent(e,t);tick(e,t,20);root.updateMatrixWorld(true);let active=0;root.traverseVisible(o=>{assert(o.matrixWorld.elements.every(Number.isFinite));if(o.geometry?.isInstancedBufferGeometry)active+=o.geometry.instanceCount});maxInstances=Math.max(maxInstances,active)}
 console.log('CPU event',k,((performance.now()-now)/180).toFixed(3),'ms',maxInstances,'billboards');dispose(root);assert.equal(outer.children.length,0)
}
// Check the same animated group transforms the renderer uses, not only poseEvent.
import {eventView} from './src/eventView.js';
globalThis.document.querySelector=()=>({classList:{toggle(){}}});
let poses=0;
for(const [zone,k] of [[0,0],[1,0],[1,3],[0,1],[0,5],[1,5],[2,5],[2,4]]){
 useRoute(zone);let scene=new T.Group(),view=eventView(scene),e={target:[535,472,220][zone],k,start:0,active:2.4};
 const near=(a,b)=>assert(Math.abs(a-b)<1e-5,`${k}: ${a} != ${b}`);
 for(let n=0;n<101;n++){
  e.age=n*.05;poseEvent(e,e.age);view.draw(e,{z:e.focus-16,time:e.age+2.4},false,1);
  let o=scene.children[0].children[0];o.updateMatrixWorld(true);
  if(k===5){for(let j=0;j<2;j++){
   const p=new T.Vector3(0,0,[2.1,-1.13][j]).applyMatrix4(o.matrix);near(p.x,e.boxes[j][0]);near(p.z,e.boxes[j][1]);near(o.rotation.y,e.boxes[j][4]);
  }}
  if(k===0){const rocks=o.children.filter(o=>o.geometry?.type==='DodecahedronGeometry');assert.equal(rocks.length,10);rocks.forEach((m,j)=>{near(m.position.x,e.rocks[j].x);near(m.position.z,e.rocks[j].z);near(m.scale.x,e.rocks[j].r)})}
  if(k===1){let basket=o.getObjectByName('Aerostat');near(basket.position.y,e.y);near(basket.position.x,e.x);assert.equal(e.boxes.length,+(basket.position.y<1.45))}
  if(k===3){let tree=o.children.find(m=>m.isGroup);near(tree.rotation.z,-e.tilt);near(tree.position.y,e.y);near(o.position.x,-5.75*width(e.target))}
  if(k===4)assert.equal(e.boxes.length,0);poses++;
 }
 view.clear();assert.equal(scene.children.length,0)
}
console.log({poses});

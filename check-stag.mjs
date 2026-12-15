import assert from 'node:assert/strict';
import {useRoute,route,width} from './src/routes.js';
import {drawEvent,poseEvent,stepEvent,eventPay} from './src/events.js';
import {touchesStag} from './src/stagMotion.js';
import {step} from './src/physics.js';
assert(!touchesStag(1.15,2.35,0,.21));assert(touchesStag(.9,2.29,0,.21));assert(!touchesStag(.9,2.29,Math.PI/2,.21));
for(let zone=0;zone<3;zone++){
 useRoute(zone);let N=zone===0?5:4,logs=0,safe=0,hits=0,clearance=100;
 for(let i=0;i<N;i++){
  const make=()=>{let a=[.1,zone===0?.49:.16,.1,(i+.5)/N];return drawEvent(3,()=>a.shift())};
  if(zone===2){assert.notEqual(make().k,2);continue}
  const sample=make();assert.equal(sample.k,2);const {target}=sample;let prev;
  for(let k=0;k<630;k++){
   poseEvent(sample,k*step);if(prev)assert(Math.hypot(sample.x-prev[0],sample.focus-prev[1])<.1);prev=[sample.x,sample.focus];
   for(let [x,z,r] of sample.boxes)clearance=Math.min(clearance,x-r+5.12*width(target));
  }
  for(let speed of [15,25,30,40,55])for(let mode of ['right','direct','stop','ai']){
   const e=make(),v={z:target-speed*4.05,time:0,speed,x:mode==='direct'?1.73*width(target):-2.25},ai=mode==='ai'?[{id:1,x:1.73*width(target),z:v.z,v:speed,vx:0}]:[];
   let alerts=0,crashes=0,paid=0;
   for(let j=0;j<1500;j++){
    v.time=j*step;if(mode==='stop'&&j>=300)v.speed=j<900?0:speed;v.z+=v.speed*step;for(let a of ai)a.z+=a.v*step;
    stepEvent(e,v,{ai,crash(){crashes++}},()=>alerts++);if(v.speed===0&&mode==='direct')v.speed=speed;
   }
   assert.equal(alerts,1);assert(e.passed);assert(Math.abs(e.active-e.start-2.4)<.009);assert.equal(crashes,+(mode==='direct'||mode==='ai'));assert.equal(eventPay(e,1),mode==='direct'?0:80);assert.equal(eventPay(e,.5),mode==='direct'?0:40);
   if(crashes)hits++;else safe++;logs++;
  }
 }
 console.log({zone,logs,safe,hits,clearance:zone===2?'no deer':clearance});
}

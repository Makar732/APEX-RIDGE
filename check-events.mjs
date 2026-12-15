import assert from 'node:assert/strict';
import {drawEvent,testEvent,stepEvent,avoid,eventPay,titles} from './src/events.js';
import {useRoute,route,width,point,wrap} from './src/routes.js';
import {random} from './src/kit.js';
import {Heat} from './src/race.js';
import {Vehicle,step} from './src/physics.js';
import {build} from './src/economy.js';
import {format} from './src/fun.js';
import {driver} from './feel-driver.mjs';
const rng=random(35397);let total=0;const counts=Array(6).fill(0);
for(let zone=0;zone<3;zone++){
 useRoute(zone);const L=route.length;
 for(let i=0;i<10000;i++){
 const laps=2+i%4;assert.equal(drawEvent(1,rng),null);let e=drawEvent(laps,rng);if(!e)continue;
 assert(e.target>L+170&&e.target<L*laps-170&&wrap(e.target)<L-170);assert([[0,1,2,5],[0,2,3,5],[4,5]][zone].includes(e.k));counts[e.k]++;total++;
 }
 for(let z=0;z<L;z+=.5)for(let x of [-5,0,5])assert(point(z,x).toArray().every(Number.isFinite));
}
console.log('random',total,'/30000',counts);assert(Math.abs(total-15000)<400);
for(let k=0;k<6;k++){
 const zone=k>>1;useRoute(zone);const L=route.length;
 for(const mode of ['clean','curb','direct','bot','debug']){
  const hitX=[2.6,2.12,1.73,-2.6,0,2.92][k],safe=k===3?2.5:-2.5;
  const v={z:L+100,x:mode==='direct'?hitX:safe,time:0,impacts:0,speed:30},h={contacts:0,ai:[]};let warned=0;
  const e=testEvent(k,v);e.test=mode==='debug';
  if(mode==='bot')h.ai.push({id:1,x:hitX,z:v.z,v:30,vx:0});
  let slow=30;
  for(let i=0;i<1950;i++){
   v.time=i*step;v.z+=v.speed*step;if(i===355&&mode==='curb'){v.impacts++;h.contacts++;v.shield=1}
   if(h.ai.length)h.ai[0].z+=h.ai[0].v*step;
   stepEvent(e,v,h,()=>warned++);
   slow=Math.min(slow,v.speed,h.ai[0]?.v??30);
   if(v.speed<30)v.speed=Math.min(30,v.speed+9*step);
  }
  assert(e.passed,`${k} ${mode}`);assert.equal(warned,1);
  const hit=k!==4&&['direct','bot'].includes(mode);
  assert.equal(e.touched.size,+hit,`${k} ${mode}`);
  if(hit)assert(slow<8);else assert.equal(slow,30);
  if(k===2&&hit)assert(e.fall>0&&e.down===0&&e.x>7);
  assert.equal(eventPay(e,1),mode==='debug'||hit&&mode==='direct'?0:80);
  assert(e.active-e.start>=2.4&&e.active-e.start<2.41);
 }
 const h=new Heat(4,1,true,82019,format(3,5)),v=new Vehicle(),spec=build(4,undefined,zone),drive=driver('ideal',82019,zone);
 h.match(spec);v.laps=3;v.reset(-19);v.x=-2;v.setup=spec;const goals=h.ai.map(a=>a.target);
 const nums=[.12,k%2?.9:.1,.02,.32];let e=h.incident=drawEvent(3,()=>nums.shift());let alerts=0,visits=new Set,react=new Set,warningAt;
 for(let j=0;!v.done&&j<60000;j++){
 let input=drive(v,h);h.input(v,input,step);v.boost=h.boost;if(v.time<.65&&input.gas)input.boost=true;v.tick(input,1);h.tick(v,step);stepEvent(e,v,h,()=>{warningAt=v.z;alerts++});visits.add(Math.floor(wrap(v.z)/10));
 for(let a of h.ai)if(Math.abs(a.z-e.focus)<6&&a.x*e.side<-.52)react.add(a.name)
 }
 assert.equal(e.k,k);assert.equal(alerts,1);assert(warningAt>L&&e.passed);assert(v.done);assert.equal(visits.size,Math.ceil(L/10));assert.deepEqual(h.ai.map(a=>a.target),goals);if(k!==4)assert(react.size>0);
 console.log(titles[k][0],L,'m · 3 laps',v.time.toFixed(2),'warn at',warningAt.toFixed(1),'start delay',(e.active-e.start).toFixed(3),'event m',e.focus.toFixed(1),'AI safe lane',react.size,'bonus',eventPay(e,1));
}

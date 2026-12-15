import assert from 'node:assert/strict';
import {useRoute,route,point,angle,width,height,puddle} from './src/routes.js';
import {orbit} from './src/orbit.js';
import {Heat} from './src/race.js';
import {step} from './src/physics.js';
import {build} from './src/economy.js';
const faults={},moves={feint:0,gamble:0,sprint:0};let shoulder=0;
for(let zone=0;zone<3;zone++){
 useRoute(zone);let minY=99,maxY=0,maxX=0,n=0;
 for(let s=0;s<route.length;s++)for(let i=0;i<16;i++)for(let p of [.055,.86]){
   const yaw=i*Math.PI/8,dist=12.78,cam=orbit(s,yaw,p,dist),origin=point(s,0,.682);
   const dz=Math.max(-9,Math.min(9,-Math.cos(yaw)*dist*Math.cos(p)));
   for(let u of [.25,.5,.75,1]){
    const eye=origin.clone().lerp(cam,u),z=s+dz*u,rel=eye.clone().sub(point(z)),x=rel.x*Math.cos(angle(z))-rel.z*Math.sin(angle(z)),h=eye.y-height(z,x);
    minY=Math.min(minY,h);maxY=Math.max(maxY,h);maxX=Math.max(maxX,Math.abs(x)/width(z));
   }n++;
 }
 console.log('orbit',zone,n,minY,maxY,maxX);assert(minY>.1&&maxY<4.8&&maxX<5.12);
 if(zone===1)assert(puddle(411,0));
 for(let j=0;j<4;j++){
  const heat=new Heat(4,1,true,1780+j);heat.match(build(4,undefined,zone));
  const goals=heat.ai.map(a=>a.target);heat.news=(a,k)=>faults[k]=(faults[k]||0)+1;
  for(let t=0;t<50000&&heat.ai.some(a=>!a.finish);t++){
   heat.bots(step,null);
   for(let a of heat.ai){
    for(const k of ['feint','gamble','sprint'])if(a[k]&&a[k]!==a['prev'+k]){moves[k]++;a['prev'+k]=a[k]}
    if(a.err&&a.fault==='wide'&&a.x+.93>5.12*width(a.z))shoulder++;
   }
  }
  assert.deepEqual(heat.ai.map(a=>a.target),goals);assert(heat.ai.every(a=>a.finish));
 }
}
console.log(faults,moves,'shoulder ticks',shoulder);assert(Object.keys(faults).length===4&&shoulder&&Object.values(moves).every(Boolean));

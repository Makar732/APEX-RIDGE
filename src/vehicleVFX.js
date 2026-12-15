import * as T from 'three';
import {angle,point,delta,ford,width} from './routes.js';
import {ray} from './physics.js';
import {random,clamp} from './kit.js';
import {plumes,ribbons} from './plumes.js';
const {sin,cos,abs,min,max,exp}=Math;
const smoke=[.65,.68,.71],dust=[.46,.29,.135],sand=[.58,.41,.225],rock=[.13,.081,.041],rubber=[.025,.024,.022],mud=[.21,.116,.047],foam=[.87,1.09,1.16],rain=[.27,.47,.81],red=[3.6,.027,.005],fire=[6,1,.06];
// The two lateral signs in the simulation are ordered differently from the meshes.
function rig(view,driver,player){
 const wheels=view.wheels.map(({mount,front})=>({mount,front,side:Math.sign(mount.position.x),
  tire:player?driver.wheels.find(w=>(w.a>0)===front&&w.b*mount.position.x>0):null,
  trail:false,inside:false,cloud:0,grit:0,ripple:0}));
 const lights=[],centers=[new T.Vector3(),new T.Vector3()],nums=[0,0];
 view.model.updateMatrixWorld(true);const inv=view.model.matrixWorld.clone().invert(),v=new T.Vector3();
 view.model.traverse(o=>{if(o.material?.name!=='Brakelight')return;
  if(!lights.includes(o.material))lights.push(o.material);
  const m=inv.clone().multiply(o.matrixWorld),a=o.geometry.attributes.position;
  for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i).applyMatrix4(m);const k=+(v.x>0);centers[k].add(v);nums[k]++}
 });
 const lamps=centers.filter((p,i)=>{if(!nums[i])return false;p.divideScalar(nums[i]);p.z-=.068;return true});
 return {driver,player,wheels,view,lights,lamps,outlets:view.model.userData.outlets||[],last:-1,v:0,gear:0,flare:-1,brake:0,burst:0,wet:false,deep:false,ready:false,sound:0};
}
export function vehicleVFX(group,camera){
 const ripples=Array.from({length:16},()=>({t:-2}));let wave=0;
 function ripple(p,t,power){const a=ripples[wave++%16];a.t=t;a.x=p.x;a.z=p.z;a.y=p.y+.012;a.size=.88+1.24*power}
 const batch=plumes(group),tracks=ribbons(group),r=random(75351),tmp=new T.Vector3(),axis=new T.Vector3();
 const pool=Array.from({length:1120},()=>({end:-1}));let rigs=[],cursor=0,last=-1,cap=0,pull=0,screen=0,salt=0;
 function particle(p,az,side,k,c,d,opacity,life,trail,out,up,g,aspect){
  const b=pool[cursor++%cap],f=sin(az),h=cos(az);
  b.t=last;b.end=last+life;b.life=life;b.x=p.x;b.y=p.y+(k===0?.143:.054);b.z=p.z;b.c=c;b.d=d;b.a=opacity;b.kind=k;
  b.vx=trail*f+side*out*h;b.vy=up;b.vz=trail*h-side*out*f;b.gravity=g;b.seed=r();b.aspect=aspect;
 }
 function spray(w,p,az,v,power,deep,enter,night,detail){
  const water=night?rain:foam,force=power*(deep?1:night?.46:.63);
  const density=detail*(w.front?.72:1);
  if(deep&&density>.25){
   // Thin torn sheets travel outwards with a fraction of the wheel velocity.
   for(let j=0;j<(enter?8:2);j++){
    const u=r();particle(p,az,w.side,5,u<.17?sand:foam,(.26+.46*u)*(.32+.75*power),enter?.38:.24,.18+.25*r(),v*(.51+.34*r()),(2.2+u*4.3)*force,force*(2.15+r()*(enter?5.2:2.9)),15,1.31);
   }
  }
  w.grit+=density*(.45+force*(deep?6:2.7))+(enter?density*(7+power*25):0);
  while(w.grit>=1){w.grit--;const dirty=deep&&r()<.27,h=r(),kick=enter?1.27:1;
   particle(p,az,w.side,dirty?2:1,dirty?mud:water,(.012+.047*r()**2)*(deep?1.19:1),.32+.53*r(),.3+.45*r(),v*(.07+.65*h),(.8+7.5*r())*force*kick,.46+force*kick*(1.9+4.6*h),15,1.08);
  }
  w.cloud+=density*(.42+force*1.4)+(enter?5*density:0);
  while(w.cloud>=1){w.cloud--;const size=(deep?1.47:1.08)*(.68+.68*r());
   particle(p,az,w.side,0,deep&&r()<.2?sand:water,size,(deep?.41:night?.285:.25)*(.56+.44*power),.32+.36*r(),v*(.11+.48*r()),force*(1.3+4.4*r()),.19+force*(1.45+3.35*r()),deep?8:3,1.36);
  }
 }
 function contact(w,a,speed,v,az,slide,power,detail,t,zone,dt,continuous){
  const u=w.mount.position,b=w.tire,side=w.side;
  const x=b?b.wx:a.driver.x+u.z*sin(slide)+u.x*cos(slide),z=b?b.wz:a.driver.z+u.z*cos(slide)-u.x*sin(slide);
  const hit=b||ray(x,z,0),surface=hit.surface,down=!b||b.load>20;
  const inFord=zone===1&&ford(z)&&abs(x)<=7*width(z),entry=inFord&&continuous&&!w.inside;
  w.inside=inFord;
  if(!down){w.trail=false;return 0}
  const wet=inFord||surface==='pool'||surface==='wet'||zone===2&&surface==='kerb';
  const dirt=!wet&&(zone===1||surface==='gravel');
  const skid=b?b.skid:clamp(abs(slide)*3.7+(a.driver.skidding?.65:0)+a.burst*.48);
  const spin=b?abs(b.omega*.384-v):0;
  if(speed<1.35&&spin<3||!wet&&!dirt&&skid<.20&&!a.burst){w.trail=false;return 0}
  const p=point(z,x);p.y=b?b.wy:hit.height;
  const factor=dt*40*detail;
  if(!wet&&!dirt&&skid>.27&&speed>2)tracks.add(w,p,az+(b&&w.front?a.driver.steer:0),t,skid);else w.trail=false;
  if(wet){
   if(inFord)p.y+=.059;
   if(zone===1&&w.ripple<t&&detail>.35){ripple(p,t,power);w.ripple=t+.24}
   spray(w,p,az,v,power,inFord,entry,zone===2,factor);
   return inFord?entry?3:2:1;
  }
  const slip=clamp((skid-.18)*1.22),strength=dirt?clamp(speed/35+slip*.45):max(slip,a.burst*.38);
  const drive=(w.front?.38:1)*factor*strength;
  w.cloud+=drive*(dirt?1.58:2.14);w.grit+=drive*(dirt?2.52:1.28);
  while(w.cloud>=1){w.cloud--;const grit=surface==='gravel';
   const gap=(w.cloud%1)*dt*v;
   tmp.set(p.x-gap*sin(az-slide),p.y+.09*r(),p.z-gap*cos(az-slide));
   particle(tmp,az,side,0,dirt?grit?sand:dust:smoke,(1.51+r()*1.27)*(.8+.31*strength),(.105+.074*strength)*(dirt?1.22:1),.72+.69*r(),v*(.062+.16*r()),.14+r()*(dirt?1.93:1.15),.58+r()*(dirt?1.59:1.22),.24,1.12+.42*r());
  }
  while(w.grit>=1){w.grit--;particle(p,az,side,2,dirt?rock:rubber,(dirt?.021:.012)+r()**2*(dirt?.047:.021),.87,.28+.41*r(),v*(r()*.48-.09),r()*3,.52+strength*r()*(dirt?4:2.18),14,1.1+r())}
  return 0;
 }
 function tick(sim,zone,q,stage,audio){
  const t=sim.time;if(last>=0&&t-last<.021)return;const dt=last<0?.025:min(.05,t-last);last=t;
  const newCap=[340,760,1120][q];if(cap!==newCap){for(const p of pool)p.end=-1;cursor=0;cap=newCap}
  for(const a of rigs){const o=a.driver,me=a.player,v=me?o.speed:o.v,speed=abs(v),slide=me?o.yaw:o.slide;
   if(!Number.isFinite(o.z+o.x+v+slide))continue;
   const dist=me?0:abs(delta(o.z-sim.z));
   const limit=[25,45,65][q],active=me||!o.finish&&dist<limit&&camera.position.distanceToSquared(a.view.group.position)<(limit+12)**2;
   const continuous=a.ready&&active&&abs(o.z-a.s)<4&&abs(o.x-a.x)<2.3;
   const acc=continuous?(speed-a.v)/dt:0;
   if(me)pull+=(clamp((acc-3.1)/6.4)*clamp(speed/6)-pull)*(1-exp(-dt*7));
   const braking=!!(me?o.braking:o.brake);a.night=zone===2;
   if(braking&&acc< -6&&speed>7)a.burst=clamp((-acc-4)*.1);else a.burst=max(0,a.burst-dt*5);
   a.brake+=((braking?1:0)-a.brake)*(1-exp(-dt*(braking?45:18)));
   for(const l of a.lights)l.emissiveIntensity=(a.night?1.24:.92)+5.55*a.brake+1.52*a.burst;
   if(a.view.stop)a.view.stop.color.setHex(0xff180b).multiplyScalar(1.38+4.68*a.brake);
   // AI only supplies velocity: hysteretic shift proxy, never fed back into Heat.
   let gear=me?o.gear:a.gear||1;
   if(!me){const cuts=[0,13,21,29,37,46,100];if(gear<6&&speed>cuts[gear])gear++;else if(gear>1&&speed<cuts[gear-1]-3)gear--}
   if(continuous&&a.outlets.length&&gear===a.gear+1&&a.gear>0&&speed>10&&!braking&&t>a.flare+.38&&(me?o.rpm>4600:acc>1.2))a.flare=t;
   a.gear=gear;a.v=speed;a.s=o.z;a.x=o.x;a.ready=active;
   if(!active)continue;
   if(me&&a.wheels[0].tire!==sim.wheels.find(b=>b.a>0&&b.b*a.wheels[0].side>0)){
    for(const w of a.wheels)w.tire=sim.wheels.find(b=>(b.a>0)===w.front&&w.side*b.b>0);
   }
   if(!continuous)for(const w of a.wheels){w.trail=false;w.cloud=w.grit=0}
   const az=angle(o.z)+slide,power=clamp(speed/30),detail=(me?1:.76*(1-dist/limit))*(q===0?.45:q===1?.81:1);
   let water=0;
   for(const w of a.wheels)water=max(water,contact(w,a,speed,v,az,slide,power,detail,t,zone,dt,continuous));
   if(zone===1&&water&&(!a.wet||water>=2&&!a.deep)&&t>=a.sound){audio.splash(power*(me?1:.58*max(0,1-dist/50)));a.sound=t+.32}
   if(me&&water===3&&!a.deep&&t>=screen){stage.dropsAt=t;stage.water=max(.22,power);stage.splashSeed=++salt*7817;screen=t+1.94}
   a.wet=water>0;a.deep=water>=2;
  }
 }
 function light(a,t){
  if(!a.ready||a.view.far?.visible)return;
  const energy=1-(t-a.flare)/.137;
  if(energy<=0&&a.brake<.035&&!a.night)return;
  const body=a.view.model;body.updateWorldMatrix(true,false);const M=body.matrixWorld;
  axis.set(0,0,-1).transformDirection(M);
  if(a.brake>.035||a.night)for(const p of a.lamps){tmp.copy(p).applyMatrix4(M);
   batch.push(tmp.x,tmp.y,tmp.z,.41+.18*a.brake+.09*a.burst,red,(a.night?.103:.0)+.35*a.brake,3,0,0,0,1.56);
  }
  if(energy<=0)return;
  for(const p of a.outlets){tmp.copy(p).applyMatrix4(M);const len=(.25+.74*energy)*(.86+.14*sin(159*t+p.x*36));
   batch.push(tmp.x,tmp.y,tmp.z,.76,fire,.34*energy,3,0,0,0,1);
   batch.push(tmp.x+axis.x*len*.43,tmp.y+axis.y*len*.43,tmp.z+axis.z*len*.43,.164+.174*energy,fire,min(1,energy*2),4,1-energy,abs(p.x),0,1,axis.x*len,axis.y*len,axis.z*len);
  }
 }
 function draw(t){tracks.draw(t);for(const a of rigs)light(a,t);
  for(const a of ripples){const u=(t-a.t)/.64;if(u>=0&&u<1)batch.push(a.x,a.y,a.z,.27+a.size*u,foam,.41*(1-u),6,u,a.x,0,1)}
  for(let i=0;i<cap;i++){
   const b=pool[i];if(t>=b.end)continue;const u=t-b.t,f=u/b.life,h=u*(b.vy-.5*b.gravity*u);if(h<-.055)continue;
   const cloud=b.kind===0,travel=cloud?(1-exp(-3.9*u))/3.9:u;
   const drift=cloud?.34*u*sin(b.seed*42+u*3):0,x=b.x+b.vx*travel+drift,y=b.y+h,z=b.z+b.vz*travel+.1*u;
   const a=b.a*(cloud?min(1,.25+f*8)*(1-f)**1.61:1-f*f),d=b.d*(cloud?.32+1.25*f:1-.17*f);
   const stretch=b.kind===1?.009:b.kind===5?.042:0;
   batch.push(x,y,z,d,b.c,a,b.kind,f,b.seed,b.seed*6.28+u*(cloud?.8:8),b.aspect,b.vx*stretch,(b.vy-u*b.gravity)*stretch,b.vz*stretch);
  }batch.flush();
 }
 function clear(){for(const a of ripples)a.t=-2;for(const b of pool)b.end=-1;rigs=[];last=-1;screen=cursor=pull=0;batch.flush();tracks.clear()}
 return {bind(sim,view,bots,views){clear();rigs=[rig(view,sim,true),...bots.map((bot,i)=>rig(views[i],bot,false))]},tick,draw,clear,get flash(){return rigs.length?max(0,1-(last-rigs[0].flare)/.137):0},get acceleration(){return pull},get count(){return batch.mesh.geometry.instanceCount},get drivers(){return rigs.length}};
}

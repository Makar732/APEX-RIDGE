import {rockPath,trunkPath,truckPath,overlaps} from './roadMotion.js';
import {stagMotion,touchesStag} from './stagMotion.js';
import {route,width} from './routes.js';
const {abs,max,min,floor}=Math;
export const titles=[['Камнепад','Rockfall'],['Низкий шар','Low balloon'],['Олень','Deer'],['Сухое дерево','Falling tree'],['Салют','Fireworks'],['Грузовик','Truck']];
// z is race progress, never a wrapped coordinate. One immutable draw for the entire race.
export function drawEvent(laps,rng=Math.random){
 if(laps<2||rng()>=.5)return null;
 const roll=rng(),k=[[0,2,5,1],[2,0,5,3],[4,4,5,5]][route.id][min(3,floor(roll*4))],lap=1+floor(rng()*(laps-1));
 const sites=[[319,535,696,1035,1357],[356,472,728,862],[220,406,950,1410,1525]][route.id];
 const target=route.length*lap+sites[floor(rng()*sites.length)];
 return {k,target,focus:target,side:k===3?-1:1};
}
export function testEvent(k,v){const target=v.z+max(30,v.speed*4.05);return {k,target,focus:target,side:k===3?-1:1,test:true}}
export function avoid(e,a,w,want){
 if(!e||e.k===4||e.start==null||e.age>9)return want;
 const d=e.focus-a.z,look=max(39,a.v*2.05);
 if(d>look||d< -17)return want;
 const f=min(1,(look-d)/(look*.56),(d+17)/10);
 const bypass=-(a.id%2?1.52:3.45)*w;
 return want+(min(want*e.side,bypass)*e.side-want)*f;
}
export function stepEvent(e,v,h,cue){
 if(!e||e.end!=null&&v.time-e.end>9)return;
 const d=e.target-v.z;
 if(e.start==null){
 if(!e.test&&(d>max(11,v.speed)*4.05||v.z<route.length))return;
 e.start=v.time;e.touched=new Set();e.clean=true;cue('warning');
 }
 const elapsed=v.time-e.start;
 e.wait=max(0,2.4-elapsed);if(e.wait>0)return;
 if(e.active==null){
   e.active=v.time;
   // Ensure a safe approach even if the car accelerated or braked during the warning.
   const lead=max(21,1.65*v.speed);
   e.target=v.z+min(lead+9,max(lead,d));e.focus=e.target;
 }
 const age=v.time-e.active;e.age=age;
 poseEvent(e,age);
 e.gap=e.focus-v.z;
 if(e.k!==4){
   if(!e.passed)strike(e,v,true,h);
   for(const a of h.ai)if(!a.finish)strike(e,a,false,h);
 }
 if(!e.passed&&e.gap< -7){e.passed=true;e.end=v.time}
}

// The scene and the simulation read the same local positions (metres).
export function poseEvent(e,t){
 const w=width(e.target);e.focus=e.target;e.boxes??=[];e.boxes.length=0;
 const box=(x,z,rx,rz,a=0,circle=false)=>e.boxes.push([x,z,rx,rz,a,circle]);
 switch(e.k){
 case 0:rockPath(e,t,box);break;
 case 1:
   e.x=2.12*w+max(0,1-t)**2*4+.072*Math.sin(2*t);e.y=.22+max(0,1-t)**2*3.8+max(0,t-3.6)**1.45*2.6;
   if(e.y<1.45)box(e.x,0,.46,.43);break;
 case 2:stagMotion(e,t);break;
 case 3:trunkPath(e,t,box);break;
 case 5:truckPath(e,t,box);break;

 }
}
function strike(e,a,player,h){
 const dz=e.focus-a.z;if(abs(dz)>9)return;
 const yaw=player?a.yaw||0:a.slide||0;
 for(const [x,z,rx,rz,turn=0,round=false] of e.boxes){
  const dx=a.x-x;
  if(e.k===2?!touchesStag(dx,dz+z,yaw,rx):!overlaps(dx,dz+z,yaw,rx,rz,turn,round))continue;
  const key=player?-1:a.id,first=!e.touched.has(key),speed=player?a.speed:a.v;
  if(first){
    e.touched.add(key);if(player)e.clean=false;
    if(e.k===2)e.fall??=e.age;
    h.crash?.(player?null:a,null,Math.abs(speed)*680,player,e.k);
  }
  const lateral=rx*abs(Math.cos(turn))+rz*abs(Math.sin(turn));
  const stop=abs(dx)<lateral+.64,forward=dz+z>0;
  // Separate along the chosen response axis using the contact shape itself.
  // A fixed depth would move the car inside a turning cab or out of a rounded corner.
  function separation(side){let lo=0,hi=side?.36:6;
    for(let n=0;n<13;n++){const u=(lo+hi)*.5;
      if(overlaps(dx+(side?Math.sign(dx)*u:0),dz+z+(side?0:u),yaw,rx,rz,turn,round))lo=u;else hi=u;
    }return hi;
  }
  if(!stop&&e.k!==2){
    // Glancing hit: move out along the minimum lateral separation instead of tunnelling.
    a.x+=Math.sign(dx)*separation(true);
  }
  if(first||stop&&forward){
    const cap=e.k===5?5.3:0;
    const after=stop?min(speed,cap):speed*.21;
    if(player){a.speed=after;a.side=(a.side||0)*.25;for(const wheel of a.wheels||[])wheel.omega=after/.384}
    else{a.v=after;a.vx*=.35;a.recover=.36}
    if(stop&&forward&&e.k!==2)a.z-=max(0,separation(false)-.002);
  }
  return;
 }
}
export function eventPay(e,scale){return e?.passed&&e.clean&&!e.test?Math.max(1,floor(80*min(1,scale))):0}

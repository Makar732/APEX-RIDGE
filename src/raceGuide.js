import * as T from 'three';
import {route,point,bend,width,angle,rad} from './routes.js';
import {cornerSpeed} from './physics.js';
const {min,max,abs,floor}=Math;
// A local direction cue, not an autopilot. Angle grows to driver left.
export function note(z,speed,en){
 const horizon=min(71,max(30,speed*2.18));
 for(let d=10;d<horizon;d+=3){
  const r=rad(angle(z+d+15)-angle(z+d));if(abs(r)<.29)continue;
  const turn=r>0?(en?'Left':'Налево'):(en?'Right':'Направо');
  return {at:z+d,txt:turn+(abs(rad(angle(z+d+29)-angle(z+d)))>.74?(en?', tight':', круто'):'')};
 }
}
export function navigatorVoice(){
 let last=-100,next=0,active=false,until=0,caption='';
 const synth=globalThis.speechSynthesis;
 function voice(en){return synth?.getVoices().find(v=>v.localService&&v.lang.toLowerCase().split(/[-_]/)[0]===(en?'en':'ru'))}
 function quiet(){if(active)synth?.cancel();active=false;caption='';until=0}
 function reset(){quiet();next=0;last=-100}
 function update(sim,en,opts){
  if(sim.time>=next&&sim.speed>8&&sim.z>last+18){
   next=sim.time+.18;let n=note(sim.z,sim.speed,en);
   if(n){last=n.at;caption=n.txt;until=sim.time+1.45;next=sim.time+2.75;
    let local=voice(en);if(local&&globalThis.SpeechSynthesisUtterance&&!synth.speaking&&(opts.master??100)>0){
     const u=new SpeechSynthesisUtterance(n.txt);u.voice=local;u.lang=local.lang;u.volume=.75*min(1,(opts.master??100)/100);u.rate=1.03;u.onend=u.onerror=()=>{active=false};active=true;try{synth.speak(u)}catch{active=false}
    }
   }
  }
  return sim.time<until?caption:'';
 }
 return {reset,quiet,update,voice};
}
// One mesh, fixed backing arrays. Sample every four metres in track space.
export function racingLine(scene){
 const N=16,g=new T.BufferGeometry(),pos=new T.BufferAttribute(new Float32Array(N*6*3),3),col=new T.BufferAttribute(new Float32Array(N*6*4),4),indices=[];
 for(let i=0;i<N;i++)for(const k of [0,1,2,0,2,3,3,2,4,3,4,5])indices.push(i*6+k);
 g.setAttribute('position',pos.setUsage(T.DynamicDrawUsage));g.setAttribute('color',col.setUsage(T.DynamicDrawUsage));g.setIndex(indices);
 const m=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,toneMapped:false}));m.material.forceSinglePass=true;m.frustumCulled=false;m.visible=false;m.renderOrder=1;scene.add(m);
 const shape=[[-.55,-.52],[-.55,.19],[0,.93],[0,.15],[.55,.19],[.55,-.52]];
 let prevBase,prevZone,prevCount;
 function draw(v,q,show){m.visible=show;if(!show)return;
  const count=q?N:10,base=floor(v.z/4)*4+4;g.setDrawRange(0,count*12);
  const update=prevBase!==base||prevZone!==route.id||prevCount!==count;
  for(let i=0;i<count;i++){
   const z=base+i*4,d=z-v.z,k=bend(z-5)*48-bend(z+15)*24,x=width(z)*min(1.5,max(-1.5,k));
   const warn=min(1,max(0,(v.speed-cornerSpeed(z)*(v.setup?.corner||1)+1)/6)),alpha=.66*min(1,max(0,(d-2)/6),max(0,(count*4-d)/15));
   for(let j=0;j<6;j++){if(update){const [dx,dz]=shape[j],p=point(z+dz,x+dx,.085);pos.setXYZ(i*6+j,p.x,p.y,p.z)}col.setXYZW(i*6+j,.035+.965*warn,.81-.62*warn,1-.96*warn,alpha)}
  }
  if(update){pos.needsUpdate=true;prevBase=base;prevZone=route.id;prevCount=count}col.needsUpdate=true;
 }
 return {draw};
}

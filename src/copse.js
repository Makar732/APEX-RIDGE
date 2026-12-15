// Forest patches, independent seed stream. This module never creates contacts.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {grid,canvas,tex,TAU,random,clamp} from './kit.js';
import {road,delta,route,angle,wrap,width,clearRoad} from './routes.js';
import {dapple} from './sunbreak.js';
import {rockMaterial,photo} from './surfaces.js';
import {granite,cover} from './underwood.js';
import {needles} from './silva.js';
const {sin,cos,abs,PI}=Math;
const V=(...a)=>new T.Vector3(...a);
// Bark, exposed heartwood and dark fractures in one local atlas.
function cambium(){
 const g=canvas(768,768),r=random(3591);
 g.fillStyle='#5c4835';g.fillRect(0,0,768,768);
 for(let i=0;i<28000;i++){
  const x=r()*515,y=r()*768;g.fillStyle=`hsl(${18+r()*18} ${11+r()*23}% ${9+r()*39}%)`;
  g.fillRect(x,y,1+r()**2*4,r()*71);
 }
 for(let i=0;i<250;i++){
  let x=r()*508,y=r()*768;g.strokeStyle='#2e251daa';g.lineWidth=.8+r()*3;g.beginPath();g.moveTo(x,y);
  for(let j=0;j<8;j++){x+=r()*11-5.5;y+=r()*24;g.lineTo(x,y)}g.stroke();
 }
 for(let j=0;j<112;j++){
  let x=r()*492,y=r()*768;
  for(let i=0;i<43;i++){g.fillStyle=`hsla(${67+r()*22},${19+r()*26}%,${19+r()*30}%,.43)`;g.fillRect(x+r()*17,y+r()*24,1+r()*3,1+r()*3)}
 }
 for(let j=126;j>0;j--){g.fillStyle=`hsl(31 42% ${j>113?24:42+9*sin(j*.72)+r()*9}%)`;g.beginPath();for(let i=0;i<60;i++){let a=i*TAU/60,d=j*(.966+.025*sin(a*4)+.019*r());g.lineTo(640+cos(a)*d,130+sin(a)*d)}g.fill()}
 for(let j=0;j<6;j++){let a=j*2.43;g.strokeStyle='#322012';g.lineWidth=1+r()*3;g.beginPath();g.moveTo(640+110*cos(a),130+110*sin(a));g.lineTo(640+66*cos(a+.04),130+66*sin(a+.04));g.lineTo(640+21*cos(a),130+21*sin(a));g.stroke()}
 g.globalAlpha=.78;g.drawImage(photo('pinBole').image,0,0,510,768);g.globalAlpha=1;return tex(g);
}
// Local axis is +Y, including for logs (rotated onto the surveyed ground later).
function snag(kind){
 const log=kind<2,stub=kind===2,r=random(891+kind),all=[];
 function sweep(a,b,rad,end,n,steps,breakage=0){
  let D=b.clone().sub(a).normalize(),U=V().crossVectors(D,abs(D.z)<.94?V(0,0,1):V(1,0,0)).normalize(),W=V().crossVectors(D,U);
  const points=(u,v)=>{
   const phi=u*TAU,R=(rad+(end-rad)*v)*(1+.1*sin(3*phi+v)+.07*cos(phi*5-v)+.29*Math.exp(-12*v));
   return a.clone().lerp(b,v).addScaledVector(U,R*cos(phi)+rad*.22*sin(PI*v)).addScaledVector(W,R*sin(phi)).addScaledVector(D,breakage*v**9*(.52*sin(3*phi)+.22*cos(7*phi)));
  };
  all.push(grid(n,steps,(u,v)=>[...points(u,v).toArray(),.012+.621*u,.01+.971*v]));
  if(n>3)for(let side of [0,1])all.push(grid(n,1,(u,v)=>[...points(u,side).lerp(side?b:a,v).toArray(),(640+114*cos(u*TAU)*(1-v))/768,1-(130+114*sin(u*TAU)*(1-v))/768],!side));
 }
 const R=log?.26:stub?.31:.16;
 sweep(V(),V(0,1,0),R,R*(stub?.84:log?.69:.25),12,5,stub?.095:log?.016:.06);
 for(let j=0;j<(stub?7:log?9:14);j++){
  let a=j*2.4+r()*.6,v=stub?.48*r():.12+.82*r(),len=stub?.55+r()*.44:.29+r()*(log?.76:1.05);
  let B=V(len*cos(a),stub?-.035:v+.025+.13*r(),len*sin(a)),A=V(0,v,0),M=A.clone().lerp(B,.63);M.y+=stub?.05:-.04;
  sweep(A,M,stub?.138:log?.066:.037,stub?.083:.029,stub?5:3,2);sweep(M,B,stub?.084:.031,.011,3,1);
  if(j%2===1)sweep(M,V(.86*len*cos(a+.41),B.y+.05,.86*len*sin(a+.41)),.024,.005,3,1);
 }
 return mergeGeometries(all);
}
function juvenile(k){
 const a=[],r=random(81+k);
 for(let j=0;j<(k?32:26);j++){
  const t=j/(k?32:26),h=.164+.78*t,d=(.33+.19*r())*(1-t)**(k?.81:.5),phi=j*2.399+r()*.64;
  for(let side=0;side<2;side++)a.push(grid(2,1,(u,v)=>{
   const w=(v-.5)*d*(.91-.09*u),dx=d*u,dz=side?.65*w+.26*sin(j*17)*dx:w;
   return [cos(phi)*dx-sin(phi)*dz,h+dx*((k?-.135:.096)+.14*cos(j*6.63))+.29*u*(u-.64)*d+(side?.58*w:.19*w),sin(phi)*dx+cos(phi)*dz,u,v];
  }));
 }
 return mergeGeometries(a);
}
export function woodland(root,sites,terrain){
 const r=random(138312),pools=[],tmp=new T.Object3D(),L=route.length;
 const mat=new T.MeshStandardMaterial({map:cambium(),roughness:.94,side:T.DoubleSide});mat.bumpMap=mat.map;mat.bumpScale=.032;
 const stone=rockMaterial();
 function bank(label,geo,material,reach){let b={label,geo,material,reach,items:[]};pools.push(b);return b}
 const logs=['fallenFir','fallenPine','stump','snag'].map((n,i)=>bank(n,snag(i),mat,i===3?109:79));
 const rock=bank('outcrop',granite(4),stone,126),block=bank('slab',granite(3),stone,105),chip=bank('scree',granite(0),stone,51);
 const poles=bank('saplingWood',grid(5,4,(u,v)=>[.024*(1-.91*v)*cos(u*TAU),v*.92,-.024*(1-.91*v)*sin(u*TAU),u*.45,v]),mat,82);
 const young=[0,1].map(k=>bank(k?'saplingFir':'saplingPine',juvenile(k),new T.MeshLambertMaterial({map:needles(k),alphaTest:.265,side:T.DoubleSide,color:0x8e9b82}),82));
 const ground=(s,w)=>terrain(s,w,1),at=(s,w,h=0)=>road(s,w,ground(s,w)+h);
 const safe=(s,w)=>!(s<85&&w>0||s>387&&s<431||abs(w)<6.12);
 function place(b,s,w,p,scale,q,color=0xffffff){
  if(!safe(wrap(s),w))return;
  tmp.position.copy(p);tmp.scale.copy(scale);tmp.quaternion.copy(q);tmp.updateMatrix();
  b.items.push({s:wrap(s),p,m:tmp.matrix.clone(),c:new T.Color(color).multiplyScalar(.74+.47*r())});
 }
 const yaw=a=>new T.Quaternion().setFromAxisAngle(V(0,1,0),a);
 // Use genuine gaps under mature trees. Logs follow the actual longitudinal
 // grade between endpoints. Keep the first return, rails and ford clear.
 const bins=Array.from({length:Math.ceil(L/8)},()=>[]);
 for(const site of sites)bins[Math.floor(site.s/8)].push(site);
 function nearest(s,w){const b=Math.floor(wrap(s)/8);let d=99;
  for(let j=-1;j<=1;j++)for(const t of bins[(b+j+bins.length)%bins.length])d=Math.min(d,Math.hypot(delta(t.s-s),width(s)*(t.w-w)));return d;
 }
 for(let j=0;j<L/4;j++){
  let s=wrap(4*j+r()*3),side=r()<.5?1:-1,w=side*(6.95+r()*2.37),d=cover(s,w);
  if(!safe(s,w)||nearest(s,w)<.77||!clearRoad(at(s,w),.26))continue;
  if(d<.47||r()<.29){
   const len=2.55+r()*3.39,end=wrap(s+len),W=w+side*(r()-.29)*1.4,A=at(s,w,.15),B=at(end,W,.12),D=B.clone().sub(A),mid=(w+W)/2;
   if(safe(end,W)&&nearest(s+len*.5,mid)>.5&&nearest(end,W)>.42&&Math.abs(ground(s+len*.5,mid)-.5*(ground(s,w)+ground(end,W)))<.26&&clearRoad(B,.27)){
    let size=.72+r()*.59;place(logs[j%2],s,w,A,V(size,D.length(),size),new T.Quaternion().setFromUnitVectors(V(0,1,0),D.normalize()));
   }
  }else{let dead=r()<.24&&abs(w)>7.9,sc=.7+r()*.83;
   place(logs[dead?3:2],s,w,at(s,w,-.08),V(sc,dead?3+r()*4:.43+r()*.61,sc),yaw(r()*TAU));}
 }
 // The exposed banks follow relief and local rock strike, not a line of boulders.
 for(let j=0;j<182;j++){
  let s=wrap(j*L/182+1.8*r()),side=sin(s*.072)+.6*cos(s*.183)>0?1:-1,w=side*(8.15+r()*3.3);
  if(!safe(s,w))continue;
  const slope=ground(s,w+side)-ground(s,w-side),aspect=angle(s)+.23*sin(s*.11);
  if(slope<.16&&cover(s,w)>.25)continue;
  let height=.76+Math.min(2.32,Math.max(0,slope)*1.74)+r()*.61;
  for(let n=0;n<4;n++){
   const S=wrap(s+1.23*n),W=w+side*(r()-.5),size=.67+r()*.75;
   if(!clearRoad(at(S,W),size))continue;
   const k=height*(.42+.62*r());place(n%2?block:rock,S,W,at(S,W,k*.18),V(size,k,1.21+.84*r()),yaw(aspect+.21*r()),0xcbc3b2);
  }
  for(let n=0;n<19;n++){
   const S=wrap(s+r()*6),a=r(),W=side*(6.24+a*(abs(w)-6.24)),size=.044+.42*a*a*r();
   if(!clearRoad(at(S,W),size))continue;
   place(chip,S,W,at(S,W,size*.12),V(size,size*(.46+r()),size*1.47),yaw(aspect+r()*1.2),0xc4bcaf);
  }
 }
 // Cut buried logs from the candidate list, not from the road mesh.
 const ribs=rock.items.concat(block.items);
 for(const item of logs.slice(0,2))item.items=item.items.filter(({p,m})=>{
  for(let t=0;t<=1;t+=.25){let x=p.x+m.elements[4]*t,z=p.z+m.elements[6]*t;
   if(ribs.some(({p:q})=>(q.x-x)**2+(q.z-z)**2<1.73))return false;
  }return true;
 });
 // Regeneration clusters at canopy edges, never a continuous hedge.
 for(const {s,w,kind} of sites){
  if(abs(w)>12||r()>.52||cover(s,w)<.32)continue;
  for(let i=0;i<3;i++){
   const z=wrap(s+r()*4.3-2.15),x=Math.sign(w)*(6.88+r()*3.49),a=nearest(z,x);
   if(a<.86||a>4.35||!safe(z,x)||!clearRoad(at(z,x),.31))continue;
   const h=1.+r()**1.3*2.72,u=Math.min(h*(.71+.28*r()),(abs(x)-5.97)*1.78);
   const j=young[(kind+i)%2];place(j,z,x,at(z,x,-.09),V(u,h,u),yaw(TAU*r()),0xf5edcc);
   poles.items.push({...j.items.at(-1),c:new T.Color(0x978270)});
  }
 }
 for(const b of pools){
  const m=b.material;if(!m.userData.sunbreak)dapple(m,m.alphaTest?4:0);
  const o=b.obj=new T.InstancedMesh(b.geo,m,b.items.length);o.name='EO:'+b.label;o.receiveShadow=true;o.frustumCulled=false;
  o.instanceMatrix.setUsage(T.DynamicDrawUsage);root.add(o);
 }
 // One draw per species, irrespective of how many clusters are on a bank.
 return (s,q)=>{
  for(const b of pools){const o=b.obj,R=b.reach*[.59,1,1.26][q];let n=0;
   for(let i=0;i<b.items.length;i++){
    const item=b.items[i],d=abs(delta(s-item.s));if(d>=R||!q&&i%3===1)continue;
    const f=clamp((R-d)/(.24*R));tmp.matrix.copy(item.m);if(f<1)tmp.matrix.scale(tmp.scale.setScalar(f*f*(3-2*f)));
    o.setMatrixAt(n,tmp.matrix);o.setColorAt(n++,item.c);
   }
   o.visible=n>0;o.count=n;if(n)o.instanceColor.needsUpdate=o.instanceMatrix.needsUpdate=true;
  }
 };
}

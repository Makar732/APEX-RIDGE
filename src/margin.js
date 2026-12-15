import * as T from 'three';
import {random,TAU} from './kit.js';
import {route,road,onDeck,inTunnel,wrap,delta} from './routes.js';
import {lightPass} from './alpine.js';
import {dapple} from './sunbreak.js';
const {sin,cos,abs}=Math;
// A whole bent tuft is a single instance. Independent stream, no changes to scenery seeds.
function sedge(forest){
 const rng=random(482),pos=[],rgb=[],idx=[];
 for(let n=0;n<(forest?22:19);n++){
  const a=n*2.4,h=.13+(forest?.49:.43)*rng(),bend=.083+.235*rng(),w=.003+(forest?.012:.009)*rng(),x=cos(a)*.071,z=sin(a)*.071;
  const c=new T.Color((forest?[0x81943e,0x596429,0xa8ad54,0x98905a]:[0x978440,0x978840,0xb89b5d,0xc5a669])[n%4]);
  const k=pos.length/3;
  if(forest&&n%4===0)c.lerp(new T.Color(0xb89e58),.63);
  for(const [t,f] of [[0,-1],[0,1],[.6,-.63],[.6,.63],[1,0]]){
   pos.push(x+cos(a)*bend*t*t+sin(a)*f*w,h*t*(1+.26*t-.29*t*t)-bend*.38*t**4,z+sin(a)*bend*t*t-cos(a)*f*w);
   rgb.push(...c.clone().multiplyScalar(.23+1.22*t).toArray());
  }idx.push(k,k+1,k+2,k+2,k+1,k+3,k+2,k+3,k+4);
 }
 if(forest){ // Folded wood-sorrel rosettes between the blades.
  for(let i=0;i<7;i++){
   const a=i*2.4,L=.078+.096*rng(),h=.07+.1*rng(),k=pos.length/3;
   for(const [t,w] of [[0,0],[.69,-.038],[.58,0],[.69,.038],[1,0]]){
    pos.push(L*t*cos(a)-sin(a)*w,h*t*(1.62-.71*t)+abs(w)*.35,L*t*sin(a)+cos(a)*w);
    rgb.push(...new T.Color(0x6d8e39).multiplyScalar(.34+t).toArray());
   }idx.push(k,k+1,k+2,k,k+2,k+3,k+1,k+4,k+2,k+2,k+4,k+3);
  }
 }return geometry(pos,rgb,idx);
}
// Small groups of shale, curled leaves and a fork of fallen wood. No colliders.
function scatter(forest,seed=610){
 const p=[],c=[],i=[],rng=random(seed);
 function v(x,y,z,tint,f){p.push(x,y,z);c.push(...new T.Color(tint).multiplyScalar(f).toArray());return p.length/3-1}
 for(let n=0;n<(forest?13:11);n++){
  const x=rng()*.42-.21,z=rng()*.78-.39,r=.021+.085*rng()**3,tint=[0x82796a,0x918373,0x595247,0x756754][n%4],k=v(x+.21*r,r*.69,z,tint,1.11);
  for(let j=0;j<5;j++){let a=j*TAU/5;v(x+r*sin(a),-.014,z+.82*r*cos(a),tint,.42+.4*rng());i.push(k,k+j+1,k+(j+1)%5+1)}
 }
 for(let n=0;n<(forest?10:5);n++){
  const x=rng()*.54-.27,z=rng()-.5,w=.011+.023*rng(),a=n*2.4,tint=[0x936027,0x87471f,0x856d31,0x564022,0x9e8338][n%5];
  const k=p.length/3;for(const [u,b,y] of [[-2,0,.3],[0,-1,.15],[0,0,.57],[0,1,.25],[1.72,0,.75]])v(x+w*(u*cos(a)-b*sin(a)),.013+w*y,z+w*(u*sin(a)+b*cos(a)),tint,.6+y);
  i.push(k,k+1,k+2,k,k+2,k+3,k+1,k+4,k+2,k+2,k+4,k+3);
 }
 if(forest)for(let j=0;j<2;j++){
  const k=p.length/3;for(let t=0;t<3;t++)for(let a=0;a<3;a++){
   let r=.015-.004*t;v(.06+(j?-.081:.045)*t+r*cos(a*TAU/3),.023+.009*t+r*sin(a*TAU/3),-.14+t*(j?.069:.185),0x735134,a===1?1.08:.57);
   if(t>0){let l=k+t*3+a,h=k+t*3+(a+1)%3;i.push(l,h,l-3,h,h-3,l-3)}
  }
 }return geometry(p,c,i)
}
function geometry(p,c,i){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(i);g.computeVertexNormals();return g}
export function margin(root,type,terrain){
 if(type===2)return ()=>{};
 const forest=type===1,groups=[],tmp=new T.Object3D(),rng=random(72192),grass=sedge(forest),L=route.length;
 const m=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true});
 const range={value:36};m.onBeforeCompile=sh=>{
  sh.uniforms.fringeRange=range;
  sh.vertexShader='uniform float fringeRange;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   float viewD=distance(cameraPosition,instanceMatrix[3].xyz);
   float seed=dot(instanceMatrix[3].xz,vec2(7.1,2.3));
   transformed.xz+=transformed.y*vec2(.31*sin(seed),.23*cos(seed+position.x*15.));
   transformed.y*=.93+.32*sin(seed+position.z*11.);
   transformed*=1.-smoothstep(fringeRange*.66,fringeRange,viewD);`);
 };if(forest)dapple(m,4);else lightPass(m);
 function place(g,sites,z){if(!sites.length)return;const mesh=new T.InstancedMesh(g,m,sites.length);
  sites.forEach(([s,x,y,rot,w,h,d,tint],j)=>{tmp.position.copy(road(s,x,y));tmp.rotation.set(0,rot,0);tmp.scale.set(w,h,d);tmp.updateMatrix();mesh.setMatrixAt(j,tmp.matrix);mesh.setColorAt(j,new T.Color(tint,tint,tint))});mesh.computeBoundingSphere();root.add(mesh);groups.push([z,mesh]);
 }
 for(let start=0;start<L;start+=32){let blades=[];
  for(let j=0;j<31;j++){
   const side=rng()>.5?1:-1,at=start+rng()*32;
   if(at>=L||side>0&&at<81||sin(at*.247+side*2)+.52*cos(at*.78)<-.58)continue;
   const x=side*(5.49+rng()**1.7*(forest?2.48:1.57)),h=.64+rng()*.83;
   for(let k=0;k<6;k++){
    const s=wrap(at+2.4*rng()),w=x+side*.42*(rng()-.5);
    if(onDeck(s)||inTunnel(s)||forest&&s>388&&s<428)continue;
    const a=.43+rng()*(forest?1.01:.77);
    blades.push([s,w,terrain(s,w,type)-.008,rng()*TAU,a,h*a*(abs(w)<5.71?.61:1),a,.74+.62*rng()]);
   }
  }place(grass,blades,start+16);
 }
 const debris=forest?[scatter(true),scatter(true,913),scatter(true,7044)]:[scatter(false),scatter(false,118),scatter(false,299)],roll=random(8735);
 for(let start=0;start<L;start+=32){const patches=[];
  for(let j=0;j<36;j++){
   const side=roll()<.5?1:-1,s=start+roll()*32;
   if(s>=L||inTunnel(s)||onDeck(s)||forest&&s>387&&s<430||side>0&&s<80)continue;
   const w=side*(forest?4.18+.26*sin(.3*s)+roll()**.74*1.58:4.94+.103*sin(.42*s)+roll()*.99),b=roll();
   patches.push([s,w,.008,roll()*TAU,.43+.86*b,.52+b*.76,.58+roll()*.77,.67+roll()*.6]);
  }place(debris[(start/32)%debris.length],patches,start+16);
 }
 return(s,q)=>{range.value=[18,34,46][q];for(const [z,g] of groups){g.visible=abs(delta(z-s))<range.value+20;g.count=Math.ceil(g.instanceMatrix.count*(q===2?1:q?.78:.32))}};
}

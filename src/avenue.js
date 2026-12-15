// Neon City: planted storm-water beds behind the barriers. No scene lights or collisions.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {TAU,random,grid,clamp} from './kit.js';
import {route,delta,road,angle,bend,onDeck,inTunnel,clearRoad,align} from './routes.js';
import {photo} from './surfaces.js';
import {fan,granite,lamina} from './underwood.js';
const {sin,cos,abs}=Math;
function dye(g,hex,gradient=0){
 const p=g.attributes.position,c=new T.Color(hex),a=[];
 for(let i=0;i<p.count;i++)a.push(...c.clone().multiplyScalar(clamp(1+gradient*p.getY(i),.38,1.65)).toArray());
 g.setAttribute('color',new T.Float32BufferAttribute(a,3));return g;
}
function bed(){
 const parts=[];
 const slab=(x,y,z,w,h,d,c)=>parts.push(dye(new T.BoxGeometry(w,h,d),c).translate(x,y,z));
 slab(0,.13,0,1.54,.46,4.56,0x556072);
 slab(0,.415,0,1.52,.11,4.53,0x34313c);
 for(let a of [-1,1]){
  slab(a*.76,.45,0,.13,.21,4.62,0xc0bbad);
  slab(0,.45,2.26*a,1.41,.21,.11,0xc0bbad);
  for(let j=-1;j<=1;j++)slab(.78*a,.19,1.45*j,.045,.21,1.32,0x909495);
 }return mergeGeometries(parts);
}
// Two pruning habits: spreading street maple and columnar hornbeam.
function streetTree(column){
 const wood=[],leaves=[],fine=[],r=random(521+column);
 const trunk=y=>new T.Vector3(.13*sin(1.25*y)*y/5,y,.16*cos(y*.88)*y/5);
 function branch(a,b,R,end,n){
  let axis=b.clone().sub(a).normalize(),u=axis.clone().cross(new T.Vector3(0,0,1)).normalize(),w=axis.clone().cross(u);
  wood.push(grid(n,n<5?1:2,(t,h)=>{let rad=(R+(end-R)*h)*(1+.115*sin(3*t*TAU+h));return [...a.clone().lerp(b,h).addScaledVector(u,rad*cos(t*TAU)+.029*sin(Math.PI*h)).addScaledVector(w,rad*sin(t*TAU)).toArray(),t,h]}));
 }
 branch(trunk(0),trunk(2.1),.177,.101,7);branch(trunk(2.1),trunk(4.95),.109,.021,5);
 for(let j=0;j<12;j++){
  const a=j*2.4+.56*r(),h=1.62+j*.253,span=(column?.62:1.24)*(.68+r()*.54)*(1-.62*(j/12)**3),A=trunk(h),B=new T.Vector3(span*cos(a),h+.97+r()*.64,span*sin(a));
  branch(A,B,.061,.012,4);
  for(let n=0;n<3;n++){
   const phi=a+1.73*n,wide=(column?1.67:2.31)*(.88+r()*.32),length=(column?2.82:1.89)*(.82+r()*.28);
   const packet=grid(2,2,(u,v)=>{const x=(u-.5)*wide,z=.56*sin(u*Math.PI)*sin(v*Math.PI)+.43*(v-.5)+.24*cos(4*v+j);
    return [B.x+x*cos(phi)-z*sin(phi),B.y+(v-.45)*length-.38*x*x,B.z+x*sin(phi)+z*cos(phi),u,v]});
   (n===2?fine:leaves).push(dye(packet,0xffffff,.13));
  }
 }
 return [wood,leaves,fine].map(x=>mergeGeometries(x));
}
export function avenue(root){
 const pools=[],r=random(39215),tmp=new T.Object3D(),obj=new T.Object3D();
 function layer(label,g,m,range){const l={label,g,m,range,items:[]};pools.push(l);return l}
 const solid=new T.MeshStandardMaterial({map:photo('concrete',true),vertexColors:true,roughness:.55,side:T.DoubleSide});
 const wood=new T.MeshLambertMaterial({map:photo('white',true),side:T.DoubleSide});
 const foliage=new T.MeshLambertMaterial({map:photo('scrub'),alphaTest:.245,vertexColors:true,side:T.DoubleSide});
 const rim=layer('bed',bed(),solid,141),stones=layer('basalt',dye(granite(0),0xcac4ba),solid,71);
 const shrubs=layer('privet',fan('thicket'),new T.MeshLambertMaterial({map:lamina(false),alphaTest:.29,side:T.DoubleSide}),85);
 const grass=layer('reed',fan('g'),new T.MeshLambertMaterial({map:photo('tuft'),alphaTest:.25,side:T.DoubleSide}),57);
 // Expand the dark end of the leaf atlas before the existing night material is lit.
 for(const material of [foliage,shrubs.m,grass.m])material.onBeforeCompile=sh=>{
  sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    diffuseColor.rgb=pow(max(diffuseColor.rgb,vec3(0.)),vec3(.65,.68,.61))*vec3(1.19,1.36,1.19);`);
 };
 const trees=[0,1].map(k=>streetTree(k).map((g,j)=>layer(['stem','crown','twigs'][j]+k,g,j?foliage:wood,j===2?66:141)));
 function place(pool,x,y,z,w,h,d,a,tint){
  obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.set(0,a,0);obj.updateMatrix();
  pool.items.push({s:tmp.userData.at,m:tmp.matrix.clone().multiply(obj.matrix),c:new T.Color(tint)});
 }
 for(let side of [-1,1])for(let i=0;i*8<route.length;i++){
  const s=i*8+(side>0?4:1.5),district=sin(s*.024+side*.91);
  if(s<37||s>route.length-16||s<79&&side>0||abs(s-101)<7||r()<(district>.26?.15:.36))continue;
  if([-8,0,8].some(d=>inTunnel(s+d)||onDeck(s+d)))continue;
  const w=side*(8.7+.52*cos(s*.035+side));
  if(!clearRoad(road(s,w),1.31)||abs(bend(s))>.055)continue;
  tmp.userData.at=s;align(tmp,s,w,.083);tmp.updateMatrix();
  place(rim,0,0,0,1,1,1,0,0xffffff);
  const k=(Math.floor(s/94)+(side>0?1:0))%2;
  const tree=i%4!==1&&abs(bend(s))<.043&&abs((s-21+26)%26-0)>2.2&&((s-21)%26)<23.8;
  if(tree){
   let a=r()*TAU,h=.86+r()*.49,span=.79+.31*r(),c=side>0?0xdaefad:0xb8ead6;
   for(const l of trees[k])place(l,0,.42,0,span,h,span,a,l.m===wood?0xa48e89:c);
  }
  for(let j=0;j<6;j++){
   let z=-1.81+.72*j,x=(r()-.5)*.67,scale=.57+r()*.41;
   if(!tree||abs(z)>.6)place(shrubs,x,.39,z,.98,scale*1.36,1.07,TAU*r(),i%3?0xe3fcc6:0xffb497);
   place(grass,-x,.43,z+.13,.73,.48+.6*r(),.83,r()*TAU,0xd4dfb6);
   let b=.085+.19*r();place(stones,-side*(.43+.12*sin(i+j*7)),.49,z+.12*cos(i*6+j*9),b,b*(1.3+.63*cos(i*2+j)),b*1.32,r()*TAU,0xd9d6ce);
  }
 }
 for(const l of pools){let m=l.mesh=new T.InstancedMesh(l.g,l.m,l.items.length);m.name='Ave:'+l.label;m.receiveShadow=true;m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage);root.add(m)}
 // Continuous near-detail transition; a single batch for each part across all blocks.
 return(s,q)=>{for(const l of pools){let n=0,R=l.range*[.71,1,1.2][q],m=l.mesh;
  for(const item of l.items){const d=abs(delta(item.s-s));if(d>=R)continue;
   let a=clamp((R-d)/(.22*R));obj.matrix.copy(item.m);if(a<1){
    const f=a*a*(3-2*a);obj.matrix.scale(obj.scale.setScalar(f));
    if(l.range===141&&l!==rim)obj.matrix.elements[13]-=.42*(1-f);
   }
   m.setMatrixAt(n,obj.matrix);m.setColorAt(n++,item.c);
  }m.count=n;m.visible=n>0;if(n)m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true;
 }};
}

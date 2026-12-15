import * as T from 'three';
import {grid,add,mat,batch,random,clamp} from './kit.js';
import {road,route} from './routes.js';
import {photo,rockMaterial,boulder} from './surfaces.js';
import {noise} from './sky.js';
const {sin,cos,PI,abs,max,min}=Math;
// Concrete lining uses arc length along the vault. The cut face instead uses
// local elevation and lateral distance, never distance along the road.
export function portal(root,path){
 const [a,b]=route.tunnel,r=random(757),group=new T.Group();root.add(group);
 const concrete=photo('concrete',true),rock=rockMaterial(false,true);rock.vertexColors=true;
 const rim=mat(0xa7a398,.89,0,{map:concrete,bumpMap:concrete,bumpScale:.051,vertexColors:true,envMapIntensity:.53});
 const lining=mat(0x80838a,.84,0,{map:concrete,bumpMap:concrete,bumpScale:.036,vertexColors:true,envMapIntensity:.17});
 const dark=mat(0x373939,.76,.19),trim=mat(0x887962,.52,.23),amber=mat(0xe8aa57,.44,.08,{emissive:0xff9b42,emissiveIntensity:1.08});
 const light=mat(0xffefca,.32,.1,{emissive:0xffe6ba,emissiveIntensity:3.65});
 const arc=[0];for(let i=1;i<path.length;i++)arc.push(arc[i-1]+Math.hypot(...path[i].map((v,k)=>v-path[i-1][k])));
 const last=path.length-1;
 function sheet(n,m,material,fn,flip=false){const colors=[];const g=grid(n,m,(u,v,i,j)=>{
  const [s,w,h,U,V,c=1]=fn(u,v,i,j);colors.push(...(typeof c==='number'?[c,c,c]:c));return [...road(s,w,h).toArray(),U,V];
 },flip);if(material.vertexColors)g.setAttribute('color',new T.Float32BufferAttribute(colors,3));return add(group,g,material)}
 // Light pools between the paired fixtures, warm wall wash and a dark plinth.
 lining.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.067,.071,.078),.58);
  float s=vMapUv.y*3.2, k=vMapUv.x*3.2;
  float wall=min(k,${arc[last].toFixed(3)}-k);
  float lamp=.22+.78*pow(.5+.5*cos(1.5707963*s),2.);
  float strip=exp(-abs(wall-2.91)*1.61);
  float pool=exp(-abs(wall-9.73)*.88)*lamp;
  totalEmissiveRadiance+=diffuseColor.rgb*(vec3(.39,.41,.44)*lamp+vec3(2.2,1.13,.41)*strip+vec3(2.6,2.36,2.04)*pool);
  diffuseColor.rgb*=.74+.26*smoothstep(.004,.014,abs(fract(s*.25+.5)-.5));`)};
 sheet(last,b-a,lining,(u,v,i,j)=>{const [w,h]=path[i],d=min(j,b-a-j);return [a+j,w,h,arc[i]/3.2,j/3.2,(.78+.47*Math.exp(-d*.18))*(i===0||i===last?.42:1)]});
 for(let s=a;s<b-.4;s+=8)sheet(last,1,dark,(u,v,i)=>[s+v*.17,path[i][0]*.989,path[i][1]*.988,u,v]);
 for(const sign of [-1,1]){
  for(const [w,h,H,m] of [[6.35,.02,.93,dark],[6.33,.93,1.03,trim],[6.31,2.36,2.58,dark],[6.29,2.43,2.49,amber]])sheet(1,b-a,m,(u,v)=>[a+(b-a)*v,sign*w,h+(H-h)*u,u,v]);
  for(let s=a+.35;s<b-1;s+=4){const end=min(s+2.44,b-.19);
   for(const [width,y,m] of [[.42,6.47,dark],[.185,6.424,light]])sheet(1,2,m,(u,v)=>[s+(end-s)*v,sign*(2.19+(u-.5)*width),y-.082*(u-.5),u,v]);
   sheet(1,1,light,(u,v)=>[s+v*.2,sign*6.26,1.22+u*.38,u,v]);
  }
 }
 // A stepped reveal, recessed seal, and individual voussoirs. The original
 // clear opening is the innermost profile of both ends.
 const data=(i,e)=>{const [w,h]=path[i];return [w*(1+e/6.52),h+max(0,h-3.42)*e/3.62]};
 for(const [s,dir] of [[a,-1],[b,1]]){
  for(const [d0,e0,d1,e1,m] of [[0,0,.92,0,rim],[.92,0,1.02,.12,rim],[1.02,.12,1.02,.21,dark],[1.02,.21,1.04,.254,amber],[1.04,.254,1.04,.35,dark],[1.04,.35,1.04,1.29,rim],[1.04,1.29,.84,1.42,rim],[.84,1.42,-.45,1.42,dark]]){
   sheet(last,1,m,(u,v,i)=>{const [w,h]=data(i,v?e1:e0);return [s+dir*(v?d1:d0),w,h,arc[i]*.38,(v?d1+e1:d0+e0)*.38,.8+.14*v]});
  }
  for(let i=0;i<last;i+=Math.max(1,Math.round(last/11))){
   const i2=Math.min(last,i+Math.max(1,Math.round(last/11))),tone=.79+.29*r();
   sheet(1,1,rim,(u,v)=>{const p=data(i,.36+.91*v),q=data(i2,.36+.91*v),t=.045+.91*u;
    const w=p[0]+t*(q[0]-p[0]),h=p[1]+t*(q[1]-p[1]);return [s+dir*1.065,w,h,w*.33,h*.33,tone*(.83+.17*v)]});
  }
 }
 // Joined, irregular rock envelope. Identical boundary samples on the end
 // faces and above the bore keep the skyline watertight even at oblique angles.
 const N=68;
 function rockPoint(t,s){const p=PI*t,x=-cos(p),y=sin(p),f=noise(x*3,s*.043),z=noise(15*x,s*.23),g=noise(x*33,s*.42);
  const w=x*(16.8+4.6*f+2.1*z+2.6*Math.sin(p*2+1.2)),h=-4.5+y*(17.7+6.1*f+2.3*z+.9*g+2.24*x);return [w,h]}
 function tint(w,h,s){const m=noise(w*.41+h*.02,s*.23+h*.32),f=.66+.38*noise(w*.24,s*.21+h*.55)+.19*m;return [f*(1-.31*m),f*(.94-.07*m),f*(.88-.22*m)]}
 sheet(N,45,rock,(u,v)=>{const s=a+(b-a)*v,[w,h]=rockPoint(u,s);return [s,w,h,u*8.7,s*.133,tint(w,h,s)]},true);
 for(const [s,dir] of [[a,-1],[b,1]]){
  // Match the arch even along its straight jambs, then fracture the cliff in courses.
  sheet(N,31,rock,(u,v)=>{
   const k=u*last,i=min(last-1,Math.floor(k)),l=k-i,p=data(i,1.34),q=data(i+1,1.34),[W,H]=rockPoint(u,s);
   const w=(p[0]+(q[0]-p[0])*l)*(1-v)+W*v,h=(p[1]+(q[1]-p[1])*l)*(1-v)+H*v;
   const f=noise(w*.32,(h-w*.17)*1.48),block=noise(w*.38,h*.27),strata=noise(w*.61,(h-w*.16)*4.6);
   const relief=(.24+2.35*block+1.45*f+.34*strata)*sin(PI*v);
   return [s+dir*(.3*(1-v)+relief),w,h,w*.105,(h-w*.19)*.32,tint(w,h,s+f)];
  },dir<0);
 }
 // Broken ledges, with small patches of vegetation on their upper edges.
 const stones=new T.InstancedMesh(boulder(1),rockMaterial(false,true),154),o=new T.Object3D();let count=0;
 for(const [s,dir] of [[a,-1],[b,1]])for(let j=0;j<77;j++){
  const t=.11+.78*r(),[x,y]=rockPoint(t,s),k=.45+1.55*r(),w=x*(.89+.094*r()),h=y-(r()*.61+.12)*k;
  if(abs(w)<8.6+k&&h<9.4+k)continue;
  o.position.copy(road(s+dir*(r()*.84-.56),w,h));o.rotation.set(.17*r(),r()*6.28,.35*r());o.scale.set(k*1.09,k*(.57+r()*.44),k*.94);o.updateMatrix();stones.setMatrixAt(count,o.matrix);stones.setColorAt(count++,new T.Color(0xb9b4a4).multiplyScalar(.58+.77*r()));
 }
 stones.count=count;stones.castShadow=false;stones.receiveShadow=true;root.add(stones);
 // Low vegetation on weathered shelves, drawn together at either portal.
 const brush=new T.InstancedMesh(grid(3,2,(u,v)=>[(u-.5)*1.4,v,.17*sin(PI*u)]),new T.MeshLambertMaterial({map:photo('scrub'),side:T.DoubleSide,alphaTest:.28,color:0x9ca75f}),220);
 let bCount=0;
 for(const [s,dir] of [[a,-1],[b,1]])for(let j=0;j<110;j++){
  const t=.135+.73*r(),[x,y]=rockPoint(t,s),k=.72+1.62*r(),w=x*.985,h=y-.35*k;
  if(abs(w)<8.6+k&&h<9.4+k)continue;
  o.position.copy(road(s-dir*.09,w,h));o.rotation.set(0,r()*PI,0);o.scale.set(k,k*(.56+r()*.46),k);o.updateMatrix();brush.setMatrixAt(bCount++,o.matrix);
 }
 brush.count=bCount;brush.receiveShadow=true;root.add(brush);
 batch(group);for(const o of group.children){o.receiveShadow=true;o.castShadow=o.material===rock||o.material===rim||o.material===lining}
 return s=>{group.visible=stones.visible=brush.visible=s>a-340&&s<b+302};
}

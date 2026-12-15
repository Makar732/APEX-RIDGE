import {avenue} from './avenue.js';
import {woodland} from './copse.js';
import {granite,lamina,fan,cover} from './underwood.js';
import {meadow} from './botany.js';
import {margin} from './margin.js';
import {startField,groundSites} from './irradiance.js';
import {lightPass} from './alpine.js';
import {dapple} from './sunbreak.js';
import {grove} from './grove.js';
import {photo,rockMaterial} from './surfaces.js';
import {atmosphere,canopy} from './atmo.js';
import {life} from './life.js';
import {route,wrap,delta,inTunnel,onDeck,clearRoad} from './routes.js';
import * as T from 'three';
import {TAU,random,grid,mat,lit,add,ring,line,batch,bevel,canvas,tex,clamp,mix} from './kit.js';
import {noise} from './sky.js';
import {road,angle,align} from './world.js';
const {abs,max,min,sin,cos,exp,pow,floor}=Math;
export function terrain(s,w,type){let t=max(0,abs(w)-6);if(onDeck(s))return -t*2.5-.018;if(type===2)return abs(w)>5.44?.091:0;
 let f=(noise(s*.06,w*.13)-.5)*2.9+(noise(s*.022,w*.047)-.5)*6;
 let h=type===1?.1*t:w<0?-t*.73:t*.71;
 if(w>0){let d=abs(delta(s-36)),cut=max(clamp((d-49)/19),clamp((t-8)/6));h*=cut;if(type===0)f*=cut}
 return (h+f*clamp(t/5))*.91-.02}
function signTexture(text,bg,fg){let c=canvas(768,128);c.fillStyle=bg;c.fillRect(0,0,768,128);c.fillStyle=fg;c.textAlign='center';c.font='italic 1000 80px sans-serif';c.fillText(text,384,92,684);for(let x of [0,730])for(let i=0;i<3;i++)c.fillRect(x+i*15,0,7,128);return tex(c)}
export function landscape(root,type){
 startField(type);
 const r=random(246),night=type===2,forest=type===1;
 const charcoal=mat(0x222832,.37,.42),steel=mat(0x99a0ac,.39,.71),tire=mat(0x242126),orange=mat(0xf35417),white=mat(0xeeeeec),cold=lit(0x64deff,3),hot=lit(0xff2671,4),lamp=lit(0xffdb83,3), clock={value:0};
 let passStone,chunks=[],map=new Map(),ridge=[];
 function put(key,s,w,h,size,rot=0,sy=1,c=1){if(forest&&key.startsWith("tree"))return;
 if(forest){
  const site=cover(s,w),hash=.5+.5*sin(s*42.67+w*5.123);
  if(key==='bush'||key==='thicket'||key==='fern'||key==='g'){
   if(hash>site*.64+(key==='g'?.46:.33))return;
   if(key==='bush'){sy*=.92+site*.58;size*=.72+.35*hash}
   if(key==='fern'){sy*=1.06+.53*site;size*=.89+.17*hash}
   if(key==='thicket')sy*=.77+site*.68;
  }
  if(key.startsWith('rock')){h=terrain(s,w,type)+size*.083;sy*=.89+.49*hash;rot+=.48*sin(s*.094);}
 }
 if(type===0){
  const bank=w>0, dry=cover(s,w), apron=Math.max(0,Math.min(1,(abs(w)-5.25)/1.75));
  if(['g','bush','sward','fern','thicket'].includes(key)){
   const chance=.5+.5*sin(78.17*s+17.8*w);
   if(chance> .43+.66*dry+(bank?.09:0))return;
   sy*=.64+.38*dry+.16*apron;
   if(key==='bush'){size*=.85+.22*apron;sy*=bank?1.19:.87}
   if(key==='fern')sy*=1.42;
   if(key==='g'||key==='sward')rot+=.64*sin(s*.11);
  }
  if(key.startsWith('rock')){
   // Bury the foot of the fractured face. Raise the uphill lip above the cut.
   const wall=key==='rockWall';h=terrain(s,w,type)+size*sy*(wall?.12:.073);
   rot=wall?angle(s)+.43*sin(.075*s)+.14*rot:rot+.37*cos(s*.137);
   if(wall)sy*=.89+.32*dry;
  }
 }
 if(onDeck(s)||key.startsWith('tree')&&abs(w)>19||key[0]==='t'&&!key.startsWith('tree')&&s>148&&s<230&&abs(w)<39)return;if((key.startsWith('t')||key.startsWith('rock'))&&!clearRoad(road(s,w),key.startsWith('tree')?Math.min(size*.24,1.5):size*1.11))return;if(key.startsWith('tree')){ridge.push({s,w,size,rot,c,sy,style:key==='tree1'?1:0});return}const cell=forest?(key==='fern'||key==='sward'?46:64):key==='fern'||key==='sward'?42:key==='rock0'?44:64;let id=key+'_'+floor(s/cell);if(!map.has(id))map.set(id,{s:floor(s/cell)*cell+cell*.5,key,items:[]});let o=new T.Object3D();o.position.copy(road(s,w,h));o.rotation.y=rot;o.scale.set(size,size*sy,size);o.updateMatrix();map.get(id).items.push([o.matrix,new T.Color(c,c,c)])}
 function inst(key,geo,m,d=160,cast=true){if(forest)dapple(m,["thicket","g","bush","fern"].includes(key)?4:0);else if(!type)lightPass(m);for(let b of map.values())if(b.key===key){let obj=new T.InstancedMesh(geo,m,b.items.length);b.items.forEach(([o,c],i)=>{obj.setMatrixAt(i,o);obj.setColorAt(i,c)});groundSites(obj,key);obj.name=(forest?'EO:':'')+key;obj.castShadow=cast;obj.receiveShadow=true;obj.computeBoundingSphere();root.add(obj);let leaf=key==='bush'||key==='sward'||key==='thicket'||key==='g';
 if(key==="fern")obj.userData.fern=true;if(leaf){obj.userData.lods=[geo,geo];m.map.anisotropy=2;obj.receiveShadow=false;obj.renderOrder=1;}

 chunks.push({s:b.s,obj,d,cast,leaf})}}
 const wind=m=>{m.onBeforeCompile=sh=>{if(night)canopy(sh);else if(!type)sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
 diffuseColor.rgb/=max(.34,diffuseColor.a);
 totalEmissiveRadiance+=diffuseColor.rgb*vec3(.17,.19,.15);`);sh.uniforms.windClock=clock;sh.vertexShader='uniform float windClock;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 float clumpId=dot(instanceMatrix[3].xz,vec2(.69,.377));
 transformed.z+=position.y*position.y*.22*cos(clumpId+position.x*4.);
 transformed.x+=position.y*.14*sin(clumpId+position.z*6.);
 transformed.y*=.98+.16*sin(clumpId+position.x*3.);
 #ifdef USE_INSTANCING_COLOR
 vColor.rgb*=mix(vec3(.53,.62,.48),vec3(1.35,1.29,1.09),smoothstep(0.,.78,position.y));
 vColor.rgb*=vec3(1.+.23*sin(clumpId),1.+.08*cos(clumpId),.91+.113*cos(clumpId));
 #endif
 float eyeRange=distance(instanceMatrix[3].xyz,cameraPosition);
 transformed*=1.-smoothstep(instanceMatrix[1].y<3.?46.:95.,instanceMatrix[1].y<3.?73.:148.,eyeRange);
 transformed.x+=.021*transformed.y*position.y*sin(windClock*1.6+instanceMatrix[3].z*1.84);`) };return m};
 const L=route.length;
 if(!night){
  const tufts=meadow(!forest),bloom=random(8102);
  // Correlated patches; gaps expose loam. Inner verge lower than the understory.
  for(let j=0;j<L*.78;j++){
   const t=bloom()*L,side=bloom()<.5?-1:1,wet=sin(t*.22+side)+.61*cos(t*.78),high=bloom();
   if(wet<-.89||t<83&&side>0)continue;
   const n=5+Math.floor(high*8),x0=5.56+bloom()**1.38*3.65;
   for(let a=0;a<n;a++){
    const z=wrap(t+bloom()*4.1),x=side*Math.max(5.32,x0+1.68*(bloom()-.5));
    if(onDeck(z)||inTunnel(z)||forest&&z>388&&z<429||abs(x)>6.23&&!clearRoad(road(z,x),.14))continue;
    const h=(.84+bloom()*.76)*(.96+.29*high),density=.71+.58*bloom();
    put('sward',z,x,terrain(z,x,type)-.115,h,bloom()*TAU,(.42+.34*bloom())*clamp((abs(x)-4.74)/1.65,.46,1),density);
    if(forest&&a%4===0&&wet>-.28){const w=x+side*(1.24+bloom()*1.46);put('bush',z,w,terrain(z,w,type)-.16,h*1.46,bloom()*TAU,.52+.28*bloom(),1.12)}
   }
  }
  inst('sward',fan('sward'),wind(new T.MeshLambertMaterial({map:tufts,alphaTest:.24,side:T.DoubleSide,color:forest?0xf1f4d9:0xffedce})),68,false);
  const fr=random(4247);
  for(let j=0;j<(forest?390:177);j++){
   const s=fr()*L,side=fr()<.5?-1:1;if(side>0&&s<85)continue;
   for(let i=0;i<3;i++){
    const z=wrap(s+fr()*3),w=side*(6.19+fr()*2.9);if(!forest&&(inTunnel(z)||onDeck(z)||!clearRoad(road(z,w),.72)))continue;
    put('fern',z,w,terrain(z,w,type)-.055,1.08+fr()*1.48,TAU*fr(),.98+fr()*.54,.82+fr()*.42);
   }
  }
  inst('fern',fan('fern'),wind(new T.MeshLambertMaterial({map:lamina(true),alphaTest:.31,side:T.DoubleSide,color:0xced5ac})),forest?73:57,false);
  // Low, irregular thickets and groups of shoulder stones on their own stream.
  const under=random(2711),rock=rockMaterial(false,!forest);passStone=rock;
  for(let i=0;i<610;i++){
   const s=under()*L,side=under()<.5?1:-1,w=side*(6.83+under()*2.2);
   if(s<87&&side>0||onDeck(s)||!forest&&inTunnel(s))continue;
   if(under()<.47){for(let j=0;j<4;j++){
    const x=w+(under()-.5)*1.1,z=wrap(s+under()*3),size=.12+under()**2*.64;
    put('rockBank',z,x,terrain(z,x,type)-size*.36,size,under()*TAU,.55+under()*.61,.94+under()*.52);
   }}else{
    const size=2.2+under()*2.6;
    put('thicket',s,w,terrain(s,w,type)-size*.10,size,under()*TAU,.55+under()*.17,.57+under()*.52);
   }
  }
  if(!forest){
   const rand=random(899); // clusters of jointed stone above the cut; no collision geometry
   for(let i=0;i<125;i++){
    const z=rand()*L;if(z<97||onDeck(z)||inTunnel(z)||sin(z*.033)<-.52)continue;
    const lith=rand()*TAU;
    for(let j=0;j<5;j++){
     const s=wrap(z+rand()*12),w=10.3+rand()*7.7,sz=1.8+rand()*2.86;
     if(inTunnel(s)||onDeck(s)||!clearRoad(road(s,w),sz*1.49))continue;
     put('rockWall',s,w,terrain(s,w,type)-sz*.61,sz,lith+.29*rand(),1.38+rand()*1.37,.54+rand()*.67);
    }
   }
   const slab=granite(4);slab.scale(1.09,1.21,1.47);
   inst('rockWall',slab,rock,158,true);
  }
  if(!forest){
   const chips=random(2109);
   for(let n=0;n<L;n+=7){let s=n+chips()*5;if(onDeck(s)||inTunnel(s)||s<91||cover(s,8)<.48)continue;
    for(let j=0;j<9;j++){let z=wrap(s+chips()*3.9),w=6.31+chips()*2.3,b=.07+chips()**2*(w-6.3)*.25;
     if(!inTunnel(z))put('rockBank',z,w,0,b,chips()*TAU,.52+chips()*.63,.73+.42*chips());
    }
   }
  }
  inst('rockBank' ,granite(0),rock,108,false);
  if(forest){
   const edge=random(9722);
   for(let i=0;i<320;i++){
    const s=edge()*L,side=edge()>.5?1:-1;
    if(onDeck(s)||s<86&&side>0||s>385&&s<431)continue;
    const w=9.8+edge()*5.1;
    for(let j=0;j<5;j++){
     const z=wrap(s+edge()*5),x=(w+edge()*2)*side,h=1.6+edge()*2.35;
     put('thicket',z,x,terrain(z,x,type)-.18,h,edge()*TAU,.52+edge()*.36,.83+edge()*.47);
    }
   }
  }
  inst('thicket',fan('thicket'),wind(new T.MeshLambertMaterial({side:T.DoubleSide,map:photo('scrub'),alphaTest:.225,color:forest?0xc0cf89:0xc9b685})),108,false);
 }
 if(!night){
 for(let i=0;i<(forest?3550:2480);i++){let s=r()*L,side=r()<.56?1:-1,w=side*(7.25+r()**1.4*32);if(inTunnel(s)||s<85&&side>0&&w<19||!forest&&s>-13&&s<24&&side<0)continue;
 if(forest&&abs(w)<10&&s>-13&&s<15)continue;const clump=sin(s*.043+w*.11)+.54*sin(s*.17);let style=forest?(clump>.41&&r()<.79?2:r()<.78?0:3):(clump>.89?1:0);put('tree'+style,s,w,terrain(s,w,type)-.49,(forest?4:3)+r()*6.8,r()*TAU,.96+r()*.35,.65+r()*.65)}

 if(forest)for(let i=0;i<36;i++){let s=3+i*1.65,w=14+3.1*sin(i*7);put("tree"+(i%2?0:2),s,w,terrain(s,w,type)-.5,6.5+2*sin(i),i*.8,1.18,.82)}
 // Irregular pockets of seed heads, broken scree and young low shrubs.
 const verge=random(9073);
 for(let c=0;c<Math.floor(L/3.6);c++){
  const z=verge()*L,sign=verge()<.5?1:-1;
  if(inTunnel(z)||onDeck(z)||z<82&&sign>0||forest&&z>390&&z<429)continue;
  const base=(forest?6.54:6.31)+verge()*1.85;
  for(let i=0;i<7;i++){
   const s=wrap(z+verge()*4.6),w=sign*(base+.59*(verge()-.5));
   if(onDeck(s)||inTunnel(s)||!clearRoad(road(s,w),.19))continue;
   const stone=i===0||i===4,low=i===2&&base>7.35;
   const size=stone?.084+verge()*.25:low?1.12+verge()*.81:.55+verge()*.9;
   put(stone?'rock0':low?'bush':'g',s,w,terrain(s,w,type)-(stone?.32*size:.058),size,verge()*TAU,stone?.54:.34+.46*verge(),.63+.55*verge());
  }
 }
 for(let i=0;i<5100;i++){let s=r()*L,w=(r()>.5?-1:1)*((forest?6.02:5.46)+r()*2.6);if(inTunnel(s))continue;put('g',s,w,terrain(s,w,type)-.056,.67+r()*1.15,r()*TAU,.25+r()*.42)}
 inst('g',fan('g'),wind(new T.MeshLambertMaterial({side:T.DoubleSide,map:photo('tuft'),alphaTest:.23})),94,false);
 for(let i=0;i<1400;i++){let s=r()*L,w=(r()>.5?-1:1)*((forest?7.32:6.46)+r()*5.5);if(inTunnel(s))continue;put('bush',s,w,terrain(s,w,type)-.23,1+r()*(forest?1.72:2.8),r()*TAU,.49+r()*.29)}
 inst('bush',fan('bush'),wind(new T.MeshLambertMaterial({side:T.DoubleSide,color:forest?0xc8d6af:0xd9c197,map:lamina(false),alphaTest:.28})),112);
 let stone=forest?rockMaterial():passStone;
 for(let k=0;k<3;k++){
 let g=granite(k);
 for(let i=0;i<174;i++){let s=r()*L,big=!forest&&i<84,w=big?10+r()*6:(r()<.36?-1:1)*((forest?6.52:6.73)+r()*3.5);if(inTunnel(s)||s<85)continue;let scale=big?min((w-6.3)*.55,2.1+r()*3.14):.23+r()*.91;put('rock'+k,s,w,terrain(s,w,type)-scale*(big?.83:.54),scale,r()*TAU,(forest?.88:1.35)+r()*(forest?.84:1.22),.49+r()*.55)}inst('rock'+k,g,stone,143)
 }
 
 }
 if(night){
 for(let k=0;k<6;k++){
 let ctx=canvas(256,512);ctx.fillStyle=['#15162e','#15182a','#101529'][k%3];ctx.fillRect(0,0,256,512);
 for(let y=2;y<512;y+=14){let on=r();for(let x=2;x<256;x+=11){ctx.fillStyle=r()<on*.8?['#f6a766','#72c9ee','#949ac7','#fdf0ac','#5b6078'][floor(r()*5)]:'#242941';ctx.globalAlpha=.38+r()*.62;ctx.fillRect(x,y,8,8);ctx.fillStyle='#101325';ctx.globalAlpha=.63;ctx.fillRect(x+4,y,.7,8);ctx.fillRect(x,y+2,8,.65);if((x+y+k)%4===0)ctx.fillRect(x,y+6,8,2)}}ctx.globalAlpha=1;ctx.fillStyle=k%2?'#08cfff':'#ff1870';ctx.fillRect(1,0,3,512);ctx.fillRect(0,4,256,4);
 let m=new T.MeshBasicMaterial({map:tex(ctx,true),color:new T.Color(2.5,2.4,2.9),side:T.BackSide});
 let N=k%2?10:16,shape=grid(N,2,(u,v)=>{let t=u*TAU,radius=(k%2?.75:1/(abs(sin(t))**6+abs(cos(t))**6)**(1/6))*(v===1?.81:1);return [cos(t)*radius,v,sin(t)*radius,3*u,v*1.4]});
 for(let i=0;i<54;i++){let s=r()*L,w=(r()<.5?-1:1)*(20+r()*63);if(inTunnel(s))continue;put('t'+k,s,w,-4,min(5+r()*12,(abs(w)-7)*.56),r()*.3,2+r()*6,.55+r()*.65)}inst('t'+k,shape,m,295,false);
 }
 }
 // Roadside silhouettes, lamps and safety stacks batched per sector
 for(let block=0;block*64<L;block++){
 let set=new T.Group();root.add(set);
 const beam=(x,y,z,w,h,d,m,rot=0)=>{let p=add(set,new T.BoxGeometry(w,h,d),m,x,y,z);p.rotation.y=rot;return p};
 for(let i=0;i<8;i++){
 let s=block*64+i*8;if(s>=L||inTunnel(s))continue;
 if(i%2===0&&(night||s>57&&s<160||s>293&&s<345))for(let side of [-1,1]){
 let a=road(s,6.28*side);ring(set,[[.19,0],[.19,.5],[.095,.7],[.063,6.5]],steel,a.x,a.y-.1,a.z,'y',7);let c=road(s,5.4*side),b=road(s,4.67*side);beam(c.x,c.y+6.39,c.z,2,.094,.12,charcoal,angle(s));beam(b.x,b.y+6.32,b.z,.96,.1,.31,night?side<0?hot:cold:lamp,angle(s));
 if(night){let neon=side<0?hot:cold;beam(a.x,a.y+4,a.z,.123,3.6,.142,neon);let p=road(s+4,side*5.91);beam(p.x,p.y+.53,p.z,.09,.081,8.3,neon,angle(s+4))}
 }
 if(i===2||i===6){let side=cos(s/38)>0?1:-1;for(let j=0;j<3;j++){
 let p=road(s+j*.78,side*5.99);for(let n=0;n<4;n++)ring(set,[[.31,0],[.369,.027],[.374,.155],[.32,.192],[.225,.192],[.202,.124]],n===2?orange:tire,p.x,p.y+n*.19,p.z,'y',13)
 }}
 if(i%3===0){let p=road(s,5.94);beam(p.x,p.y+.48,p.z,.13,1.08,.12,white);beam(p.x,p.y+.886,p.z,.142,.178,.133,orange)}
 }
 batch(set);chunks.push({s:block*64+32,obj:set,d:123,cast:true});
 }
 const ads=[['APEX   /   RIDGE','#101722','#f4f4f3'],['VOLTERRA','#ff5920','#14141a'],['NOVA  RACING','#101116','#bbe640'],['>>>','#14151a','#ffbd29']].map(([s,b,c])=>new T.MeshBasicMaterial({map:signTexture(s,b,c),side:T.DoubleSide}));
 for(let i=0;i*26+21<L;i++){
 let s=21+i*26;if(inTunnel(s))continue;let side=cos(s/38)>0?1:-1;let obj=new T.Group();align(obj,s,side*(i%2?6.8:7.77));root.add(obj);obj.rotation.y-=side*.44;
 let chev=i%2,w=chev?1.4:4.6;bevel(obj,0,1.73,0,w+.09,1.18,.102,charcoal);bevel(obj,0,.64,0,.126,1.66,.12,steel);add(obj,grid(1,1,(u,v)=>[(.5-u)*w,1.204+v*1.052,-.056]),ads[chev?3:i%3]);chunks.push({s,obj,d:118})
 }
 for(let [z,title] of [[0,'A P E X    /    R I D G E']]){
 let o=new T.Group();root.add(o);align(o,z);let w=6.54;for(let i of [-1,1]){
 bevel(o,w*i,2.87,0,.77,6.08,1.13,charcoal,.077);bevel(o,(w-.35)*i,2.7,-.6,.124,5.53,.09,orange);bevel(o,(w+.29)*i,2.8,-.61,.13,5.57,.09,white)}
 bevel(o,0,5.71,0,2*w+1,1.47,1.25,charcoal,.12);bevel(o,0,5.003,-.641,2*w,.085,.088,orange);let m=new T.MeshBasicMaterial({map:signTexture(title,'#0d1119','#ffffff')});add(o,grid(1,1,(u,v)=>[(.5-u)*w*1.46,5.158+v*1.12,-.631],true),m);m.side=T.DoubleSide;
 
 for(let i=0;i<24;i++)for(let j=0;j<2;j++)bevel(o,(i-11.5)*.388*cos(angle(z)),.017,j*.38,.39*cos(angle(z)),.008,.38,(i+j)%2?white:blackMat(),.001);
 function blackMat(){return charcoal}batch(o);chunks.push({s:z,obj:o,d:183})
 }
 // Spectator stand, paddock and overhead crossings.
 for(let n=0;n<3;n++){
 let z=15+n*22,o=new T.Group();root.add(o);align(o,z,8.85);let colors=[orange,white,charcoal,mat(0x257392),mat(0xd1ad78)];
 if(n<2)for(let j=0;j<6;j++){bevel(o,j*.96,j*.5+.12,0,1.18,.78,21,steel);
 }
 else for(let j=-2;j<=2;j++){bevel(o,2,1.78,j*4,6,3.5,3.96,white);bevel(o,-1.02,1.55,j*4,.14,3,3.5,charcoal);bevel(o,-1.2,3.26,j*4,.25,.316,4,orange)}
 bevel(o,2.11,5.24,0,8.7,.25,21,charcoal);bevel(o,-2.21,5.21,0,.17,.45,21,orange);for(let k=-2;k<=2;k++)bevel(o,5.41,2.47,k*5,.226,5.4,.236,steel);batch(o);chunks.push({s:z,obj:o,d:173})
 }
 for(let z of night?[101]:[]){let o=new T.Group();root.add(o);align(o,z);bevel(o,0,5.78,0,116,1.05,5.7,charcoal,.12);for(let side of [-1,1]){bevel(o,side*7.9,-2.4,0,1.32,15.6,4.8,steel);for(let n=1;n<5;n++)bevel(o,side*(7.9+12*n),-21,0,1.47,52.8,4.85,steel);for(let j=0;j<3;j++)bevel(o,0,6.5+j*.37,side*2.79,116,.089,.091,steel)}for(let i=-57;i<58;i+=2)bevel(o,i,6.8,-2.74,.091,1.2,.11,steel);batch(o);chunks.push({s:z,obj:o,d:185})}
 const fringe=margin(root,type,terrain);const sites=[];const trees=night?null:grove(root,terrain,forest?null:ridge,forest?sites:null);
 const patches=forest?woodland(root,sites,terrain):night?avenue(root):null;
 const animate=life(root,type),weather=atmosphere(root,type,terrain);return (s,q,time,ai,speed=0)=>{fringe(s,q);trees?.(s,q);patches?.(s,q);weather(s,q,time);animate(s,q,time,ai,speed);clock.value=time;for(let ch of chunks){let dist=abs(delta(s-ch.s));ch.obj.visible=night&&ch.d===295||dist<ch.d*[.94,1.18,1.42][q]+(forest&&(ch.leaf||ch.obj.userData.fern)?28:12);if(ch.obj.userData.fern){
   // Thin distant sprays smoothly before culling a sector.
   const fraction=forest?(q?.92:.52):q===1?1-.72*clamp((dist-20)/36):q?1:.45;
   ch.obj.count=Math.ceil(ch.obj.instanceMatrix.count*fraction);
 }if(ch.leaf){
 ch.obj.count=Math.ceil(ch.obj.instanceMatrix.count*[.56,.86,1][q]);

 }
 if(ch.cast&&ch.obj.isInstancedMesh)ch.obj.castShadow=q>0&&dist<(ch.leaf?52:68)}}
}

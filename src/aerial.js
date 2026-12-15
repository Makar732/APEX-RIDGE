import * as T from 'three';
import {grid,mat,add,bevel,line,ring,batch,lit,canvas,tex,TAU,random} from './kit.js';
import {node,shell,shaft,grain} from './props.js';
import {delta,point,angle,inTunnel} from './routes.js';
const {sin,cos,abs,PI,pow}=Math;
function ripstop(v,far){
 const c=canvas(768,512),r=random(47),palette=[['#b42c24','#efe1bf','#214d7d','#e2b978'],['#123c50','#148484','#f3bb54','#b44723'],['#922b35','#ed9725','#f1c652','#992330'],['#283e71','#faf1dc','#268495','#ca4440']][v%4];
 for(let i=0;i<24;i++){
  let x=32*i;c.fillStyle=palette[(i>>1)%4];c.fillRect(x,0,32,512);
  c.fillStyle=palette[(i+2)%4];c.beginPath();c.moveTo(x,200);c.lineTo(x+16,221);c.lineTo(x+32,200);c.lineTo(x+32,246);c.lineTo(x+16,267);c.lineTo(x,246);c.fill();
  c.fillStyle='#392423';c.fillRect(x,452,32,60);let shade=c.createLinearGradient(x,0,x+32,0);shade.addColorStop(0,'#25132868');shade.addColorStop(.33,'#ffffee19');shade.addColorStop(1,'#12091555');c.fillStyle=shade;c.fillRect(x,0,32,512);
  c.fillStyle='#34201599';c.fillRect(x,0,1,512);
 }for(let j=18;j<512;j+=30){c.fillStyle='#160d183d';c.fillRect(0,j,768,1);c.fillStyle='#fff6';c.fillRect(0,j+1,768,.5)}
 if(!far)for(let i=0;i<12000;i++){c.fillStyle=r()<.5?'#190f150d':'#ffffff0d';c.fillRect(r()*768,r()*512,1,7*r())}
 return tex(c);
}
export function aerostat(parent,size,v=0,far=false){
 const o=node(parent);o.name='Aerostat';const cloth=ripstop(v,far),fabric=mat(0xfff7e6,.89,0,{map:cloth,emissiveMap:cloth,emissive:0xffc38b,emissiveIntensity:far?.37:.19,fog:!far});
 if(!far){fabric.bumpMap=cloth;fabric.bumpScale=.014}
 const g=grid(far?72:168,far?20:56,(u,y)=>{let a=u*TAU,fold=1-.054*pow(abs(cos(12*a)),5),radius=(.085*(1-y)+(.37+.58*y)*pow(Math.max(0,sin(y*PI)),.61))*fold;
 radius*=1+(far?0:.0038*sin(187*y+sin(a*21)*2)+.0024*sin(34*a+y*213));return [cos(a)*radius,.392+y*1.84,sin(a)*radius]},true);add(o,g,fabric);
 const rope=mat(0x4f4031,.83),burn=lit(0xffae4b,2.8),basket=mat(0xae6a33,.87);
 if(!far){basket.map=grain(0);basket.map.repeat.set(3,3);basket.bumpMap=basket.map;basket.bumpScale=.013}
 const tub=grid(24,4,(u,v)=>{let f=a=>Math.sign(a)*abs(a)**.36;return [f(sin(TAU*u))*(.107+.017*v),.196*v,f(cos(TAU*u))*(.093+.016*v)]});add(o,tub,basket);
 for(let d of [-1,1])for(let k of [-1,1]){let x=d*.115,z=k*.103;shaft(o,rope,[x,.02,z],[x*.83,.321,z*.83],.006);shaft(o,rope,[x*.83,.32,z*.83],[d*.141,.558,.147*k],.0032);
  if(!far){shaft(o,rope,[x,.198,z],[-x,.198,z],.009);shaft(o,rope,[x,.198,z],[x,.198,-z],.009);shaft(o,rope,[x*.83,.32,z*.83],[d*.245,.666,.076*k],.0025)}
 }
 if(!far)for(let j=0;j<18;j++)shaft(o,basket,[-.118,.01+.01*j,-.104],[.118,.01+.01*j,-.104],.0048);
 shaft(o,rope,[0,.286,0],[0,.329,0],.047,.036);shaft(o,burn,[0,.326,0],[0,.437,0],.031,.006);batch(o);o.scale.setScalar(size);if(far)o.traverse(m=>m.castShadow=m.receiveShadow=false);return o;
}
export function balloons(root,forest,ticks){
 const sites=forest?[[114,18,42],[446,-34,40],[473,18,57],[808,15,44]]:[[175,48,37],[253,21,58],[533,-34,38],[716,44,49],[1062,-50,42],[1325,-61,36],[1490,43,53]];
 sites.forEach(([s,x,h],i)=>{const b=aerostat(root,5.1+(i%3)*1.28,i,true),origin=point(s,x,h);b.name='Sky'+i;ticks.push((at,t)=>{
  b.position.copy(origin);b.position.x+=13*sin(.039*t+i*3);b.position.z+=14*cos(.027*t+2*i);b.position.y+=2.2*sin((.094+.007*i)*t+i);
  b.rotation.set(.026*sin(t*.41+i),i+.071*sin(t*.2),.047*cos(t*.34+i));b.visible=!inTunnel(at)&&abs(delta(at-s))<360;
 })});
}
export function newsFlight(root){
 const h=node(root);h.name='Aerial';const red=mat(0xb61613,.28,.32),silver=mat(0xa7adb0,.24,.78),white=mat(0xe4dfd3,.33,.18),rubber=mat(0x171b20,.58,.29),glass=new T.MeshPhysicalMaterial({color:0x243c4a,roughness:.121,metalness:.32,clearcoat:1,envMapIntensity:1.65,side:T.DoubleSide});
 shell(h,red,[[-2.91,.11,.23,.48],[-2.2,.5,-.12,.81],[-1.25,.865,-.68,.97],[.14,1.01,-.89,1],[1.18,.923,-.76,.79],[1.96,.671,-.64,.38],[2.42,.358,-.46,.043],[2.5,.05,-.31,-.17]],.81);
 shell(h,white,[[-1.92,.16,.61,.85],[-1.4,.53,.69,1.23],[-.55,.62,.74,1.29],[.38,.51,.84,1.125],[.6,.24,.83,.96]]);
 shell(h,glass,[[.42,.997,-.49,.934],[1,.993,-.549,.864],[1.68,.86,-.57,.608],[2.12,.66,-.54,.325],[2.42,.412,-.39,.051],[2.52,.089,-.31,-.14]],.74);
 line(h,[[0,.92,.46],[0,.868,1],[0,.666,1.65],[0,.39,2.08],[0,.064,2.43],[0,-.27,2.54]],.042,white);
 shaft(h,red,[0,.26,-1.55],[0,.87,-6.38],.367,.092,16);
 for(let d of [-1,1]){
  line(h,[[d*.83,.09,-1.47],[d*.99,.07,-.5],[d*1.02,.035,.5],[d*.97,.007,1.27],[d*.65,-.138,2.18],[d*.053,-.206,2.52]],.041,white);
  line(h,[[d*.68,.74,.67],[d*.98,.42,.68],[d*1.02,-.12,.78],[d*.87,-.6,.95]],.033,white);
  for(let i=0;i<2;i++){const z=.04-i*.798;bevel(h,d*(1.006-i*.057),.32,z,.13,.72,.716,glass,.056).rotation.z=d*.137;bevel(h,d*(1-i*.06),-.136,z,.051,.034,.194,silver,.012)}
  line(h,[[d*.87,-1.17,-1.68],[d*.87,-1.22,-.43],[d*.87,-1.22,1.44],[d*.87,-1.09,1.88]],.054,rubber);
  for(let z of [-.97,.97])shaft(h,silver,[d*.46,-.48,z],[d*.87,-1.21,z],.05);
  shaft(h,silver,[d*.38,1,-1.05],[d*.43,1.07,-2.03],.172,.131,16);shaft(h,rubber,[d*.43,1.07,-2.04],[d*.43,1.07,-2.06],.106);
  bevel(h,d*.616,.832,-5.22,1.24,.061,.45,red,.027);for(let i=0;i<7;i++)bevel(h,d*.568,1.06,-.67-i*.083,.037,.211,.04,rubber,.006);
  shaft(h,rubber,[d*.1,-.62,1.41],[d*.1,-.93,1.41],.111);add(h,new T.SphereGeometry(.194,12,8),rubber,0,-.977,1.41);
 }
 bevel(h,0,1.22,-6.15,.122,2.16,.535,red,.05).rotation.x=-.355;bevel(h,0,2.13,-6.48,.131,.172,.535,white,.02).rotation.x=-.355;
 for(let j=0;j<3;j++)shaft(h,white,[0,.707+j*.023,-5.09-j*.183],[0,.718+j*.023,-5.18-j*.183],.162-j*.011);
 shaft(h,silver,[0,1,0],[0,1.78,0],.1);shaft(h,rubber,[0,1.56,0],[0,1.66,0],.24);batch(h);
 const rotor=node(h,0,1.75,0),tail=node(h,.23,1.12,-6.3);for(let a of [rotor,tail]){
  const R=a===tail?.91:5.13;for(let j=0;j<3;j++){let arm=node(a);arm.rotation.y=j*TAU/3;bevel(arm,0,0,R*.48,R*.044,.024,R*.92,rubber,.009);bevel(arm,0,0,R*.97,R*.045,.024,R*.06,white,.008)}
  add(a,new T.RingGeometry(.38*R,R,44),new T.MeshBasicMaterial({color:0x9ea4a6,opacity:.085,transparent:true,depthWrite:false,side:T.DoubleSide})).rotation.x=-PI/2;
 }
 h.traverse(o=>o.castShadow=false);h.scale.setScalar(1.15);
 const base=point(146,-26,19);return(s,q,t)=>{const a=.187*t;h.visible=!inTunnel(s)&&abs(delta(s-146))<270;
 h.position.copy(base).add(new T.Vector3(34*sin(a),2.35*sin(.38*t),26*cos(a)));h.rotation.set(.075+.026*sin(.7*t),Math.atan2(34*cos(a),-26*sin(a)),.152+.074*sin(.47*t),'YXZ');rotor.rotation.y=t*32.6;tail.rotation.set(0,88*t,-PI/2,'ZXY')};
}

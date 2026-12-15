import {seam as line,mirror,handle,detailKit,steering,projector,bezel,squircle as sq,grille} from './coachTrim.js';
import {wrapEnds,fascia,wheelhouses} from './nose.js';
import {coach} from './custom.js';
import * as T from 'three';
import {TAU,grid,mat,lit,add,ring,tailpipe,batch,bevel,canvas,tex,clamp,mix} from './kit.js';
const {abs,min,max,sin,cos,sqrt,exp,pow}=Math;
import {loft as profile,fittings} from './panels.js';
import {finish} from './compound.js';
import {rolling} from './forge.js';
export const cars=['Strada GT','Kuro RS','Ravine X','Vetra 84','Lume 62','Rivvo 27','Aeris E'];
export function vehicle(type,paintColor,traffic=false){
 let model=new T.Group(),wheels=[],track=type===1,wagon=type===2;
 const paint=new T.MeshPhysicalMaterial({name:'Paint',color:paintColor,metalness:.4,roughness:.215,clearcoat:1,clearcoatRoughness:.08,envMapIntensity:1.35,side:T.DoubleSide}),dark=mat(0x0c0f15,.29,.48),black=mat(0x050608,.69),metal=mat(0xacb8ca,.205,.96),rim=mat(0x505968,.24,.87),glass=new T.MeshPhysicalMaterial({color:0x162332,metalness:.38,roughness:.085,clearcoat:1,side:T.DoubleSide,transparent:true,opacity:.86,depthWrite:false}),red=mat(0x9d0002,.23,.38,{emissive:0xff0801,emissiveIntensity:1.6,name:'Brakelight'}),redHot=lit(0xff3921,4),led=lit(0xe4f5ff,4),seat=mat(0x18191c,.83,0,{name:'Interior'});
 led.name='Headlight';
 const kit=detailKit(finish({model,paint,dark,black,metal,glass,red,redHot,led,seat,rim},type),type);
 if(type>2)coach(type,profile,kit);else{
 const part=(...a)=>bevel(model,...a),trim=(pts,r=.008,m=black)=>line(model,pts,r,m);
 const back=wagon?-1.99:-2.06,nose=track?2.44:2.34;
 const body=[[back,.93,.805],[back+.11,1.035,.86],[-1.61,1.105,.925],[-1.25,1.108,.94],[-.92,1.071,.897],[-.52,1.012,.849],[.45,1.006,.81],[.96,1.037,.835],[1.46,1.089,.887],[1.72,1.065,.848],[2.05,.99,.708],[nose,.862,.565]];
 const W=z=>profile(body,z,1)+(wagon?.016:0)+(track?.043:wagon?.021:.008)*exp(-((min(abs(z-1.485),abs(z+1.314))/.514)**2)),H=z=>profile(body,z,2)+(wagon?.136:track?-.014:0);
 const R=wagon?.469:.448;const arch=z=>{let d=min(abs(z+1.314),abs(z-1.485)),R=wagon?.469:.448;return d>R+.003?.146:.378+sqrt(max(0,R*R-d*d))};
 const cap=(z,u)=>{let h=H(z),w=W(z),t=abs(u),f=exp(-(((t-.819)/.143)**2)),v=clamp((z-1)/1.22);return [u*w*.99,h+.026-.028*t**4+f*(.068+.012*sin(z*5))-(wagon?.042:track?.137:.092)*v*(1-t*t)-.042*t**14+.028*exp(-(((t-.39)/.123)**2))*v,z]};
 add(model,grid(56,90,(x,y)=>cap(mix(back,nose,y),x*2-1),true),paint);
  function sidePoint(side,z,v){let h=cap(z,1)[1],base=arch(z),w=W(z);return [side*(w*(.99+.032*(1-exp(-v*8))-.029*v-.013*v*v)-.037*(1-exp(-((H(z)-base)*4)))*sin(v*3.14)**4+.013*exp(-(((v-.244)/.127)**2))*(1-exp(-v*20))+.018*exp(-((min(abs(z-1.485),abs(z+1.314))/.586)**2))*v),mix(h,base,v),z]}
 for(let side of [-1,1]){
  const flank=(z,v)=>sidePoint(side,z,v);
  let zs=[back,nose];for(let i=0;i<105;i++)zs.push(mix(back,nose,i/104));for(let pos of [-1.314,1.485]){for(let i=-32;i<=32;i++)zs.push(pos+R*sin(i/64*Math.PI));zs.push(pos-R-.003,pos+R+.003,pos-R-.005,pos+R+.005)}zs=[...new Set(zs)].sort((a,b)=>a-b);
  add(model,grid(zs.length-1,13,(u,v,i)=>flank(zs[i],v),side<0),paint);
  for(let pos of [-1.314,1.485]){
   let arc=[];for(let i=-1;i<=49;i++){let t=clamp(i/48)*Math.PI,z=pos-R*cos(t);arc.push([side*(W(z)*(wagon?1.012:1.003)),i<0||i>48?.156:.378+R*sin(t),z])}
   trim(arc,wagon?.035:.014,wagon?dark:paint);
   add(model,grid(50,5,(u,v,i)=>{let [x,y,z]=arc[i];return [x+side*(.012*sin(v*Math.PI)-.026*v),y+.036*v*sin(u*Math.PI),z-.036*v*cos(u*Math.PI)]}),wagon?dark:paint);
   add(model,grid(50,1,(u,v,i)=>[side*.704,mix(arc[i][1],.171,v),arc[i][2]]),black);add(model,grid(50,2,(u,v,i)=>[arc[i][0]-v*side*.36,arc[i][1],arc[i][2]]),black)
  }
  const panel=(z,v)=>{let p=flank(z,v);p[0]+=side*.004;return p};
  let gaps=[];for(let i=0;i<11;i++)gaps.push(panel(-.64+.115*(i/10)**3,.92*i/10));for(let i=0;i<12;i++)gaps.push(panel(-.505+i*.119,.945));for(let i=11;i>=0;i--)gaps.push(panel(.854+.045*sin(i*.27),i*.083));trim(gaps,.0047);
  handle(kit,side,panel(-.45,.161));
  if(wagon){let f=[];for(let j=0;j<15;j++)f.push(panel(-.12+.036*j/14,j*.066));trim(f,.005);handle(kit,side,panel(.034,.169));
    trim([-.81,-.41,.42,.91].map(z=>[side*1.031,.225,z]),.056,dark);trim([-.71,-.31,.36,.83].map(z=>[side*1.083,.219,z]),.011,metal)}
  trim([[-.88,.158],[-.6,.128],[.81,.128],[1.033,.168]].map(([z,h])=>[side*(W(z)+.001),h,z]),.044,dark);
  trim([[-.86,.155],[-.43,.149],[.8,.147],[1,.182]].map(([z,h])=>[side*(W(z)+.036),h,z]),.011,paint);
  // Sculpted side intake and mirror arm
  if(!wagon){let p=[[-.86,.26],[-.47,.33],[-.205,.51],[-.78,.626],[-.86,.26]];let verts=p.map(([z,y])=>[side*W(z)*1.012,y,z]);add(model,grid(4,1,(u,v,i)=>v?verts[i]:[side*1.058,.458,-.61]),dark);trim(verts,.013,paint)}
  trim([[side*.87,H(.74)+.017,.74],[side*1.085,H(.74)+.12,.705],[side*1.137,H(.74)+.124,.65]],.027,dark);
  add(model,grid(22,11,(u,v)=>{let a=TAU*u,t=(v-.5)*Math.PI;return [side*(1.15+.143*cos(a)*cos(t)),H(.74)+.14+.059*sin(t)-.017*cos(a)*cos(t),.679+.102*sin(a)*cos(t)]}),paint);
  mirror(kit,side,1.15,H(.74)+.14,.589,dark);
 }
 // Canopy: separate glass, sill, curved roof, windscreen seals and pillars.
 let roof=wagon?[[ -1.88,1.034,.9],[-1.59,1.535,.756],[-1.27,1.59,.737],[.24,1.566,.714],[.48,1.5,.72],[1.18,.997,.865]]:track?[[-1.83,.926,.88],[-.919,1.135,.743],[-.43,1.203,.64],[.16,1.186,.635],[1.21,.89,.857]]:[[-1.85,.931,.885],[-.84,1.278,.73],[-.45,1.323,.678],[.19,1.322,.661],[.44,1.25,.687],[1.11,.862,.857]];
 let cut=[roof[0][0],wagon?-1.585:track?-.74:-.84,wagon?.39:track?.19:.325,roof.at(-1)[0]];
 const canopy=(z,t)=>[profile(roof,z,2)*t,profile(roof,z,1)-.051*t*t,z];
 for(let j=0;j<3;j++)add(model,grid(28,22,(u,v)=>canopy(mix(cut[j],cut[j+1],v),u*2-1),true),j===1?(track?dark:paint):glass);
 for(let s of [-1,1]){
  let sideglass=(z,v)=>{let p=canopy(z,s);return [mix(s*.899*W(z),p[0],v)+s*.021*sin(v*3.14159),mix(cap(z,.899)[1]+.004,p[1],v),z]};
  add(model,grid(68,6,(u,v)=>sideglass(mix(cut[0],cut[3],u),v),s>0),glass);
  for(let v of [0,1])trim(Array.from({length:42},(_,i)=>sideglass(mix(cut[0],cut[3],i/41),v)),v?.019:.014,dark);
  for(let z of [wagon?-.93:-.65,wagon?-.07:-.45])trim([sideglass(z-.065,0),sideglass(z,1)],wagon?.045:.023,dark);
  for(let j of [0,2])trim(Array.from({length:24},(_,i)=>canopy(mix(cut[j],cut[j+1],i/23),s)),j?.033:.068,paint);
  part(s*.465,.868,-.26,.41,.67,.164,seat,.07).rotation.x=-.23;part(s*.465,track?1.064:wagon?1.16:1.12,-.32,.29,.239,.19,seat,.076);
 }
 for(let z of cut)trim(Array.from({length:23},(_,i)=>canopy(z,i/11-1)),.016,dark);
 part(0,.84,.822,1.556,.119,.36,seat,.046);
 part(.47,track?.994:1.045,-.039,.26,.282,.281,dark,.114);part(.47,track?1.018:1.069,.072,.236,.091,.071,metal,.034);
 for(let i of [-1,1])trim([[.47+i*.14,.938,-.051],[.47+i*.207,.876,.23],[.47+i*.131,.945,.45]],.057,seat);
 // Front and rear fasciae with deep openings and LED optics
 for(let [z,s] of [[back,-1],[nose,1]]){
  add(model,grid(56,13,(u,v)=>{let p=cap(z,2*u-1),t=abs(2*u-1);return [(2*u-1)*sidePoint(1,z,1-v)[0],mix(.146,p[1],v),z+s*(s>0?.034:.054)*(1-t**6)*sin(v*Math.PI)]},s<0),paint);
  if(s<0){part(0,.322,z-.045,1.72,.341,.096,black,.044);
  for(let y of [.266,.328,.39,.45,.486])add(model,grid(24,1,(u,v)=>[(u-.5)*1.638,y+.009*v,z-.101+.011*(u-.5)**2]),rim)}
 }
 const rear=back-.068;
 part(0,.665,rear,1.835,.205,.123,dark,.055);
 for(let s of [-1,1]){
  if(track){for(let k=0;k<6;k++){let z=1.24+k*.068;trim(Array.from({length:10},(_,i)=>{let p=cap(z+i*.006,s*(.275+.024*i));p[1]+=.012;return p}),.015,dark)}
 part(s*.97,1.156,back+.126,.048,.217,.42,dark,.016);part(s*.99,.166,.02,.22,.114,1.716,dark,.035)}
  for(let i of [0,1])tailpipe(model,[[.083,.07],[.083,-.11],[.071,-.122],[.062,-.11],[.062,.04]],metal,s*(.62+.185*i),.254,back,'z',26);
  if(track||wagon)part(.688*s,wagon?1.525:.984,back+.189,.04,.319,.178,dark);
 }
 
 const wingY=track?1.145:wagon?1.594:.878;part(0,wingY,back+.126,track?2.029:1.891,.043,track?.331:.173,track?dark:paint,.019).rotation.x=.098;
 if(track)for(let i of [-1,1])part(i*1.012,wingY,back+.126,.028,.183,.381,dark,.01);
 let plate=canvas(320,80);plate.fillStyle='#0a0c10';plate.fillRect(0,0,320,80);plate.fillStyle='white';plate.font='italic 900 49px sans-serif';plate.textAlign='center';plate.fillText('A P E X',160,58);
 part(0,.412,back-.115,.548,.154,.025,dark,.009);add(model,grid(1,1,(u,v)=>[(.5-u)*.525,.342+.14*v,back-.13]),mat(0xffffff,.46,0,{map:tex(plate)}));
 fittings(type,kit,nose,back,cap,canopy,cut[3]);batch(model);}
 wheelhouses(model,type);wrapEnds(model,[2.34,2.44,2.34,2.36,2.4,2.14,2.313][type],[-2.06,-2.06,-1.99,-2.14,-2.17,-1.916,-2.122][type],type);
 steering(model,type);rolling(model,wheels,type,traffic);
 return {model,wheels};
}

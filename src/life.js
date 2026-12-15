import {newsFlight} from './aerial.js';
import {audience} from './crowd.js';
import * as T from 'three';
import {mat,add,grid,ring,bevel,batch,lit,random,TAU,canvas,tex} from './kit.js';
import {align,road,point,delta,route,wrap,inTunnel,angle,onDeck} from './routes.js';
const {sin,cos,abs,floor,min,max,PI}=Math;
export function life(root,type){
 const ticks=[],r=random(398),black=mat(0x191c29),glass=mat(0x1b3153,.14,.62),orange=mat(0xff5719),white=mat(0xdfe4ee),flash=lit(0xf3fbff,5),pink=lit(0xff1d68,3),blue=lit(0x42eaff,3),steel=mat(0x484d54,.38,.6);
 const group=(s,w,h)=>{let o=new T.Group();root.add(o);align(o,s,w,h);return o};
 function clones(parent,g,m,n){let o=new T.InstancedMesh(g,m,n);parent.add(o);o.frustumCulled=false;return o}
 function solid(profile,n=8){return grid(n,profile.length-1,(u,v,i,j)=>{let [w,h]=profile[j];return [cos(u*TAU)*w,h,sin(u*TAU)*w]})}
 const tmp=new T.Object3D();function move(g,i,x,y,z,a=0,b=0,c=0,k=1){tmp.position.set(x,y,z);tmp.rotation.set(a,b,c);tmp.scale.setScalar(k);tmp.updateMatrix();g.setMatrixAt(i,tmp.matrix);g.instanceMatrix.needsUpdate=true}
 function pennant(parent,x,y,z,id,c){const g=grid(9,1,(u,v)=>[0,.57*v,u*1.13]);const flag=add(parent,g,c,x,y,z);flag.castShadow=false;const pole=bevel(parent,x,y-.55,z,.034,2.31,.034,steel,.005);pole.castShadow=false;
 return t=>{for(let i=0;i<20;i++){let u=(i%10)/9;g.attributes.position.setX(i,u*.21*sin(t*6-7*u+id));g.attributes.position.setY(i,(i>9?.57:0)+u*.084*cos(t*5-4*u+id))}g.attributes.position.needsUpdate=true}}
 for(let z of [15,37]){let stand=group(z,8.85,0);let data=[];for(let row=0;row<6;row++)for(let k=0;k<31;k++)if(r()<.82)data.push([row*.96,row*.5+.51,k*.64-9.55,.82+.43*r(),r()*TAU]);let n=data.length;
 const animate=audience(stand,z,data);
 const flags=[];data.forEach(([x,y,s,h,p],i)=>{if(i%37===0){let g=new T.Group();stand.add(g);g.position.set(x-.26,y+1.55,s);flags.push([g,pennant(g,0,0,0,i,i%2?orange:white),p])}});
 ticks.push((s,q,t,ai,speed)=>{animate(s,q,t,ai,speed);if(stand.visible)for(let [g,update,off] of flags){g.rotation.z=.31*sin(t*4+off);update(t)}})}
 if(type!==2){
 const flock=new T.Group();root.add(flock);let birds=clones(flock,grid(2,1,(u,v)=>[(u-.5)*1.39,abs(u-.5)*.51,(v-.5)*.22+.38*abs(u-.5)]),mat(0x18171c),18);
 const roosts=type===1?[92,365,642,884]:[176,534,1005,1390];
 const flocks=roosts.map((at,i)=>{let mesh=i?clones(flock,birds.geometry,birds.material,18):birds;return {mesh,at,start:-100}});
 ticks.push((s,q,t)=>{for(let nest of flocks){const {mesh,at}=nest,dist=delta(at-s);mesh.visible=abs(dist)<150&&!inTunnel(s);if(!mesh.visible){nest.start=-100;continue}
 if(type===1&&dist<42&&dist>0&&nest.start<0)nest.start=t;
 mesh.count=q?18:7;
 for(let i=0;i<mesh.count;i++){
 const dir=i%2?1:-1,flight=nest.start<0?0:min(1,max(0,(t-nest.start-i*.026)/3));
 let p=type===1?point(at+i*.94+flight*14,dir*(6.6+flight*26+sin(i)),1.38+i*.13+flight*17):point(at+24*sin(.29*t+i*.14),-17+13*cos(.29*t+i*.14),12+sin(t+i)*2+i*.24);
 move(mesh,i,p.x,p.y,p.z,.32*sin(10*t+i),angle(at)+i*.03,.33*sin(t*3+i))}}});
 }
 if(type===0){
 ticks.push(newsFlight(root));
 const rocks=clones(root,solid([[.077,0],[.48,.24],[.334,.657],[0,.836]],6),mat(0x76564a),13);
 let flags=[];for(let z=50;z<route.length;z+=95){if(inTunnel(z))continue;let a=group(z,-6.31,0);flags.push([z,a,pennant(a,0,1.84,0,z,orange)])}
 ticks.push((s,q,t)=>{
 rocks.visible=q>0&&!inTunnel(s)&&!onDeck(s);for(let j=0;j<rocks.count&&rocks.visible;j++){let u=(t*.28+j*.132)%1,p=road(s+28+j*1.85,-6.8-u*5.6,2.1-7*u*u);move(rocks,j,p.x,p.y,p.z,t*3,j,t*4,.55+.41*sin(j))}for(let [z,a,fn] of flags){a.visible=abs(delta(s-z))<103;if(a.visible&&q)fn(t)}})
 }else if(type===1){
 const leaves=clones(root,grid(2,2,(u,v)=>[(u-.5)*.071,.012*sin(v*PI),(v-.5)*.115*sin(PI*u)]),mat(0xffffff),160);for(let i=0;i<160;i++)leaves.setColorAt(i,new T.Color([0xffaf36,0x66842c,0xb87d2a][i%3]));
 ticks.push((s,q,t)=>{leaves.count=[9,23,31][q];for(let i=0;i<leaves.count;i++){let u=(i*.316+t*.19)%1;let p=point(s+(i*7.15)%48,6.7*sin(i*5.93)+1.8*cos(t+i),.15+(1-u)*8);move(leaves,i,p.x,p.y,p.z,t*3,i+t,t+i)}})
 }else{
 const bridge=group(101,0,0),train=new T.Group();bridge.add(train);
 for(let n=0;n<4;n++){let x=n*9.5;bevel(train,x,7.84,0,9.43,2.87,3.44,white,.42);bevel(train,x,7.95,-1.715,8.9,1.22,.11,black);for(let i=0;i<8;i++)bevel(train,x-3.76+i*1.063,8.05,-1.781,.823,.77,.06,blue);bevel(train,x,7.14,-1.72,9.28,.169,.115,pink)}batch(train);
 const drones=[];for(let j=0;j<3;j++){let o=group(0,0,0);bevel(o,0,0,0,1.33,.254,.65,steel,.078);bevel(o,0,-.066,-.355,.551,.103,.06,pink);for(let k of [-1,1])ring(o,[[.39,.14],[.435,.14],[.435,.19],[.39,.19]],blue,k*.845,0,0,'y',16);batch(o);drones.push(o)}
 const signs=[];for(let z=120;z<route.length;z+=89){if(inTunnel(z))continue;let sign=group(z,z%2?9.8:-9.8,0);let ctx=canvas(512,172);ctx.fillStyle='#050b20';ctx.fillRect(0,0,512,172);ctx.fillStyle='#defaff';ctx.font='italic 900 64px Arial';ctx.fillText(z%2?'NIGHT RUN':'APEX / 07',42,92);ctx.fillStyle='#ff1382';for(let j=0;j<8;j++)ctx.fillRect(44+55*j,124,48,10);let m=new T.MeshBasicMaterial({map:tex(ctx),side:T.DoubleSide});bevel(sign,0,2.32,0,.26,6,.26,steel);add(sign,grid(1,1,(u,v)=>[(.5-u)*6,4.15+2*v,0]),m);sign.rotation.y+=z%2?-.48:.48;signs.push([sign,m,z])}
 const plaza=group(190,0,0);for(let k of [1,-1]){bevel(plaza,k*18,-.026,0,22,.18,73,steel);for(let i=-3;i<=3;i++){ring(plaza,[[.87,0],[.618,1.25],[.318,5.69]],glass,13*k,0,9*i,'y',9);ring(plaza,[[.39,5.51],[.47,5.74]],pink,13*k,0,9*i,'y',9)}}batch(plaza);
 ticks.push((s,q,t)=>{plaza.visible=abs(delta(s-190))<120;bridge.visible=abs(delta(s-101))<160;train.position.x=65-(t*18)%166;for(let [o,m,z] of signs){o.visible=abs(delta(s-z))<125;if(o.visible)m.color.setScalar(1.36+.69*sin(t*5+z))}drones.forEach((o,i)=>{o.visible=!inTunnel(s)&&i<q+1;o.position.copy(point(s+17+i*9,6*sin(t*.71+2*i),7.21+cos(t+3*i)));o.rotation.set(0,angle(s),sin(t+i)*.3)})})
 }
 return (s,q,t,ai,speed)=>ticks.forEach(fn=>fn(s,q,t,ai,speed));
}

// Coachwork only: sample the actual design curves instead of doubling every subdivision.
import * as T from 'three';
import {TAU,mat,grid,add,bevel,ring,batch,canvas,tex,mix} from './kit.js';
const {sin,cos,PI,abs,pow,sqrt}=Math;
export const steps=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n));
export function seam(root,path,r,m,closed=false,n=5){
 const c=new T.CatmullRomCurve3(path.map(a=>new T.Vector3(...a)),closed);
 const N=path.length===2?1:path.length<7?path.length*2:Math.ceil(path.length*1.14);
 return add(root,new T.TubeGeometry(c,N,r,n,closed),m)
}
let cell;
export function grille(){
 if(!cell){const c=canvas(256,128);c.fillStyle='#080b11';c.fillRect(0,0,256,128);
 for(let j=-1;j<=8;j++)for(let i=-1;i<=8;i++){
  let x=32*i+(j&1)*16,y=16*j;
  c.beginPath();for(let k=0;k<6;k++){let a=k*TAU/6+PI*.5;c.lineTo(x+15.9*cos(a)/.866,y+10.66*sin(a))}c.closePath();
  c.strokeStyle='#30353c';c.lineWidth=3.8;c.stroke();c.save();c.translate(0,.8);c.strokeStyle='#808990';c.lineWidth=1;c.stroke();c.restore()
 }cell=tex(c,true);cell.userData.fleet=true;cell.anisotropy=4}
 return mat(0xbfc6cb,.46,.43,{map:cell})
}
export function detailKit(kit,id){
 const {paint,metal,glass}=kit;
 // The base coat remains selectable; the enamel and optical covers have independent IOR/roughness.
 paint.clearcoat=[.91,.96,.78,.88,.94,.75,1][id];paint.normalScale.setScalar(id===4?.024:.038);
 paint.specularIntensity=.78;metal.roughness=id===4?.154:.242;metal.metalness=.88;
 glass.opacity=[.72,.76,.66,.66,.56,.61,.71][id];glass.clearcoat=.49;
 kit.lens=mat(0x8199ae,.094,.19,{name:'Lens',opacity:.165,transparent:true,depthWrite:false,envMapIntensity:1.38,forceSinglePass:true});
 return kit
}
// A closed opening: each section is a return, a lip or a recessed side wall.
export function bezel(root,point,sections,material,n=32){
 return add(root,grid(n,sections.length-1,(u,v,i,j)=>point(TAU*u,...sections[j])),material)
}
export const squircle=(a,k=.46)=>Math.sign(a)*abs(a)**k;
export function mirror(kit,s,x,y,z,edge){
 const {model,black,metal}=kit;
 const f=(a,k,h)=>[s*(x+.129*k*cos(a)),y+.059*k*sin(a)-.012*k*cos(a),z-h+.018*k*cos(a)];
 bezel(model,f,[[.81,-.032],[1,-.014],[1,0],[.92,.017],[.85,.019],[.8,.011]],edge,26);
 bezel(model,f,[[.87,.019],[.8,.021],[.78,.018]],black,26);
 bezel(model,f,[[.795,.018],[.5,.023],[0,.026]],metal,26)
}
export function handle(kit,s,p,classic=false){
 const {model,black,dark,paint,metal}=kit;
 const f=(a,k,h)=>[p[0]+s*h,p[1]+.029*k*squircle(sin(a),.72),p[2]+.104*k*squircle(cos(a),.68)];
 bezel(model,f,[[1,-.014],[1,.003],[.88,.008],[.75,.003]],paint,22);
 bezel(model,f,[[.91,.005],[.72,.003],[0,.004]],black,22);
 let path=steps(9,u=>[p[0]+s*(.006+.019*sin(PI*u)**.55),p[1]+.009,p[2]+.159*(u-.5)]);
 seam(model,path,.012,classic?metal:paint);seam(model,path.map(([x,y,z])=>[x,y-.011,z]),.004,dark)
}
export function steering(model,id){
 let pivot=new T.Group(),rim=new T.Group();model.add(pivot);pivot.add(rim);
 pivot.position.set(id<3?.469:.44,id<3?.919:.882,id<3?.465:.368);pivot.rotation.x=.304;
 const hide=mat(id===4?0x593328:0x11141a,.47,.12,{name:'Interior'});
 seam(rim,steps(32,u=>[.149*cos(u*TAU),.149*sin(u*TAU),0]).slice(0,-1),.017,hide,true,7);
 for(const a of [.094,PI-.094,1.5*PI])bevel(rim,.082*cos(a),.082*sin(a),0,.133,.027,.024,hide,.009).rotation.z=a;
 ring(rim,[[0,-.032],[.039,-.029],[.051,-.014],[.049,.023],[0,.037]],hide,0,0,0,'z',22);batch(rim);
 model.userData.turn=a=>rim.rotation.z=9.8*a;
}
// Coaxial projector: stepped graphite seat, polished bowl, dark cutoff and convex cap.
export function projector(root,kit,p,r,light,dir=1,N=24){
 const {black,rim,metal,lens}=kit;
 let emit=(m,profile)=>ring(root,profile.map(([k,h])=>[r*k,r*h*dir]),m,...p,'z',N);
 emit(black,[[0,-.42],[1,-.35],[1,.11],[.91,.17],[.83,.04]]);
 emit(metal,[[.921,.14],[.868,.18],[.81,.136],[.66,-.046],[.4,-.098]]);
 emit(rim,[[.68,-.04],[.57,.03],[.51,.11],[.39,.11]]);
 emit(light,[[.43,.112],[.278,.18],[0,.201]]);
 emit(lens,[[.775,.13],[.53,.265],[.28,.32],[0,.33]])
}

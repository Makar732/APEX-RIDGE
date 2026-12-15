import {canvas,tex,random} from './kit.js';
import * as T from 'three';
// Non-colour relief channels: aggregate, fissures, exposed grains.
export function wearMap(){
 const c=canvas(768,1024),r=random(198);c.fillStyle='#7f0000';c.fillRect(0,0,768,1024);
 for(let k=0;k<23000;k++){
  const x=r()*768,y=r()*1024,b=.46+2.48*r()**3,h=b*(.53+r());
  c.fillStyle=`rgb(${32+r()*160},0,0)`;c.fillRect(x,y,b,h);
  if(k%8===0){c.fillStyle='#3b0020';c.beginPath();c.ellipse(x,y,b*1.81,h*1.38,r()*3,0,6.29);c.fill();c.fillStyle=`rgb(${121+r()*99},0,${54+r()*190})`;c.beginPath();c.ellipse(x-.65,y-.77,b*1.25,h,r()*3,0,6.29);c.fill()}
 }
 function joint(x,y,a,n,w){
  for(let j=0;j<n;j++){
   const k=a+1.27*(r()-.5),u=x+Math.cos(k)*(3+12*r()),v=y+Math.sin(k)*(4+11*r());
   if(u<2||u>765||v<2||v>1021)break;
   c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.lineWidth=w*(1-j/n)+.52;c.strokeStyle='#2bd300';c.stroke();
   if(n>10&&r()<.13)joint(x,y,k+(r()>.5?1:-1),7,w*.57);x=u;y=v;
  }
 }
 for(let i=0;i<12;i++)joint(r()*768,r()*1024,r()*6.28,14+25*r(),.7+r()*1.65);
 const m=tex(c,true);m.colorSpace=T.NoColorSpace;m.anisotropy=2;return m
}
// Displace shared edge samples before splitting UV seams.
export function facets(p,idx,variant,close){
 const {sin,cos}=Math,pts=[],inds=[];
 function add([x,y,z]){
  const a=variant*2.81,xz=sin(x*8+z*5+a)*cos(7*y-2*z),band=sin(y*13+x*3.6+a)*.038;
  const notch=Math.max(0,1-Math.abs(x*3.8-y*2.7+.43*cos(a)))*Math.max(0,z+.31);
  const s=1+.116*xz+band-.21*notch;
  pts.push(x*s+.13*y*cos(a),y*(s-.11*sin(a))+.04*xz,z*s+.08*x*sin(a));return pts.length/3-1
 }
 const V=i=>p.slice(i*3,i*3+3),mid=(a,b)=>a.map((x,k)=>(x+b[k])*.5);
 for(let j=0;j<idx.length;j+=3){let A=V(idx[j]),B=V(idx[j+1]),C=V(idx[j+2]);const a=add(A),b=add(B),c=add(C);
  if(!close){inds.push(a,b,c);continue}
  const d=add(mid(A,B)),e=add(mid(B,C)),f=add(mid(C,A));inds.push(a,d,f,d,b,e,f,e,c,d,e,f)
 }return [pts,inds]
}

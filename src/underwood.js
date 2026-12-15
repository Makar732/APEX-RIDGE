// Understorey: axial pinnae, dogwood sprays, willow and glade seedlings.
import * as T from 'three';
import {random,TAU,canvas,tex,grid,clamp} from './kit.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const {sin,cos,abs,sqrt}=Math;
export function cover(s,w){
 const side=Math.sign(w);
 return clamp(.52+.30*sin(s*.062+side*1.81)+.19*sin(s*.172+side*.86)+.17*cos(.49*s+abs(w)*.6));
}
export function lamina(fern){
 const g=canvas(512,768),r=random(fern?159:1385);
 function vein(x,y,X,Y,width,c){g.lineWidth=width;g.strokeStyle=c;g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke()}
 function leaf(x,y,a,len,w,t){
  g.save();g.translate(x,y);g.rotate(a);g.beginPath();g.moveTo(0,0);
  for(const side of [1,-1])for(let j=0;j<=16;j++){
   let u=side>0?j/16:1-j/16;g.lineTo(u*len,(w*side*(j%2?.81:1)*Math.pow(sin(u*Math.PI),.72))-.14*u*u*len);
  }
  let ramp=g.createLinearGradient(0,w,len*.78,-w);ramp.addColorStop(0,`hsl(100 50% ${16+8*t}%)`);ramp.addColorStop(.56,`hsl(${77+21*r()} 48% ${24+13*t}%)`);ramp.addColorStop(1,`hsl(${64+23*r()} 58% ${39+14*t}%)`);g.fillStyle=ramp;g.fill();
  vein(0,0,len*.88,-len*.10,fern?1.5:2.4,'#bbbf678c');if(!fern)for(let j=1;j<6;j++)for(let s of [-1,1])vein(j*len/8,-.01*len*j,(j+.74)*len/8,w*.58*s-j*len*.013,1.1,'#b1bb6555');g.restore();
 }
 const axis=t=>252+12*sin(t*5);
 for(let j=0;j<40;j++){let t=j/40;vein(axis(t),766-t*708,axis(t+.025),766-(t+.025)*708,fern?5-3*t:11-8*t,fern?'#8f9844':'#79633f')}
 for(const side of [-1,1])for(let j=0;j<(fern?22:6);j++){
  const t=.066+(j+(side>0?.47:.12))*(fern?.041:.145),x=axis(t),y=765-708*t,a=-1.57+side*(1.19-t*.51+r()*.16);
  if(fern){const l=(.75+.25*r())*215*pow(1-t,.51);leaf(x,y,a,l,7+5*(1-t),r()*.6+t*.4)}
  else {const l=(171+r()*39)*(1-.46*t);vein(x,y,x+l*cos(a),y+l*sin(a),4,'#625432');
    for(let k=0;k<8;k++){let b=(k+.4)/9;leaf(x+b*l*cos(a),y+b*l*sin(a),a+(k%2?1:-1)*(.48+r()*.72),42+r()*49,14+19*r(),.36*t+.64*r())}}
 }
 leaf(axis(1),64,-1.51,61,16,.94);let m=tex(g);m.anisotropy=2;return m;
}
const pow=Math.pow;
export function fan(kind){
 const fern=kind==='fern',grass=kind==='g'||kind==='sward',wide=kind==='bush',r=random(fern?57:grass?622:wide?627:304);
 let parts=[];
 for(let j=0;j<(fern?15:grass?3:wide?8:6);j++){
  const a=2.4*j+.42*r(),h=fern?.22+.18*r():grass?.69+r()*.43:.59+.42*r(),spread=fern?.33+.28*r():grass?.16:.19+r()*.29;
  const roll=r()*1.25-.64;
  parts.push(grid(grass?1:wide?2:1,fern?4:grass?2:2,(u,v)=>{
   const w=(u-.5)*(fern?.157:grass?.58:wide?.52:.57),d=spread*(v*v*.71+.29*v)+w*roll*v;
   const y=fern?h*(v*1.9-v*v*(.91+spread))+.065*v:h*v-(grass?.12:.19)*v*v*spread+w*roll*v;
   return [d*cos(a)-w*sin(a),y,d*sin(a)+w*cos(a),u,v];
  }));
 }
 return mergeGeometries(parts);
}
// Layered granite. Large forms retain seams; chips have fewer rings.
export function granite(kind){
 const r=random(29547+kind*137),n=kind===0?6:10,shape=kind===2||kind===4?.38:.72;
 const a=Array.from({length:n},(_,i)=>TAU*(i+.28*r())/n),radii=a.map(()=>.79+r()*.27);
 const power=x=>Math.sign(x)*pow(abs(x),shape);
 const profile=kind===0?[[.8,-.43],[1,.05],[.53,.34]]:[[.78,-.68],[1,-.16],[.97,.05],[.84,.095],[.91,.146],[.79,.41],[.58,.52]];
 const rings=profile.map(([scale,h],j)=>a.map((ang,i)=>{
   const f=radii[i]*scale*(.98+.043*r()),x=f*power(cos(ang)),z=f*power(sin(ang));
   return [x+h*(kind%2?.34:-.21),h+(kind%2?.18:-.16)*x-.13*z+.084*sin(i*7+kind)+.057*r(),z*.81+.15*h];
 }));
 // Split UVs and crease normals on the lip. Blend normals within a face band.
 let p=[],uv=[],id=[];
 for(let j=1;j<rings.length;j++)for(let i=0;i<=n;i++){
   let k=p.length/3;
   for(let row of [j-1,j]){let v=rings[row][i%n];p.push(...v);uv.push(2.5*i/n,v[1]+.23*v[0])}
   if(i)id.push(k-2,k-1,k,k,k-1,k+1);
 }
 const crown=rings.at(-1),top=[.19,kind===0?.39:.56,-.11];
 for(let i=0;i<n;i++){let k=p.length/3;for(let v of [top,crown[(i+1)%n],crown[i]]){p.push(...v);uv.push(v[0],v[2])}id.push(k,k+1,k+2)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(id);g.computeVertexNormals();return g;
}

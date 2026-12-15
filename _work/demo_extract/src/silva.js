// R4 forest only. All levels are prefixes of the same scaffolding. Units:
// horizontal = crown width, vertical = height; station and eye in metres.
import * as T from 'three';
import {random,TAU,canvas,tex,grid,clamp} from './kit.js';
import {road,delta} from './routes.js';
const {sin,cos,abs,pow,PI}=Math;
// Photograph-free twig: secondary sprays, finer branchlets and needle pairs.
export function needles(fir){
 const c=canvas(1024,768),r=random(fir?8031:9137);
 const palette=fir?['#253822','#374f32','#536b3a','#758b46','#8f9d4d','#adba69']:['#293e2b','#3e5431','#607443','#819151','#9fa457','#beb870'];
 function line(x,y,X,Y,w,v){c.strokeStyle=v;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke()}
 c.lineCap='round';
 function shoot(x,y,a,l,f){
  const dx=cos(a),dy=sin(a);line(x,y,x+l*dx,y+l*dy,3,'#635036');
  for(let i=0;i<29;i++){
   const t=r(),p=x+l*t*dx,q=y+l*t*dy,k=a+(i%2?1:-1)*(.36+r()*1.08),s=(fir?13:19)*(1+r()*.94)*(1-.33*t);
   line(p,q,p+s*cos(k),q+s*sin(k),1.03+1.98*r(),palette[Math.floor(clamp(f*2+t*1.4+2.53*r(),0,5))]);
  }
 }
 const axis=x=>375+34*sin(x*.0048)-.018*x;
 for(let j=0;j<24;j++){let x=40*j;line(x,axis(x),x+40,axis(x+40),17-j*.62,'#5d4930')}
 for(let j=0;j<26;j++){
  const u=(j+r()*.6)/26,x=57+850*u,y=axis(x),s=j%2?1:-1,a=s*(.52+.66*r()),length=Math.min(920-x,(170+204*r())*(1-.45*u),300/abs(sin(a)));
  const X=x+length*cos(a),Y=y+length*sin(a);line(x,y,X,Y,7,'#62533a');
  for(let k=0;k<(fir?8:7);k++){
   const t=.1+.88*r(),p=x+(X-x)*t,q=y+(Y-y)*t,b=a+s*(k%2?.77:-.59)*(.47+r()),l=Math.min(973-p,346-abs(q-384),(fir?51:63)+r()*118);
   if(l>7)shoot(p,q,b,l,.53*t+.38*r());
  }
  shoot(X,Y,a,Math.max(14,Math.min(63,975-X,348-abs(Y-384))),.89);
 }
 for(let j=0;j<18;j++)shoot(820+r()*89,axis(870),r()*2-1,88+r()*22,.9);
 const m=tex(c);m.anisotropy=4;return m;
}
// Every removable surface has an attachment point and a detail tier.
class Skin {
 constructor(){this.p=[];this.uv=[];this.a=[];this.i=[]}
 sheet(nx,ny,origin,tier,sample){
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
   let u=i/nx,v=j/ny,[x,y,z,U=u,V=v]=sample(u,v),n=this.p.length/3;
   this.p.push(x,y,z);this.uv.push(U,V);this.a.push(...origin,tier);
   if(i*j)this.i.push(n-nx-2,n-nx-1,n,n-nx-2,n,n-1);
  }
 }
 finish(){let g=new T.BufferGeometry();for(const [key,data,n] of [['position',this.p,3],['uv',this.uv,2],['bud',this.a,4]])g.setAttribute(key,new T.Float32BufferAttribute(data,n));g.setIndex(this.i);g.computeVertexNormals();g.computeBoundingSphere();return g}
}
function habit(k,level,alpine){
 const fir=k===1,leaf=k===2,b=new Skin(),f=new Skin(),r=random(k*541+352),N=leaf?19:alpine?(fir?46:40):fir?40:34;
 const radius=leaf?.021:fir?.026:.031;
 const trunk=h=>[.013*sin(h*8)*h,h,.019*sin(h*5.5)*h];
 // Basal flutes, eccentric growth, a wandering leader. Identical at the LOD boundary.
 b.sheet(8,6,[0,0,0],0,(u,t)=>{
   let a=u*TAU,h=pow(t,1.6)*.988,[x,y,z]=trunk(h),R=radius*(1-.96*h+.56*Math.exp(-36*h))*(1+.14*sin(3*a+3*h)+.07*cos(2*a-h));
   return [x+R*cos(a),y,z-R*sin(a),u+.021*sin(3*a+h*11),h*(leaf?5:8)];
 });
 const spoke=(a,x,h,z)=>[x*cos(a)-z*sin(a),h,x*sin(a)+z*cos(a)];
 for(let j=0;j<N;j++){
  const t=(j+.42)/N,a=2.399963*j+.49*sin(j*16.2+k)+r()*.36,base=leaf?.43:fir?.084:.36;
  const h=base+(.983-base)*t+.013*sin(j*4.32),L=(leaf?.28:fir?.535:.48)*pow(1-t,leaf?.24:fir?.73:.42)*(.68+.48*r())+.028;
  const hang=(fir?-.173:.06)+(.22*r()-.12)+t*.24,turn=(r()-.5)*.62,bank=(r()-.5)*(alpine?1.93:1.56);
  const tier=j%3===1?1:0;if(level<tier)continue;
  const at=(p,lift=0,lateral=0)=>{
   const axis=trunk(h),d=spoke(a,L*p,h+L*(hang*p+.26*p*(p-1)+lift)*(fir?.52:.34),L*(turn*p*p+lateral));
   return [axis[0]+d[0],d[1],axis[2]+d[2]];
  };
  if(leaf){
   f.sheet(3,2,at(0),tier,(u,v)=>{
    const x=(u-.5)*(.29+.16*sin(9*j)**2),z=L+.098*sin(PI*u)-.14*v;
    return [...spoke(a,x,h+(v-.57)*.365+.045*sin(4*u+j),z),((j%3)+.008+u*.984)/3,v];
   });
  }
  else {
   // Tangential fan, pendent skirt and offset shoots describe a volume, not crossed quads.
   function spray(start,len,side,roll,w,depth,detail){
    if(level<detail)return;
    f.sheet(depth,1,at(start),detail,(u,v)=>{
     const l=(v-.5)*w*(alpine?1.12:1)*(.89-.22*u+.13*sin(u*3)),twist=roll+u*.46*sin(a);
     return at(start+len*u,l*sin(twist)-abs(side)*.29*u+.1*sin(u*4),side*u+l*cos(twist));
    });
   }
   spray(alpine?-.025:.02,1,0,bank,fir?.94:.91,2,tier);
   spray(.05,.9,.16*sin(j*21),bank+1.34,.58,2,1);
   for(const side of [-1,1])spray(.26,.61,side*.30,bank+side*1.01,.51,1,2);
   if(j%2===0)spray(.44,.63,.16*cos(a),bank-.98,.55,2,2);
  }
  if(level>=1&&(j%3===0||alpine&&!leaf&&j%3===2)){
   b.sheet(3,1,at(0),1,(u,v)=>[...at(v*.78,.017*cos(TAU*u)*(1-.84*v),.016*sin(TAU*u)*(1-.84*v)),.34*u,v]);
  }
 }
 if(alpine&&!leaf){
  // The ridge exposes the leader against open sky. Short sprays bridge the top gap.
  for(let j=0;j<5;j++){
   const a=j*TAU/5,h=.928+.009*j;
   f.sheet(2,1,trunk(h),0,(u,v)=>{const p=trunk(h+.055*u),q=spoke(a,.06*u,0,(v-.5)*.083);
    return [p[0]+q[0],p[1]+.027*(v-.5),p[2]+q[2],u,v];});
  }
 }
 if(level===2){
  for(let j=0;j<7;j++){
   const a=j*2.4,kink=.039*sin(j*13.92),reach=.119+.052*cos(j*8.75);
   b.sheet(4,3,trunk(.035),2,(u,v)=>{const R=.017*(1-v*.93);return [...spoke(a,.012+v*reach,.052*(1-v)**2+.015+R*.57*cos(u*TAU),R*sin(u*TAU)+kink*sin(v*4)),u*.55,v]});
  }
  for(let j=0;j<(fir?4:12);j++){
   const h=.078+(fir?.012:.021)*j,a=j*2.39;
   b.sheet(3,1,trunk(h),2,(u,v)=>[...spoke(a,v*(.095+.069*sin(j*5)),h+.012*v*sin(a)+.002*(1-.9*v)*cos(TAU*u),.004*(1-.9*v)*sin(TAU*u)),u*.19,v]);
  }
 }
 return [b.finish(),f.finish()];
}
// Same deformation for wood and foliage. Never send a twig to a different
// position merely because a new representation has entered the draw list.
function growMaterial(m,state,k){
 const prev=m.onBeforeCompile;m.defines={...m.defines,SILVA_KIND:k};
 m.onBeforeCompile=function(sh,renderer){
  prev.call(this,sh,renderer);sh.uniforms.woodEye=state.eye;sh.uniforms.woodRange=state.band;
  sh.vertexShader='attribute vec4 bud;uniform vec3 woodEye;uniform vec2 woodRange;\n'+sh.vertexShader.replace('#include <project_vertex>',`
    vec3 home=instanceMatrix[3].xyz;
    float dd=distance(home,woodEye);
    float maxD=bud.w>1.5?woodRange.x:woodRange.y;
    float unfold=bud.w<.5?1.:1.-smoothstep(maxD*.62,maxD-.15,dd);
    transformed=mix(bud.xyz,transformed,unfold);
    float seedV=dot(home.xz,vec2(1.317,.815));
    float crownY=clamp(transformed.y,0.,1.);
    float shape=sin(seedV*1.73);
    float armLen=length(transformed.xz);
    float outer=smoothstep(.018,.126,armLen);
    float lean=sin(seedV+.62);
    transformed.xz*=1.+outer*(.22*shape*(1.-1.85*crownY)+.15*sin(seedV+crownY*29.));
    transformed.xz+=vec2(.052*lean,.039*cos(seedV))*crownY*crownY;
    // A rigid ecotype per site, shared by both meshes across all distances.
    // Radial growth interpolates to zero near the trunk, not at the LOD border.
    float form=fract(seedV*.721);
    float limbs=outer*smoothstep(.068,.22,crownY);
    #if SILVA_KIND == 0
     // Tall umbrella, broad windswept, or ordinary pine.
     if(form<.30){
      transformed.y+=limbs*.32*(1.-crownY);
      transformed.xz*=1.+limbs*(.74*crownY-.34);
     }else if(form>.69){
      transformed.xz*=1.+limbs*(.34-.32*crownY);
      transformed.x+=.092*limbs*lean;
      transformed.y-=limbs*.103*(1.-crownY);
     }
     transformed.y+=outer*(.093*shape*(1.-crownY)+.024*sin(seedV+11.*crownY))*smoothstep(.09,.31,crownY);
    #elif SILVA_KIND == 1
     // Columnar spruce, drooping skirt, or open taper.
     if(form<.36){transformed.xz*=1.+limbs*(.34*crownY-.39);}
     else if(form>.71){
      transformed.xz*=1.+limbs*(.41-.61*crownY);
      transformed.y-=limbs*armLen*.145;
     }
     transformed.y+=outer*(.074+.065*shape)*(1.-crownY)*smoothstep(.062,.155,crownY);
    #endif
    #include <project_vertex>`);
 };
}
export function nursery(root,alpine=false){
 const state={eye:{value:new T.Vector3()},band:{value:new T.Vector2()}},packs=[];
 function add(k,cells,bark,leaf,shadow){
  const models=[0,1,2].map(l=>habit(k,l,alpine));growMaterial(bark,state,k);growMaterial(leaf,state,k);
  for(const cell of cells.values())if(cell.kind===k){
   const n=cell.items.length;
   const shaft=new T.InstancedMesh(shadow,bark,n);
   cell.items.forEach(([m,c],i)=>{shaft.setMatrixAt(i,m);shaft.setColorAt(i,c)});
   shaft.castShadow=true;shaft.onBeforeRender=()=>{shaft.count=0};shaft.onAfterRender=()=>{shaft.count=n};shaft.name='R4 shadow';root.add(shaft);
   const bins=models.map(([stem,crown],l)=>{
    const wood=new T.InstancedMesh(stem,bark,n),tips=new T.InstancedMesh(crown,leaf,n);
    wood.instanceColor=new T.InstancedBufferAttribute(new Float32Array(n*3),3);
    tips.instanceColor=wood.instanceColor;tips.instanceMatrix=wood.instanceMatrix;
    wood.receiveShadow=true;tips.renderOrder=1;wood.name=`EO:bole${k}.${l}`;tips.name=`EO:crown${k}.${l}`;
    root.add(wood,tips);return {wood,tips,ids:new Int32Array(n).fill(-1),used:0};
   });
   packs.push({cell,bins,shaft,k});
  }
 }
 function tick(s,q){
  const hi=[0,29,44][q],mid=[55,77,108][q],reach=[144,204,234][q],eye=state.eye.value;
  eye.copy(road(s-7.45,0,2.8));state.band.value.set(hi,mid);
  for(const {cell,bins,shaft} of packs){
   const D=abs(delta(s-cell.s));shaft.visible=q>0&&D<(q===2?57:44);
   if(D>reach+25){for(const b of bins)b.wood.visible=b.tips.visible=false;continue}
   for(const b of bins){b.used=0;b.dirty=false}
   for(let j=0;j<cell.items.length;j++){
    const [M,tint,z]=cell.items[j];if(abs(delta(s-z))>=reach||!q&&j>=Math.ceil(cell.items.length*.56))continue;
    const a=M.elements,ds=(eye.x-a[12])**2+(eye.y-a[13])**2+(eye.z-a[14])**2;
    const bin=bins[ds<hi*hi?2:ds<mid*mid?1:0],i=bin.used++;
    if(bin.ids[i]!==j){bin.ids[i]=j;bin.wood.setMatrixAt(i,M);bin.wood.setColorAt(i,tint);bin.dirty=true}
   }
   for(const {wood,tips,used,dirty} of bins){
    wood.visible=tips.visible=used>0;
    if(dirty){wood.instanceColor.needsUpdate=wood.instanceMatrix.needsUpdate=true}
    if(used!==wood.count||dirty){wood.count=tips.count=used;if(used){tips.computeBoundingSphere();tips.boundingSphere.radius+=3;wood.boundingSphere=tips.boundingSphere}}
   }
  }
 }
 return {add,tick};
}

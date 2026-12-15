import {add,grid,mix,ring,TAU} from './kit.js';
import {steps,seam,grille,bezel,squircle as sq,projector} from './coachTrim.js';
const {sin,cos,abs,PI,exp}=Math;
// Use the same transverse sections for the painted return, grille edge and inlet throat.
export function fascia(id,k,nose,back,cap){
 const {model,paint,black,dark,rim,metal,lens,led,red,redHot}=k,rs=id===1,x=id===2;
 const surface=(n,m,f,mat)=>add(model,grid(n,m,f),mat),edge=(f,r,m,n=26)=>seam(model,steps(n,f),r,m);
 const mesh=grille();
 const mouth=(a,b,h)=>{
  const t=sq(sin(a),rs?.41:x?.32:.54),u=sq(cos(a),rs?.52:.46);
  return [(x?.458:rs?.49:.42)*b*u*(1+(x?.028:rs?.095:-.135)*t),[.318,.304,.375][id]+[.116,.105,.148][id]*t*b,nose+.081+h-.014*u*u*b*b]
 };
 // Radiused pressed edge and shadow line. The mesh lies at the rear, not at the lip.
 bezel(model,mouth,[[1.26,-.063],[1.18,.027],[1.12,.052],[1.055,.067],[1,.071]],paint,52);
 bezel(model,mouth,[[1.037,.079],[1,.084],[.967,.069],[.914,.001]],x?rim:dark,52);
 surface(52,3,(u,v)=>{let p=mouth(TAU*u,v*.965,0);return [...p,p[0]*3.65,p[1]*6]},mesh);
 // Fill the four corners outside the superellipse grille with a continuous bezel.
 const face=(a,b,h)=>{let [X,Y,Z]=mouth(a,b,h);return [X,Y,Z]};
 bezel(model,face,[[.98,.013],[.98,-.036]],black,48);
 if(x){for(let j=-1;j<2;j++)edge(u=>[(u-.5)*.899,.371+j*.065,nose+.099-.014*(2*u-1)**2],.014,rim,16)}
 for(let s of [-1,1]){
  const duct=(a,b,h)=>{let v=sq(sin(a),.56),u=sq(cos(a),.55),r=rs?.106:x?.116:.14;
   let t=(rs?.746:x?.718:.692)+r*b*u+[.034,.046,.008][id]*v;
   return [s*t,(x?.375:rs?.306:.315)+(x?.123:rs?.093:.116)*b*v+.022*u,nose+.081+h-.012*u*b]
  };
  bezel(model,duct,[[1.296,-.088],[1.26,.006],[1.16,.054],[1.09,.067],[1,.068]],paint,34);
  bezel(model,duct,[[1.01,.071],[.901,.051],[.82,-.003],[0,-.003]],black,34);
  for(let j=0;j<(x?2:3);j++)surface(9,3,(u,v)=>{let t=j-(x?.5:1),a=u*2-1;return [s*((rs?.746:x?.718:.692)+a*(rs?.089:x?.097:.114)+t*(x?.005:.016)),(x?.374:rs?.295:.305)+t*(x?.068:.051)+.021*a+.017*v,nose+.111-.014*a+.011*sin(v*PI)]},x?metal:rim);
  // Follow the wing crest from the front row of projectors back into the shoulder.
  const T=[.51,.51,.602][id];
  const lamp=(u,v,h=0)=>{let a=.47+u*.374;
   return [s*a,T+.073*u**2+(v-.5)*(.129+.051*sin(u*PI))-.014*(1-u)**4,nose+.081-.035*u**3+h]};
  const frame=(a,b,h)=>lamp(.5+.512*b*sq(cos(a),.53),.5+.51*b*sq(sin(a),.49),h);
  bezel(model,frame,[[1.22,-.105],[1.165,-.021],[1.086,.011],[1,.024]],paint,42);
  bezel(model,frame,[[1.02,.024],[.972,.026],[.923,.019],[.883,-.009],[0,-.01]],black,42);
  bezel(model,frame,[[.94,.024],[.89,.022]],rim,40);
  for(let j=0;j<(rs||x?2:3);j++){
   let u=(j+.71)/(rs||x?2.7:3.69),p=lamp(u,.46,.004);
   if(rs){let slot=(a,b,h)=>[p[0]+s*b*.064*sq(cos(a)),p[1]+b*.036*sq(sin(a))+.008*cos(a),p[2]+h];
    bezel(model,slot,[[1,0],[.91,.018],[.79,.02],[.71,.008],[0,.009]],rim,20); bezel(model,slot,[[.697,.016],[.652,.019],[.51,.018]],led,20);
    surface(6,1,(a,b)=>[p[0]+s*(a-.5)*.059,p[1]+(b-.5)*.012+.006*(a-.5),p[2]+.018],led)
   }else projector(model,k,p,x?.052:.0435,led,1,24);
   if(j)edge(v=>lamp(u-(x||rs?.184:.136),.152+.65*v,.013),.004,rim,5)
  }
  edge(t=>lamp(.051+.891*t,.866,.029),rs?.007:.005,led);
  if(x)edge(t=>lamp(.906,.141+.72*t,.031),.011,led);
  bezel(model,frame,[[.977,.031],[.77,.042],[.48,.052],[0,.056]],lens,42);
  // The headlight blade shares the hood parametrisation (no free-standing LED rods).
  const blade=(u,v,h=0)=>{let z=mix(nose-(rs?.477:x?.271:.486),nose-.005,u),p=cap(z,s*mix(.765-.196*u,.811+.151*u,v));p[1]+=.008+h;return p};
  surface(17,7,(u,v)=>blade(u,v),black);
  surface(16,6,(u,v)=>blade(u,v,.009+.017*sin(PI*v)),lens);
  for(let j=0;j<(rs?4:3);j++)surface(6,1,(u,v)=>blade(.36+(rs?.142:.185)*j+.092*u+.045*v,.172+v*.672,.012),rim);
  edge(t=>blade(t,.083,.014),rs?.009:.006,led);edge(t=>blade(t,.94,.011),.005,dark);
  for(let j=0;j<3&&!x;j++)edge(t=>[s*(1.058+.008*sin(PI*t)),.338+.077*j+.035*t,-.773+.23*t],.009,rs?rim:dark,4);
  // Unbroken rear lamp carrier, with separate covered optical cells.
  if(rs){for(let a of [.49,.795]){
   const socket=(t,b,h)=>[s*a+b*.136*cos(t),.65+b*.136*sin(t),back-.122-h];
   bezel(model,socket,[[1,.004],[1,.029],[.934,.055],[.856,.05],[.806,.015]],black,36);
   bezel(model,socket,[[.877,.053],[.841,.052]],rim,36);
   bezel(model,socket,[[.791,.023],[.705,.037],[.572,.035],[.506,.012]],red,36);
   bezel(model,socket,[[.655,.038],[.581,.038]],redHot,36);
   bezel(model,socket,[[.523,.023],[.33,.016],[0,.011]],dark,32);
   bezel(model,socket,[[.871,.054],[.61,.062],[0,.068]],lens,36)
  }}else{
   const bar=(u,v,h)=>[s*(.192+.692*u),.66+.042*u**3+(v-.5)*.152,back-.134-h+.011*u**5];
   surface(26,4,(u,v)=>bar(u,v,.003),black);
   for(let j of [0,1]){let y=.252+j*.429;
    surface(24,2,(u,v)=>bar(u,y+v*.207,.014),red);edge(t=>bar(t,y+.1,.019),.007,redHot,20)
   }
   for(let j=1;j<12;j++)edge(t=>bar(j/12,.126+.74*t,.022),.003,dark,2);
   surface(24,5,(u,v)=>bar(u,v,.022+.016*sin(PI*v)),lens);
   edge(t=>bar(t,1,.017),.013,paint);
   if(x){let side=(u,v,h)=>[s*(.846+.075*u),.568+.318*v,back-.142-h+.012*u];
    surface(3,8,(u,v)=>side(u,v,.015),black);for(let i=0;i<5;i++)surface(4,1,(u,v)=>side(.08+u*.84,.047+i*.184+v*.12,.025),i===1?metal:red);
    surface(4,6,(u,v)=>side(u,v,.034+.009*sin(u*PI)),lens)}
  }
 }
 // Cambered lower lips with returns to the floor and side channels.
 for(let d of [1,-1]){let z=d>0?nose:back;
  let shape=(u,v)=>{let a=u*2-1,t=abs(a),B=rs?.24:x?.147:.194;return [a*(d>0?.931:.991)*(1-.027*v),.115+.064*v+.047*t**6+(x?.042:0),z+d*(B-.217*t**6+.016*sin(PI*v)-.056*v)]};
  surface(42,4,shape,x?rim:dark);edge(u=>shape(u,.961),.009,x?metal:paint,36);
  surface(42,1,(u,v)=>{let p=shape(u,0);p[2]-=d*.297*v;return p},black)
 }
}
// Bend the complete fascia as one stamping. No wheel or suspension coordinates are affected.
export function wrapEnds(model,nose,back,id){
 for(const p of model.userData.outlets||[])p.z+=[.081,.074,.086,.051,.087,.049,.107][id]*p.x**4;
 for(let o of model.children){if(!o.isMesh)continue;let g=o.geometry,p=g.attributes.position,N=g.attributes.normal;
  for(let i=0;i<p.count;i++){let z=p.getZ(i),x=p.getX(i),front=z>0,t=front?z-nose:back-z;
   if(t<-.344)continue;let u=Math.min(1,(t+.344)/.39),a=Math.min(1.13,abs(x)),k=(front?[.173,.182,.151,.097,.096,.076,.176]:[.081,.074,.086,.051,.087,.049,.107])[id];
   const h=k*a**4,sign=front?1:-1,blend=u*u*(3-2*u),dx=-sign*4*k*x**3*blend,dz=1-h*6*u*(1-u)/.39;
   p.setZ(i,z-sign*h*blend);
   let nz=N.getZ(i)/dz,nx=N.getX(i)-dx*nz,ny=N.getY(i),len=Math.hypot(nx,ny,nz)||1;N.setXYZ(i,nx/len,ny/len,nz/len)
  }
 }
}
// Reserve the swept tyre envelope in the original stampings. Vetra's low centre line
// stays flat: only the shoulder rises above the wheel. No change to mount travel.
export function wheelhouses(model,id){
 const smooth=u=>{u=Math.max(0,Math.min(1,u));return u*u*(3-2*u)};
 function ordinate(x,y,z){let a=abs(x),d=Math.min(abs(z+1.314),abs(z-1.485));if(a<.55||y<.28||d>.46)return y;
  let A=smooth((a-(id===3?.56:.681))/(id===3?.261:.146))*smooth((1.18-a)/.061)*smooth((y-.28)/.252)*smooth((.46-d)/.087);
  let minY=(id===3?.524:.504)+Math.sqrt(Math.max(.003,.403*.403-d*d));
  let q=minY-y,k=.087;return y+A*.856*(q < -k?0:q>k?q:(q+k)*(q+k)/(4*k));
 }
 for(let o of model.children){if(!o.isMesh)continue;
  let g=o.geometry,p=g.attributes.position,n=g.attributes.normal;
  for(let i=0;i<p.count;i++){
   let x=p.getX(i),y=p.getY(i),z=p.getZ(i),h=ordinate(x,y,z);if(h===y)continue;
   let D=.0005,dx=(ordinate(x+D,y,z)-h)/D,dz=(ordinate(x,y,z+D)-h)/D,dy=Math.max(.09,(ordinate(x,y+D,z)-h)/D);
   const Y=n.getY(i)/dy,X=n.getX(i)-dx*Y,Z=n.getZ(i)-dz*Y,L=Math.hypot(X,Y,Z)||1;
   p.setY(i,h);n.setXYZ(i,X/L,Y/L,Z/L)
  }
 }
}

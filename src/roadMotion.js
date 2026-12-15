import {height,width} from './routes.js';
const {sin,cos,abs,max,min}=Math;
const ease=x=>(x=min(1,max(0,x)),x*x*(3-2*x));
// Relative station, radius and final lateral position. Separate corridors keep
// blocks apart on the narrow forest sections. Debris never enters this list.
const field=[[-4.1,.31,3.5],[-3.28,.43,1.34],[-2.52,.84,3.51],[-1.39,.48,2.1],[-.46,.73,4.22],[.12,.86,1.87],[1.35,.51,3.35],[2.32,.42,.95],[3.19,.78,3.08],[4.04,.33,1.67]];
export const limbs=[[1.06,1.08,.46,.18],[1.87,-1.23,.72,.27],[2.9,.95,.69,.25],[3.62,-.94,.65,.18],[4.34,.68,.51,.2]];
export function rockPath(e,t,box){
 const w=width(e.target);e.rocks??=field.map(()=>({}));
 for(let j=0;j<field.length;j++){
  const [z,r,d]=field[j],b=e.rocks[j],delay=.05*((j*7)%10),time=t-delay,land=.69+(.036*(j%4));
  const u=max(0,time/land),a=time-land,skid=min(1,max(0,a/.69)),roll=1-(1-skid)**2;
  const start=9.8+.7*sin(32*j),first=d+1.44+.36*cos(j),x=w*(start+(first-start)*min(1,u)**1.44+(d-first)*roll)+6*ease((t-4.3)/1.4);
  // Ballistic impacts with progressively shorter rebounds.
  let lift=4.9*max(0,1-u*u),bounce=a;
  for(const duration of [.39,.201,.102]){if(bounce>=0&&bounce<duration)lift=11.6*bounce*(duration-bounce);bounce-=duration}
  const floor=height(e.target+z,x)-height(e.target,x)-z*(height(e.target+1)-height(e.target-1))*.5;
  Object.assign(b,{x,z,r,y:floor+lift,rise:lift,a,land,angle:(start*w-x)/r,first:first*w});
  if(lift<1.35&&x<6.45*w+r)box(x,z,r,r,0,true);
 }
}
export function trunkPath(e,t,box){
 const w=width(e.target),f=min(1,max(0,(t-.17)/1.03));
 e.tilt=(Math.PI*.5+.031)*f*f-.047*Math.exp(-9*max(0,t-1.2))*abs(sin(17*max(0,t-1.2)));
 e.y=.295-2*ease((t-4.4)/.7);const s=sin(e.tilt),c=cos(e.tilt),base=-5.75*w;
 if(e.y<-.3)return;
 for(let i=0;i<17;i++){
  let u=(i+.5)/17,r=.287-.19*u,y=e.y+5.35*u*w*c;
  if(y-r<1.42&&y+r>0)box(base+5.35*u*w*s,0,5.35*w*s/34+.025,r);
 }
 for(const [h,z,dy,lift] of limbs){for(let i=1;i<=6;i++){
  const u=i/6,along=(h+dy*u)*w,y=e.y+along*c+lift*u*s;
  if(y>.01&&y<1.47)box(base+along*s-lift*u*c,z*u,.108-.047*u,.127);
 }}
}
export function truckPath(e,t,box){
 const w=width(e.target),u=min(1,t/1.58),leave=ease((t-8)/3);
 e.focus+=min(61,t*5.3);e.x=2.92*w+5*(1-ease(u))+6*leave;
 e.turn=-.62*sin(u*Math.PI)+.54*sin(Math.PI*min(1,max(0,(t-8)/3)));
 e.travel=e.focus-e.target+1.66*ease(u)+2*leave;
 for(const [z,x,l] of [[2.1,1.105,1.14],[-1.13,1.19,2.055]])box(e.x+sin(e.turn)*z,cos(e.turn)*z,x,l,e.turn);
}
// SAT for the oriented car and each rigid obstacle; circles use closest point.
export function overlaps(dx,dz,yaw,x,z,a,round){
 const c=cos(yaw),s=sin(yaw),p=abs(dx*c+dz*s),q=abs(dx*s-dz*c);
 if(round)return max(0,p-.99)**2+max(0,q-2.19)**2<=x*x;
 const C=abs(cos(a-yaw)),S=abs(sin(a-yaw));
 if(p>.99+x*C+z*S||q>2.19+x*S+z*C)return false;
 return abs(dx*cos(a)+dz*sin(a))<=x+.99*C+2.19*S&&abs(dx*sin(a)-dz*cos(a))<=z+.99*S+2.19*C;
}

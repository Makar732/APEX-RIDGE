import {delta,width} from './routes.js';
const {min,max,abs,sin,cos,sign}=Math;
const cap=(v,n)=>max(-n,min(n,v));
// Velocities at a contact patch in track coordinates. Positive x = left.
export function contact(a,b,dt){
 const player=b.wheels!=null;
 const x=b.x-a.x,z=delta(b.z-a.z);
 if(abs(z)>5.25||abs(x)>4.2)return 0;
 const yaw=player?b.yaw:b.slide, c=cos(yaw), s=sin(yaw);
 const px=2.12+min(.77,abs(s)*1.06)+min(.48,abs(a.slide)*.79)-abs(x),pz=4.56-.8*abs(s)-abs(z);
 if(px<=0||pz<=0)return 0;
 const side=px<pz, nx=side?sign(x)||1:0,nz=side?0:sign(z)||1;
 const ma=a.mass,mb=player?(b.setup?.mass||1380):b.mass,ia=ma*1.78,ib=player?2360*(mb/1380):mb*1.78;
 const bx=player?b.speed*s+b.side*c:b.vx,bz=player?b.speed*c-b.side*s:b.v;
 // Rounded bumpers deflect an offset rear hit. Limit leverage to the overlap.
 const arm=cap((z*nx-x*nz)*.5,side?1.48:.86),wa=a.spin,wb=player?b.rate:b.spin;
 const closing=(a.vx-bx)*nx+(a.v-bz)*nz+(wa+wb)*arm;
 const inv=1/ma+1/mb;
 const j=max(0,closing)*1.13/(inv+arm*arm*(1/ia+1/ib));
 const tang=cap(((a.vx-bx)*nz-(a.v-bz)*nx)/inv,j*.095);
 const kick=!side&&abs(x)>.08?cap(x*.12,.17)*j:0;
 const jx=nx*j+nz*tang+kick,jz=nz*j-nx*tang;
 const corr=min(.38,max(0,min(px,pz)-.005)*.67)/inv;
 a.x-=nx*corr/ma;a.z-=nz*corr/ma;b.x+=nx*corr/mb;b.z+=nz*corr/mb;
 a.vx-=jx/ma;a.v-=jz/ma;a.spin=cap(a.spin-arm*j/ia,3.8);
 if(player){
  b.speed+=(jx*s+jz*c)/mb;b.side+=(jx*c-jz*s)/mb;b.rate=cap(b.rate-arm*j*.36/ib,1.35);
  b.bump=max(b.bump,min(.87,j/9900));if(j>3100)b.hitPulse=max(b.hitPulse,min(.47,j/42000));
 }else{b.vx+=jx/mb;b.v+=jz/mb;b.spin=cap(b.spin-arm*j/ib,3.8)}
 if(j>1700){a.recover=.45;if(!player)b.recover=.45}
 return j;
}
export function steerBot(a,want,dt,drift,wide=false){
 const stunned=a.recover>0;
 a.recover=max(0,a.recover-dt);
 const aim=cap((want-a.x)*2.34,a.id===0?4.9:3.9);
 a.vx+=cap(aim-a.vx,dt*(stunned?3.8:10.3));
 a.x+=dt*a.vx;
 const edge=(wide?5.83:5.62)*width(a.z)-1.13;
 if(abs(a.x)>edge){a.x=sign(a.x)*edge;a.vx*=-.26;a.spin*=.78}
 a.spin+=dt*(-(stunned?2.4:5.9)*a.spin-(stunned?3:12)*a.yaw);
 a.yaw=cap(a.yaw+a.spin*dt,1.4);
 a.slide=a.yaw+drift+cap(Math.atan2(a.vx,max(8,a.v)),.24);
}

import {bend,delta,width} from './routes.js';
const {abs,min,max,sign}=Math,clip=(x,a,b)=>min(b,max(a,x));
// Temperaments: look time, extra clearance, preferred apex, commitment, corner bias.
const modes=[['sport',1.24,.12,1.28,2.65,.017],['steady',1.06,.85,.87,2.8,-.006],['active',1.18,.42,1.06,2.52,.008],['careful',.92,1.65,.63,3.12,-.021],['active',1.32,.5,1.15,2.68,.003]];
export function lineup(h){
 for(const a of h.ai){a.style=modes[a.id][0];
 a.apex=a.x;a.intent=a.x;a.waitUntil=0;a.curveBias=1;a.gapPlus=modes[a.id][2];
 }
}
// A short horizon rejects both a closing car behind and another car aiming for this lane.
export function room(a,traffic,x,ignore){
 for(const b of traffic){if(b===a||b===ignore)continue;
 const dz=delta(b.z-a.z);if(abs(dz)>34)continue;
 for(let i=0;i<3;i++){
 const t=.32+i*.45,z=dz+(b.v-a.v)*t;if(z>7.8+a.gapPlus||z< -6.2)continue;
 const bx=b.x+clip((b.vx||0)*t,-1.9,1.9),ax=a.x+(x-a.x)*min(1,t*1.12);
 if(abs(ax-bx)<2.48||i===2&&b.cool>a.clock&&abs(b.passX-x)<2.5)return false;
 }}return true;
}
export function plan(a,traffic,t,w,attack){
 const [,look,pad,aim,hold,pace]=modes[a.id],s=a.z,v=a.v;
 const near=bend(s+max(6,v*.45)),far=bend(s+max(13,v*look)),turn=clip(near*49-far*19,-1,1);
 a.apex=clip((1.56+.64*a.lane)*w+turn*aim+.29*Math.sin(s*.027+a.phase),-1.35*w,3.45*w);
 a.curveBias=1+pace*min(1,abs(near)*68)+.012*Math.sin(a.phase+s*.016);
 let front,dist=42;for(const b of traffic){if(b===a)continue;const d=delta(b.z-s);if(d>0&&d<dist&&abs(b.x-a.x)<2.75){front=b;dist=d}}

 if(!front||t<2.1||a.recover||a.err||a.cool>t||t<a.waitUntil)return;
 const closing=v-front.v;
 if(dist>max(12,look*v*(.54+.34*attack)+max(0,closing)*1.45)||closing<pad-.98&&front.v>6)return;
 const narrow=min(w,width(s+14),width(s+28));let score=-Infinity,best=0;
 for(const side of [-1,1]){
 const x=clip(front.x+side*(2.86+.16*pad),-(5.12*narrow-3.88),3.82*narrow);
 if(abs(x-front.x)<2.57||!room(a,traffic,x,front))continue;
 const gain=-abs(x-a.x)-.46*abs(x-a.apex)+.29*side*sign(near)-.16*abs(x);
 if(gain>score){score=gain;best=x}}
 if(score> -Infinity){a.passX=best;a.cool=t+hold;a.waitUntil=a.cool+.46+pad*.24;a.plan='attack'}
}
export function guide(a,want,t,dt,urgent){
 // Filter the selected corridor, not the steering or collision model.
 if(t<1.5)want=a.lane>0?3.15:.44;
 a.intent+=(want-a.intent)*(1-Math.exp(-dt/(urgent?.055:a.cool>t?.17:.34)));
 return a.intent;
}

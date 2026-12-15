import {balance as B} from './balance.js';
const F=B.fun,{min,max,floor}=Math;
export const count=(n,defaultValue)=>Number.isInteger(n)&&n>=1&&n<=5?n:defaultValue;
export function format(laps,opponents,cup=false){
 laps=cup?3:count(laps,3);opponents=cup?5:count(opponents,5);
 const scale=laps/3*F.length[laps-1]*F.grid[opponents-1];
 return {laps,opponents,scale,standard:laps===3&&opponents===5};
}
export function chain(){return {x:0,peak:0,until:0,bank:0,pot:0,wall:0,draft:0,drift:0,cool:{},events:[]}}
function cash(c,broken){if(!broken)c.bank=min(F.cap,c.bank+c.pot);c.pot=c.x=0;c.until=0}
export function stunt(c,k,t){
 if(t<(c.cool[k]||0))return;
 if(c.x&&t>c.until)cash(c,false);
 c.cool[k]=t+F.tricks[k][1];c.until=t+F.window;c.x=min(F.max,c.x+1);c.peak=max(c.peak,c.x);
 const add=min(F.cap-c.bank-c.pot,F.tricks[k][0]*c.x);c.pot+=add;c.events.push({k,x:c.x,add});
}
export function observe(c,v,h,dt){
 const t=v.time;
 if(v.impacts>c.wall){c.wall=v.impacts;c.drift=c.draft=0;const lost=c.x;cash(c,true);c.events.length=0;if(lost)c.events.push({k:'broken',x:0,add:0});return}
 if(c.x&&t>c.until)cash(c,false);
 if(!v.wreck&&v.speed>6&&t-v.lastHit>.4){
 for(const key of ['drift','draft']){
 const on=key==='drift'?h.chain>0&&h.gap===.64:h.draft>.22;
 c[key]=on?c[key]+dt:0;
 if(c[key]>=F.tricks[key][2]){stunt(c,key,t);c[key]=0}
 }
 }else c.draft=c.drift=0;
}
export const preview=(c,scale)=>floor((c.bank+c.pot)*scale);
// Выбор и зачисление однократны, показ колеса не меняет профиль.
export function prizes(p,r,rng=Math.random){
 if(r.prizes)return r.prizes;
 const factor=r.format.scale,bonus=preview(r.chain,factor),palette=p.unlocked;
 const colors=F.paints.filter(x=>!palette.includes(x));
 const paint=colors.length?colors[floor(rng()*colors.length)]:null;
 const slices=F.wheel.map(n=>floor(n*factor));
 if(paint!==null&&rng()<min(1,factor))slices[2]=-1;
 const index=floor(rng()*slices.length),color=slices[index]<0?paint:null,credits=max(0,slices[index]);
 if(color!==null)palette.push(color);
 p.credits+=bonus+credits;
 return r.prizes={index,slices,color,paint,credits,bonus};
}

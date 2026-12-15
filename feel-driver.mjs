import {Vehicle,step,cornerSpeed} from './src/physics.js';
import {useRoute,route,wrap,delta,rad,angle,width} from './src/routes.js';
import {Heat} from './src/race.js';import {build,repair,service} from './src/economy.js';
import ref from './pace.json' with {type:'json'};
const {min,max,abs,atan2,sign,sin,cos,hypot,round,floor}=Math;
const fix=x=>x==null?null:+x.toFixed(3);
const random=seed=>()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
export function driver(mode,seed,m){
 let avg=mode==='keys',rnd=random(seed^781823),tick=0,btn={},old=[],n=0,steer=0;
 let lag=18+floor(rnd()*13),bias=0,late=0,change=0,feel=0,phase=rnd()*6,quality=rnd(),record=[];
 let targetSpeed=[.97,.95,.96][m]*(avg?.912+.09*quality:1);
 return (v,h)=>{
 if(mode==='W'||mode==='shift')return{gas:true,nitro:mode==='shift'};
 if(mode==='delay'&&v.time<12)return{};
 if(v.stuck)v.rescue();
 old[tick%32]={z:v.z,x:v.x,y:v.yaw,u:max(1,v.speed),side:v.side,r:v.rate,key:v.keyTurn,traffic:h.ai.some(a=>!a.finish&&delta(a.z-v.z)>-7&&delta(a.z-v.z)<max(15,v.speed*.86))};
 let frames=avg?lag:0,s=old[max(0,tick-frames)%32];
 if(tick++%(avg?6:5)){record[(tick-1)%32]=btn;return {...btn}}
 if(avg&&v.time>change){lag=18+floor(rnd()*13);change=v.time+.95+1.3*rnd();bias=(rnd()-.5)*1.02;late=rnd()<.29?rnd()*.113:0;feel=.12+.47*rnd()}
 // Оценка движения от последнего замеченного кадра. Инерция, известные нажатия, без новой телеметрии.
 let u=s.u,z=s.z,y=s.y,x=s.x,rate=s.r,side=s.side,key=s.key;
 for(let n=max(0,tick-1-frames);n<tick-1;n++){
   let b=record[n%32],turn=+!!b.left- +!!b.right;
   key+=min(.043,max(-.043,turn-key));
   let r=key*min(1.22,12/u);
   rate+=(r-rate)*.055;side+=(-rate*u*.094-side)*.06;
   let dz=u*step;x+=step*(u*sin(y)+side);y=rad(y+rate*step-rad(angle(z+dz)-angle(z)));z+=dz;
   u=max(1,u+step*(b.brake?-10:b.gas?max(.9,7-u*.16)+(b.nitro?6.5:0):-1.4));
 }
 let look=min(23,max(5,u*(avg?.69:.68))),ahead=rad(angle(z+look)-angle(z)),k=ahead/look;
 let target=s.traffic?(z<85?-2.6:-2.45)*min(width(z),width(z+look)):0;
 if(m===2&&z>85){target*=.85;if(x< -2.7&&y<0)target+=1.25}
 if(avg)target+=bias+.22*sin(.073*z+phase);
 v.line??=z<0?target:0;v.line+=max(-.14,min(.14,target-v.line));
 let yawErr=rad(ahead*.88-y-atan2(side,u)*.75-atan2((x-v.line)*.94,look));
 let desired=(yawErr*(avg?2.23:2.3)-rate*(avg?.36:.39))/max(.45,10/u);
 let error=desired-key*(avg?.49:.48);steer=abs(error)<.075?0:sign(error);
 let jump=m===1&&[110,291,575].some(r=>wrap(r-z)<50);let limit=cornerSpeed(z+u*(.21-late))*targetSpeed*v.setup.corner;
 // Калибровочный водитель: у более цепких шин больше запас торможения и скорости на входе.
 const extra=mode==='calibrate'?min(.25,max(0,v.setup.corner-.985)):0;
 if(jump)limit=min(22*(1+extra*.76),limit);
 let brake=u>limit+.68&&u>7;if(brake&&extra<.075)steer=0;
 let nitro=avg?(u>12&&h.tank>(h.boost?.02:feel)&&!steer&&!brake&&abs(y)<.115&&limit>u+.6):u>8&&h.tank>(h.boost?.002:.16)&&limit>u+1.8&&cornerSpeed(z+u*.65)>u+2&&abs(k)<.009;
 record[(tick-1)%32]=btn={gas:!brake&&u<limit+.25,brake,left:steer>0,right:steer<0,nitro:mode!=='noN'&&nitro};return {...btn}
 }
}
export function run(m,d,mode,seed,solo=false){
 useRoute(m);let v=new Vehicle,h=new Heat(4,d,!solo,seed),L=route.length;v.laps=3;v.reset(-19);v.x=-2;v.setup=build(4,undefined,m);h.match(v.setup);let drive=driver(mode,seed,m),stage={paid:0,next:0},profile={credits:0};
 let byLap=[0,0,0],groupTime=0,peakAfter=0,frontPeak=0;let laps=[],last=0,trace=[],boost=0,zeros=0,near=0,count=0,peak=0,dense=0,window=10,changes=0,side=[],hits=0,events=[],event,prev=-10,auto=0,bad=0,shield=0;
 const open=(kind)=>{if(event&&kind==='spin')event.kind='spin';if(!event&&v.z>0&&v.time-prev>2){byLap[min(2,floor(v.z/L))]++;event={kind,z:v.z,t:v.time,lap:floor(v.z/L)+1,min:v.speed,rec:null};events.push(event)}};
 for(let j=0;j<120*360&&(!v.done||h.ai.some(a=>!a.finish));j++){
 if(!v.done){let btn=drive(v,h),tank=h.tank;h.input(v,btn,step);v.boost=h.boost;boost+=+h.boost;if(tank&&!h.tank)zeros++;if(btn.nitro&&tank<h.tank)bad++;
 if(v.time<.65&&btn.gas)btn.boost=true;
 v.tick(btn,1);if(v.wreck&&mode==='keys')repair(profile,stage,v);service(stage,v);
 if(v.z>=L&&v.z<2*L)trace[floor((v.z-L)/5)]??=round(v.speed*10);
 if(v.z>=(laps.length+1)*L){laps.push(fix(v.time-last));last=v.time}
 if(abs(v.yaw)>Math.PI/2)open('spin');else if(abs(v.x)/width(v.z)>4.1&&(abs(v.yaw)>.38||v.impacts>hits&&hypot(v.speed,v.side)<23))open('off');
 hits=v.impacts;
 if(event){event.min=min(event.min,v.speed);if(event.rec==null&&v.speed>8&&abs(v.yaw)<.34&&abs(v.x)/width(v.z)<3.9)event.rec=fix(v.time-event.t);
 if(v.z>=event.z+80){let base=0;for(let i=0;i<80;i++)base+=10/ref[m].profile[floor(wrap(event.z+i)/5)];event.loss=fix(v.time-event.t-base);prev=v.time;event=null}}
 }
 h.tick(v,step);
 if(!solo&&j%12===0){let a=h.ai;
 for(let i=0;i<5;i++)for(let k=0;k<i;k++){let z=a[i].z-a[k].z,id=i*5+k;if(abs(z)>3){if(side[id]&&sign(z)!==side[id])changes++;side[id]=sign(z)}}
 if(h.ai.every(x=>!x.finish)&&h.time>0){const list=a.map(x=>x.z).sort((a,b)=>a-b);let n=0;for(let i=1;i<5;i++)n+=+(list[i]-list[i-1]<15);near+=n;count++;dense+=+(n>2);peak=max(peak,n);if(h.time>10)peakAfter=max(peakAfter,n)}
 for(let x of a)if(!x.finish&&h.end-x.z<125)window=min(window,5.12*width(x.z)+x.x-1.07-2.32*abs(sin(x.slide)));
 }
 }
 const ai=h.ai.map(a=>fix(a.finish)),best=min(...ai),first=h.ai.map(a=>a.laps[0]);let spread=a=>fix(max(...a)-min(...a));
 if(solo)return {laps,profile:trace,hits,boost:fix(boost*step)};
 return {m,d,mode,seed,laps,time:v.done?fix(v.time):null,place:v.done?1+h.ai.filter(a=>a.finish<v.time).length:6,best,gap:v.done?fix(best-v.time):null,ai,first:spread(first),spread:spread(ai),changes,near:fix(near/count/4),dense:fix(dense/count),peak:peak/4,peakAfter:peakAfter/4,frontPeak:fix(frontPeak),byLap,window:fix(window),errors:h.ai.reduce((n,x)=>n+x.errors,0),duels:h.duels||0,ct:h.contacts,hits,boost:fix(boost*step),zeros,bad,events:events.map(e=>({...e,min:fix(e.min),z:fix(e.z),t:fix(e.t)}))}
}

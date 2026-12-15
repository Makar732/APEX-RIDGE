import assert from 'node:assert/strict';
import {balance as B} from './src/balance.js';
import {format,chain,stunt,observe,prizes,preview} from './src/fun.js';
import {Vehicle,step} from './src/physics.js';
import {build,settle} from './src/economy.js';
import {record} from './src/pace.js';
import {Heat} from './src/race.js';
import {useRoute,route} from './src/routes.js';
import {watch,payout,sample,medal,startCup,goalTimes} from './src/career.js';
import {driver} from './feel-driver.mjs';
import {fresh,save,load} from './src/save.js';
const store=new Map;globalThis.localStorage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)};
const fix=n=>+n.toFixed(3);
let c=chain(),v={time:1,speed:17,impacts:0,lastHit:-10},h={chain:0,gap:0,draft:.8};
stunt(c,'pass',.7);stunt(c,'near',1);for(let j=0;j<90;j++){v.time+=step;observe(c,v,h,step)}h.draft=0;h.chain=1;h.gap=.64;for(let j=0;j<70;j++){v.time+=step;observe(c,v,h,step)}assert.equal(c.x,4);assert.equal(c.pot,112);assert.deepEqual(c.events.map(e=>e.k),['pass','near','draft','drift']);v.impacts++;observe(c,v,h,step);assert.equal(c.x,0);assert.equal(c.pot,0);stunt(c,'pass',3);v.time=10;observe(c,v,h,step);assert.equal(c.bank,12);assert.equal(c.x,0);console.log('tricks ×4=112 → wall 0, bank',c.bank);
let p=fresh();for(let i=0;i<6;i++){let r={chain:c,format:format(3,5)};let a=prizes(p,r,()=>.28),before=p.credits;assert.equal(prizes(p,r).credits,a.credits);assert.equal(p.credits,before);save(p);assert.deepEqual(load(),p)}assert.equal(p.unlocked.length,5);assert.equal(p.credits,162);console.log('wheel',p.unlocked,p.credits);
let sampleRecord=fresh(),l=goalTimes(0,4)[2];medal(sampleRecord,0,4,l-.5,[],false);assert.equal(sampleRecord.credits,0);assert.equal(medal(sampleRecord,0,4,l,[],true).prize,1400);assert.equal(medal(sampleRecord,0,4,l,[],true).prize,0);assert.equal(sampleRecord.career.records['0:4'].time,l-.5);
for(let a=1;a<=5;a++){let line=[];for(let b=1;b<=5;b++){
 let profile=fresh();profile.races=10;let r={race:true,level:1,zone:0,time:70*a,place:1,score:0,clean:0,pushes:0,worst:1,format:format(a,b)};let win=settle(profile,r).total;line.push(win);assert(win/a<=1800);assert.equal(format(a,b,true).standard,true)
}console.log('win',a,line)}
let n=0,high=0;for(let m=0;m<3;m++){
 useRoute(m);for(let laps=1;laps<=5;laps++)for(let grid=1;grid<=5;grid++){
 const f=format(laps,grid),h=new Heat(4,1,true,82019,f),spec=build(4,undefined,m);h.match(spec);assert.equal(h.ai.length,grid);assert.equal(h.end,laps*route.length);assert(Math.abs(h.plan.leader-(2.5+laps*(B.pace.first[m]-2.5)/3))<1e-6);
 const q=fresh();record(q,{format:f,zone:m,paceSetup:spec,time:2.5+laps*70});assert(Math.abs(q.form[0].time-212.5)<.0001);
 for(let j=0;j<64000&&h.ai.some(x=>!x.finish);j++)h.bots(step,null);
 for(let a of h.ai){assert.equal(a.laps.length,laps);assert(a.finish>0);n++;high=Math.max(high,Math.abs(a.finish/a.target-1)*100)}
}}
console.log('grid',n,'max error',fix(high));
for(const [m,laps,bots,cup] of [[0,1,1,false],[1,2,4,false],[0,3,5,false],[1,4,2,false],[2,5,3,false],[0,1,1,true],[1,1,1,true],[2,1,1,true]]){
 if(!cup||m===0)p=fresh();if(cup)startCup(p,1);useRoute(m);const f=format(laps,bots,cup),spec=build(4,undefined,m),h=new Heat(4,1,true,82019,f),v=new Vehicle(),r={...watch(m,4,cup),chain:chain(),format:f,level:1,worst:0,paceSetup:spec},drive=driver('ideal',82019,m);
 h.match(spec,p.form);v.laps=f.laps;v.reset(-19);v.x=-2;v.setup=spec;h.event=k=>stunt(r.chain,k,v.time);
 for(let j=0;j<72000&&!v.done;j++){let input=drive(v,h);h.input(v,input,step);v.boost=h.boost;if(v.time<.65&&input.gas)input.boost=true;v.tick(input,1);h.tick(v,step);observe(r.chain,v,h,step);sample(p,r,v,h,step,route.length);r.worst=Math.max(r.worst,v.damage)}
 assert(v.done);assert.equal(r.lapTimes.length,f.laps);Object.assign(r,{time:v.time,clean:h.clean,passes:h.passes,impacts:v.impacts,pushes:h.pushes,score:h.score+Math.floor(h.combo)});let before=p.credits,order=h.results(v),sum=payout(p,r,order);record(p,r);const bonus=prizes(p,r,()=>.9);assert.equal(order.length,f.opponents+1);assert.equal(p.credits-before,sum.total+bonus.credits+bonus.bonus);assert.equal(r.receipt.best,Math.min(...r.lapTimes));if(!f.standard)assert.equal(r.medals,0);save(p);assert.deepEqual(load(),p);let check=p.credits;payout(p,r,order);prizes(p,r);record(p,r);assert.equal(p.credits,check);if(cup&&m===2)assert(p.career.champ);
 console.log('run',m,f.laps,f.opponents,cup,r.place,fix(r.time),fix(r.receipt.best),r.medals,bonus.bonus,bonus.credits,p.credits,sum.cup?.points)
}

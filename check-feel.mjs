import assert from 'node:assert/strict';
import {Vehicle,step}from'./src/physics.js';import {Heat}from'./src/race.js';import {useRoute,route}from'./src/routes.js';import {build,repair,service,buy}from'./src/economy.js';import{driver}from'./feel-driver.mjs';
let all=[],regen=[],ts=0,turns=0,angles={},off=0,wall=0,allMax=0;
for(let m=0;m<3;m++){
 useRoute(m);
 for(let car=0;car<7;car++){
 for(let tune of [0,3]){
 const setup=build(car,[tune,tune,tune,tune],m),v=new Vehicle,h=new Heat(car,1,false);v.setup=setup;h.match(setup);v.speed=18;v.time=2;
 let active=0,zeros=0;
 for(let i=0;i<3600;i++){let last=h.tank;v.time+=step;const btn={gas:true,nitro:true};h.input(v,btn,step);h.tick(v,step);active+=+h.boost;zeros+=+(last>0&&!h.tank);assert(h.tank<=last)}
 assert(!h.tank&&zeros===1);all.push(active/120);if(tune)allMax=Math.max(allMax,active/120);
 let ticks=0;while(h.tank<1&&ticks<4000){ticks++;h.input(v,{},step);h.tick(v,step)}regen.push(ticks/120);assert.equal(h.tank,1);
 }
 const v=new Vehicle;v.setup=build(car,undefined,m);v.reset(5);v.x=1.9;v.damage=.46;
 for(let j=0;j<179;j++)v.tick({},1);assert(!v.rescue());v.tick({},1);assert(v.rescue());for(let j=0;j<58;j++)v.tick({},1);assert(v.shield>1.99&&v.shield<=2&&v.damage===.46);for(let j=0;j<240;j++)v.tick({gas:true},1);assert(!v.shield&&!v.rescue());ts++;
 let r={paid:0,next:0};v.speed=21;let cash={credits:200};assert(repair(cash,r,v));let t=v.time;while(v.time<t+1.51){v.tick({gas:true},1);service(r,v)}assert(v.damage===0&&v.speed>1&&cash.credits===100&&!repair(cash,r,v));
 for(let assist of [1,2])for(let a of [-166,-93,93,166]){v.reset(5);v.yaw=a*Math.PI/180;v.speed=6.8;let n=0;do{v.tick({gas:true},assist);n++}while(v.autoTurn&&n<190);assert(Math.abs(v.yaw)<.001&&n>=120&&n<=180);turns++}
 v.reset(5);v.yaw=2.3;v.tick({},0);assert(!v.autoTurn);off++;
 }
 for(let a of [10,20,40,45,50,70,80,89.9])for(let sign of [1,-1]){
 let v=new Vehicle;v.reset(5);v.yaw=a*Math.PI/180*sign;let c=Math.cos(v.yaw),s=Math.sin(v.yaw);v.x=sign*(5.65-2.32*Math.abs(s)-1.065*c+.04);v.speed=25;v.resolveWalls();angles[a]=+(100-4*Math.hypot(v.speed,v.side)).toFixed(2);assert(Math.abs(v.speed*s+v.side*c)<1e-7);wall++}
 for(let type of ['time','wake','drift','both']){const h=new Heat(4,1,false),v=new Vehicle;h.tank=0;v.speed=20;v.z=0;v.x=0;v.side=['drift','both'].includes(type)?8:0;v.wheels[0].load=5;
 for(let i=0;i<1440;i++){v.time+=step;if(['wake','both'].includes(type))h.ai=[{v:21,z:9,x:0}];h.input(v,{nitro:i<1200},step);h.ai=[];h.tick(v,step);if(i<1200)assert(!h.tank&&!h.boost)}if(!m)console.log(type,h.tank)}
 // Одинаковое место и скорость до ошибки, затем контроллер возвращает управление.
 for(let mode of ['ideal','keys']){let base;for(let error of ['none','spin','wall']){
 let v=new Vehicle,h=new Heat(4,1,false),drive=driver(mode,82019,m);v.setup=build(4,undefined,m);h.match(v.setup);v.reset(0);v.speed=24;v.gear=3;v.wheels.forEach(w=>w.omega=24/.384);let at=null,steer=null,recover=null;
 for(let j=0;j<3000&&v.z<105;j++){
 if(at==null&&v.z>=21){at=v.time;if(error==='spin'){v.speed=4;v.yaw=2.45;v.side=v.rate=0}if(error==='wall'){v.x=2.91;v.yaw=1.33;v.side=v.rate=0}}
 let b=drive(v,h);h.input(v,b,step);v.tick(b,1);h.tick(v,step);
 if(at!=null&&!v.autoTurn&&Math.abs(v.yaw)<.34){if(steer==null&&v.speed>10/3.6)steer=v.time-at;if(recover==null&&v.speed>8)recover=v.time-at}
 }
 if(error==='none')base=v.time;else console.log('error',m,mode,error,...[v.time-base,steer,recover,v.z].map(n=>n?.toFixed(3)));
 }}
}
console.log('count',ts,turns,off,wall,'nitro min/max/all, refill',Math.min(...all),Math.max(...all),allMax,Math.max(...regen),all.slice(0,14),'loss',angles);

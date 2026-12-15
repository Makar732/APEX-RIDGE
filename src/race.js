import {lineup,room,plan,guide} from './rivalPlan.js';
import {avoid} from './events.js';
import {balance as B} from './balance.js';

import {build} from './economy.js';
import {grid,plannedSpeed} from './pace.js';
import { contact, steerBot } from "./contact.js";
import { route, bend, delta, wrap, width, ford } from "./routes.js";
const { abs, max, min, sin, sign, floor, atan2, hypot } = Math;
const clamp = (x, l, h) => max(l, min(x, h));
const rand = (a) =>
  (a.seed = (Math.imul(a.seed, 1664525) + 1013904223) >>> 0) / 4294967296;
function wakeOf(z, x, v, others, me) {
  let wake = 0;
  if (v > 9)
    for (let a of others) {
      if (a === me || a.finish || a.v < 9) continue;
      const d = delta(a.z - z);
      if (d >= 5 && d <= 32)
        wake = max(wake, (1 - abs(x - a.x) / 1.7) * (1 - (d - 5) / 33));
    }
  return wake;
}
export const drivers = [
  ["NIKA", "Агрессор", "Attack", 0xff4d17],
  ["ORION", "Тактик", "Tactical", 0xb07aff],
  ["REI", "Дрифтер", "Drifter", 0x26e9b1],
  ["LEO", "Осторожный", "Cautious", 0xffc831],
  ["ZED", "Спринтер", "Sprinter", 0x298eff],
];
function pick(a,range){return range[0]+rand(a)*(range[1]-range[0])}
function schedule(a,d){a.nextError=a.z+route.length*pick(a,B.mistakeGap)/(B.risk[a.id]*B.aiError[d])}
function line(a,traffic,p,t,d,w){
  // Смотрим на свободный коридор до перестроения, не назначаем места по времени игрока.
  let defend=false;
  for(const o of traffic){if(o===a)continue;
    const dz=delta(o.z-a.z);
    if(dz<0&&dz> -15&&abs(o.x-a.x)>2.2&&o.v>a.v)defend=true;
  }
  a.plan=defend?'defend':'line';
  a.clock=t;plan(a,traffic,t,w,B.attack[d]);
  a.sense=t+B.reaction[d]*(.82+.32*rand(a));
}
// Independent choice stream: never reads the race gap, lap times or player rank.
function choice(a){return (a.dice=(Math.imul(22695477,a.dice)+1)>>>0)/4294967296}
function mistake(a,h){
 const roll=choice(a), profile=[['late','wide'],['late','slide'],['slide','wide'],['wide','late'],['slide','late']][a.id];
 a.fault=roll<[.065,.025,.09,.012,.045][a.id]?'spin':profile[+(roll>.63)];
 if(a.fault==='spin'){a.turnAt=h.time;a.loss=.46;a.err=1.16}
 if(a.fault==='wide'){a.miss=1;a.err=1.51}
 if(a.fault==='late')a.err=1.04;
 a.duration=a.err;h.news?.(a,a.fault);
}
function decide(a,t,traffic,w){
 a.nextMove=t+6+choice(a)*12;
 const r=choice(a),burst=[.34,.19,.29,.17,.67][a.id];
 if(r<burst){a.sprint=t+.56+choice(a)*.74;return}
 const front=traffic.find(b=>a!==b&&delta(b.z-a.z)>4&&delta(b.z-a.z)<24&&b.v<a.v+2);
 if(front&&r<burst+[.57,.42,.39,.17,.26][a.id]){
  const side=front.x>0?-1:1,x=clamp(front.x+2.77*side,-3.9*w,3.9*w);
  if(t>=a.waitUntil&&a.cool<=t&&room(a,traffic,x,front)&&!traffic.some(b=>a!==b&&abs(delta(b.z-a.z))<5&&abs(b.x-x)<2.12)){
   a.passX=x;a.cool=t+1.84;a.waitUntil=t+2.65;a.sprint=t+.87;a.gamble=t+1.84;return;
  }
 }
 a.feint=t+1.19;a.fakeSide=a.x>0?-1:1;
}
export class Heat {
  constructor(
    index,
    difficulty,
    competitive,
    seed = Math.floor(Math.random() * 1e8), format,
  ) {
    this.seed=seed;this.index=index;
    this.draft = 0;
    this.contacts = this.clean = this.pushes = 0;this.capacity=1;
    this.time = 0;
    this.difficulty = difficulty;
    this.race = competitive;
    this.laps=competitive?(format?.laps||3):1;
    this.opponents=competitive?(format?.opponents||5):0;
    this.end=route.length*this.laps;
    this.tank=B.nitro.initial;this.held=false;this.cool=0;
    this.boost = false;
    this.combo = 0;
    this.score = 0;
    this.chain = 0;
    this.mult = 1;
    this.gap = 0;
    this.last = -1;
    this.passes = 0;
    this.brakes = 0;
    this.ai = competitive
      ? drivers.map(([name, ru, en, color], i) => {
          const car = index,
            lane = i % 2 ? -1 : 1;
          const a = {
            name,
            ru,
            en,
            color,
            
            id: i,
            car,
            
            vx: 0,
            yaw: 0,
            spin: 0,
            recover: 0,
            boost: 0,
            fuel:B.nitro.initial,
            uses: 0,
            errors: 0,
            err: 0,
            seed: Math.imul(seed ^ Math.imul(i+13,0x9e3779b1),2654435761)>>>0,
            role: "line",
            state: "line",
            plan: "line",
            target: null,
            guard: null,
            anger: 0,
            decision: 0,
            sense: 0,
            rest: 0,
            draft: 0,

            laps: [],
            z: B.startGrid[i],
            x: (lane>0?2.9:.44)+.065*i,
            v: 0,
            lane,
            finish: 0,
            cool: 0,
            behind: false,
            close: 99,
            award: -20,
            slide: 0,
          };
          for(let j=0;j<=i;j++)rand(a);
          a.start=rand(a)*B.lights;a.dice=a.seed;a.nextMove=4+choice(a)*9;
          a.cool=0;a.passX=0;a.phase=rand(a)*6.283;
          schedule(a,difficulty);a.nextError*=.69;
          return a;
        })
      : [];
  }
  match(setup,history=[]){
    if(this.time)return;
    if(this.race&&!this.plan){grid(this,setup,history,this.seed);lineup(this)}
    this.capacity=1+(setup.capacity-1)*B.nitro.capacityWeight;
  }
  position(z) {
    return 1 + this.ai.filter((a) => a.finish || a.z > z).length;
  }
  bots(dt, player) {
    if(this.race&&!this.plan)this.match(build(this.index,undefined,route.id));
    this.time += dt;
    const t = this.time,
      d = this.difficulty;
    const p =
      player && !player.done && !player.shield && !player.autoTurn
        ? { x: player.x, z: player.z, v: max(0, player.speed), id: -1,vx:(player.side||0)*Math.cos(player.yaw||0)+player.speed*sin(player.yaw||0) }
        : null;
    const obstacles=this.ai.filter(a=>!a.finish);
    if(p)obstacles.push(p);
    for(const a of this.ai){
      if(a.finish||t<a.start)continue;
      const cur=bend(a.z+5),w=width(a.z),remaining=this.end-a.z;
      if(t>=a.sense)line(a,obstacles,p,t,d,w);
      if(a.z>a.nextError&&abs(cur)>.009&&a.v>10){
        a.errors++;a.err=pick(a,B.mistakeTime);a.loss=pick(a,B.mistakeLoss);a.miss=-sign(cur);mistake(a,this);schedule(a,d);
      }
      a.err=max(0,a.err-dt);
      if(t>=a.nextMove&&!a.err&&remaining>120)decide(a,t,obstacles,w);
      const passing=a.cool>t;
      a.state=a.err||a.recover?'recover':passing?'pass':a.plan;
      let want=passing?a.passX:a.apex;
      if(a.feint>t&&!passing)want+=a.fakeSide*.67*sin((a.feint-t)*5.28);
      if(a.err)want+=a.miss*(a.fault==='late'?3.6:2.55);
      const wide=a.err&&a.fault==='wide'&&remaining>120;
      if(wide)want=5.3*w;
      if(t<2.2)want=a.lane>0?3.15:.44;
      let goal=plannedSpeed(a)*a.curveBias;
      const throttle=(passing||a.sprint>t)&&abs(cur)<.014&&!a.err&&a.fuel>(a.boost?0:B.nitro.restart);
      if(throttle){goal*=1+B.passBoost;a.fuel=max(0,a.fuel-dt*B.nitro.drain)}else a.fuel=min(1,a.fuel+B.nitro.time*dt);
      a.boost=throttle?1:0;
      if(a.err)goal*=a.fault==='late'?(a.err>.67?1.09:1-a.loss*1.71):1-a.loss;
      let gap=99,front=null;
      for(const o of obstacles){
        if(a===o)continue;
        const dz=delta(o.z-a.z),dx=a.x-o.x;
        if(dz>0&&dz<gap&&abs(dx)<2.24){gap=dz;front=o}
        if(abs(dz)<6.8&&abs(dx)<3.12){
          const side=sign(dx)||a.lane;
          if(side>0)want=max(want,o.x+2.55);else want=min(want,o.x-2.55);
        }
      }
      if(front&&gap<max(17,a.v*1.4)){
        const free=gap-B.gap[d]-a.gapPlus;
        if(front.v<6){want=front.x>0?-3.22*w:3.22*w;goal=min(goal,Math.sqrt(18*max(0,free)))}
        else goal=min(goal,max(0,front.v+free*1.18));
      }
      const space=5.12*min(w,width(a.z+15))-B.finishLane-1.5;
      if(remaining<B.finishZone*1.25||(!front||front.v>6))want=max(-space,want);
      let drift=(a.id===2?clamp(cur*5,-.17,.17):0);
      if(a.err)drift+=a.miss*(a.fault==='slide'?.65:.29)*sin(Math.PI*a.err/a.duration);
      if(t-a.turnAt<1.16){let u=(t-a.turnAt)/1.16;drift+=a.miss*6.283*u*u*(3-2*u)}
      if(t-a.swirl<.93){let u=(t-a.swirl)/.93;drift+=a.direction*6.283*u*u*(3-2*u)}
      want=guide(a,want,t,dt,a.err||gap<9);
      // Recheck side clearance during a committed pass, including a changing front lane.
      if(!a.err&&t>1.1)for(const b of obstacles){
        if(b===a||b===p)continue;
        const z=delta(b.z-a.z),dx=a.x-b.x,closing=a.v-b.v;
        if(abs(z)<7.6&&abs(dx)<3.1&&abs(dx)>1.36){
          const side=sign(dx),limit=b.x+side*2.68+clamp(b.vx*.24,-.31,.31);
          if(side>0)want=max(want,limit);else want=min(want,limit);
        }
        if(z>4&&z<12&&abs(dx+.34*(a.vx-b.vx))<2.42&&closing>0)goal=min(goal,b.v+max(0,z-6.4)*.83);
      }
      if(p&&t>1.35&&!wide&&!a.err){
        const z=delta(p.z-a.z),closing=a.v-p.v,lat=p.x+clamp(p.vx*.29,-.72,.72);
        if(z> -Math.max(9,-closing*1.15)&&z<Math.max(9,closing*.95+5)){
          // Do not squeeze into an edge gap narrower than a car next to a stopped player.
          const preferred=sign(a.x-p.x)||a.lane;
          const side=p.v<4&&z>4.6&&preferred*lat+2.66>4.1*w?-preferred:preferred;
          if(abs(a.x-lat)<3.75){
            const safe=lat+side*2.97;
            want=side>0?max(want,safe):min(want,safe);
          }
          if(z>3&&abs(lat-a.x)<2.61&&closing>0)goal=min(goal,p.v+max(0,z-6)*.72);
        }
      }
      if(this.incident)want=avoid(this.incident,a,w,want);
      steerBot(a,clamp(want,-4.1*w,(wide?5.3:4.1)*w),dt,drift,wide);
      a.skidding=!!a.err||t-a.swirl<.93;
      goal=min(goal,a.spec.limit);
      a.brake=goal<a.v-.32;
      if(a.brake)this.brakes++;
      const accel=a.acc*(1-.009*a.v)+(t-a.start<B.aiStartTime?B.aiStart:throttle?2:0);
      a.v=max(0,a.v+clamp(goal-a.v,-B.aiBrake*dt,accel*dt));
      a.z += a.v * dt;
      if (a.z >= (a.laps.length + 1) * route.length)
        a.laps.push(
          t - (a.z - (a.laps.length + 1) * route.length) / max(0.01, a.v),
        );
      if (a.z >= this.end) {
        a.finish = this.time - (a.z - this.end) / max(0.01, a.v);
        a.z = this.end;
      }
      if (player && !player.done) {
        let g = player.z - a.z,
          sep = abs(player.x - a.x);
        if (g < -3) {
          a.behind = true;
          a.close = 99;
        }
        if (abs(g) < 2.5) a.close = min(a.close, sep);
        if (g > 2.5 && a.behind) {
          a.behind = false;
          if (player.speed > 5 && this.time - a.award > 7 && !a.finish) {
            a.award = this.time;
            this.passes++;if(t-(a.touched??-20)>B.cleanDelay&&player.time-player.lastHit>B.wallDelay)this.clean++;

            this.event?.(a.close < 3 ? "near" : "pass");
          }
        }
      }
    }
    for (let i = 0; i < this.ai.length; i++) {
      const a = this.ai[i];
      if (a.finish) continue;
      for (let k = 0; k < i; k++)
        if (!this.ai[k].finish){const b=this.ai[k],force=contact(a,b,dt);
          if(force>550)this.duels=(this.duels||0)+1;
          this.collision(a,b,force,false);
        }
      if (player?.wheels && !player.done && !player.shield && !player.autoTurn) {
        const dx = player.x - a.x,
          dz = delta(player.z - a.z),
          side = abs(dx) > 1.65 && abs(dz) < 3.9;
        const provoked = side
          ? (player.side * Math.cos(player.yaw) +
              player.speed * sin(player.yaw)) *
              sign(dx) <
            -0.65
          : dz < 0 && player.speed > a.v + 0.65;
        const impulse = contact(a, player, dt);
        if(impulse>0)a.touched=t;this.collision(a,player,impulse,true);
        if(impulse>B.pushForce&&provoked&&player.speed>6&&t-(a.pushed??-20)>B.pushDelay){this.pushes++;a.pushed=t}
        if (impulse > 1700) this.contacts++;
      }
    }
    for(const a of this.ai)if(!a.finish&&this.end-a.z<B.finishZone){
      const bound=1.07+2.32*abs(sin(a.slide))+B.finishLane-5.12*width(a.z);
      if(a.x<bound){a.x=bound;a.vx=max(0,a.vx)}
    }
  }
  collision(a,b,j,player){
    if(j<70)return;
    const heavy=j>=4100;
    if(this.time<(a.fxAt||0)&&(!heavy||this.time-a.swirl<.93))return;
    a.fxAt=this.time+.16;
    if(heavy){a.swirl=this.time;a.direction=a.x>b.x?1:-1;a.recover=.71}
    this.crash?.(a,b,j,player);
  }
  input(sim, input, dt) {
    let wake =
      !input.brake && !input.hand && !sim.wreck && abs(sim.yaw) < 0.38
        ? wakeOf(sim.z, sim.x, sim.speed, this.ai, null)
        : 0;
    this.draft += min(1, dt * 6) * (wake - this.draft);
    if (input.brake || sim.wreck) this.draft = 0;
    input.draft=this.draft;
    const n=B.nitro,held=!!input.nitro;
    const canRun=sim.gear>0&&!input.brake&&!sim.wreck&&!sim.autoTurn&&!sim.returning&&!sim.done&&sim.speed>1;
    this.held=held;
    const fuelStep=dt*n.drain/this.capacity;
    this.boost=!!(canRun&&held&&this.tank>0&&(this.boost||this.tank>=n.restart));
    if(held)this.cool=n.delay;
    else this.cool=max(0,this.cool-dt);
    if(this.boost)this.tank=max(0,this.tank-fuelStep);
    else if(!held&&!this.cool&&canRun)this.tank=min(1,this.tank+dt*(n.time+n.wake*this.draft));
    input.boost=this.boost;
  }
  tick(sim, dt) {
    this.bots(dt, sim);
    let angle = abs(atan2(sim.side, max(0.01, sim.speed))),
      v = hypot(sim.side, sim.speed);
    if (sim.lastHit > this.last) {
      this.last = sim.lastHit;
      this.chain = this.combo = 0;
      this.mult = 1;
      this.gap = 0;
    }
    if (
      sim.speed > 6 &&
      angle > 0.149 &&
      angle < 1.3 &&
      sim.time - sim.lastHit > 0.45 &&
      sim.wheels.some((w) => w.load > 0)
    ) {
      this.chain += dt;
      this.gap = 0.64;
      this.mult = this.chain > 3.3 ? 3 : this.chain > 1.4 ? 2 : 1;
      this.combo += angle * v * dt * 17 * this.mult;
      if(!this.held&&!this.cool&&!sim.autoTurn&&!sim.returning&&!sim.wreck)this.tank=min(1,this.tank+angle*dt*B.nitro.drift);
    } else if ((this.gap -= dt) <= 0 && this.combo) {
      this.score += floor(this.combo);
      this.combo = this.chain = 0;
      this.mult = 1;
    }
  }
  results(v) {
    for (let n = 0; n < Math.max(48000,120*((this.plan?.goals.at(-1)||0)+45)) && this.ai.some((a) => !a.finish); n++)
      this.bots(1/120, null);
    return [...this.ai, { name: "YOU", finish: v.time, player: true }].sort(
      (a, b) => (a.finish || Infinity) - (b.finish || Infinity),
    );
  }
}

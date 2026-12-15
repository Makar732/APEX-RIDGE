import {balance as cfg} from './balance.js';
import {route,angle,width,bend,height,wrap,puddle,ford,rad} from './routes.js';
const { abs, sin, cos, atan, atan2, tanh, sign, min, max, exp, hypot } = Math;
const H=cfg.handling;
function wheelLimit(kmh){let curve=H.curve;for(let i=1;i<curve.length;i++){let [v,b]=curve[i],[u,a]=curve[i-1];if(kmh<=v)return (a+(b-a)*(kmh-u)/(v-u))*Math.PI/180}return curve.at(-1)[1]*Math.PI/180}
export const step = 1 / 120;
const clamp = (x, a, b) => min(b, max(a, x)),
  G = 9.81,
  M = 1380,
  R = 0.384,
  K = 35200,
  D = 3400;
const ratios = [3.55, 2.28, 1.65, 1.28, 1.04, 0.85],
  mu = { asphalt: 1.13, gravel: 0.67, mud: .978, wet:.918, pool:.797, ford:.68, grass: 0.5, kerb: 0.91 };
const front = 1.485,
  rear = 1.314,
  track = 0.98;
const center = () => 0;
// Vertical ray against the single-valued road and kerb height field, in metres.
export function ray(x, z, origin) {
  const w = x - center(z),
    a = abs(w)/width(z);
  let kerb = 0;
  if (a > 4.91 && a < 5.43) {
    let i = Math.floor((wrap(z)-25)/119);
    if (i >= 0 && i < 20 && (wrap(z)-25) % 119 < 64 && sign(w) === (i % 2 ? 1 : -1))
      kerb =
        a < 5
          ? (0.05 * (a - 4.91)) / 0.09
          : a < 5.35
            ? 0.05 + (0.025 * (a - 5)) / 0.35
            : (0.075 * (5.43 - a)) / 0.08;
  }
  const y = height(z,w) + (kerb || (a > 5.12 ? -0.01 : 0));
  return {
    height:y,
    distance: origin - y,
    surface: kerb ? "kerb" : a > 5.12 ? "gravel" : route.id===2?"wet":route.id===1?ford(z)?"ford":puddle(z,w)?"pool":"mud":"asphalt",
  };
}
// Combined slip curve: maximum at slip=1, falling to kinetic friction.
export function tire(t) {
  return t < 1 ? t * (2 - t) : 0.74 + 0.26 * exp(-(t - 1) * 0.85);
}
export class Vehicle {
  constructor() {
    this.laps=1;this.reset(0);
  }
  reset(z = this.z) {
    this.z = clamp(z,-23,this.laps*route.length-.01);
    this.x = center(this.z);
    this.keyTurn=this.slowTime=this.shield=this.release=this.drift=this.returning=0;
    this.yaw = 0;
    this.speed =
      this.side =
      this.rate =
      this.steer =
      this.pitch =
      this.roll =
      this.vp =
      this.vr =
      this.vy =
      this.ax =
      this.ay =
      this.shift =
      this.hold =
      this.braking =
      this.time =
      this.impacts =
        0;
    this.autoTurn=0;this.wallTime=-10;this.wallSide=0;this.wasBraking = false;
    this.damage = 0;
    this.hits = [];
    this.lastHit = -10;
    this.hitPulse = 0;
    this.toe = 0;
    this.motor = 0;
    this.wreck = false;
    this.pressure = 0;
    this.revArmed = false;
    this.prevBrake = false;
    this.brakeDistance = 0;
    this.entrySpeed = 0;
    this.notice = 0;
    this.bump = 0;
    this.rpm = 950;
    this.gear = 1;
    this.wheels = [0, 1, 2, 3].map((i) => ({
      a: i < 2 ? front : -rear,
      b: i % 2 ? -track : track,
      rest: (M * G * (i < 2 ? rear : front)) / (2 * K * (front + rear)),
      spin: 0,
      omega: 0,
      offset: 0,
      previous: null,load:0,skid:0,surface:'asphalt',
      wx:this.x+(i%2?-track:track),wz:this.z+(i<2?front:-rear),
    }));
    const h = this.wheels.map(
      (w) =>
        ray(
          this.x + w.a * sin(this.yaw) + w.b * cos(this.yaw),
          this.z + w.a * cos(this.yaw) - w.b * sin(this.yaw),
          0,
        ).height,
    );
    this.wheels.forEach((w,i)=>w.wy=h[i]);
    this.airborne=0;this.landing=0;
    this.heave = h.reduce((a, b) => a + b) / 4;
    this.pitch = (h[0] + h[1] - h[2] - h[3]) / (2 * (front + rear));
    this.roll = (h[0] + h[2] - h[1] - h[3]) / (4 * track);
    this.heave -= ((front - rear) * this.pitch) / 2;
    this.surface = "asphalt";
    this.done = false;
    this.slip = 0;
  }
  get stuck(){return !this.done&&!this.returning&&this.slowTime+1e-8>=H.stuckSeconds&&hypot(this.speed,this.side)*3.6<H.stuckKmh}
  rescue(){if(!this.stuck)return false;this.autoTurn=0;this.returning=H.returnTime;this.shield=H.returnTime+H.shieldSeconds;this.slowTime=0;return true}
  tick(input, assist = false) {
    const setup=this.setup;
    if (this.done) return;
    this.time += step;
    const full=assist===true||assist===2,stable=full||assist===1;
    this.shield=max(0,this.shield-step);
    if(this.returning>0){const k=min(1,step/this.returning);this.returning=max(0,this.returning-step);this.speed=this.side=this.rate=this.vp=this.vr=this.vy=this.pressure=this.keyTurn=this.release=this.steer=this.shift=0;
      this.x*=1-k;this.yaw*=1-k;this.pitch*=1-k;this.roll*=1-k;this.gear=1;this.heave+=(height(this.z,this.x)-this.heave)*k;for(let w of this.wheels)w.omega=0;return}
    // Доворачиваем только медленную машину против хода. Не переносим вдоль трассы.
    if(stable&&!this.autoTurn&&!this.wreck&&abs(this.yaw)>Math.PI/2&&hypot(this.speed,this.side)*3.6<H.alignKmh){
      this.autoTurn=H.alignSeconds;this.turnFrom=this.yaw;this.turnX=this.x;this.drift=0;
    }
    if(this.autoTurn>0){
      this.autoTurn=max(0,this.autoTurn-step);const f=this.autoTurn/H.alignSeconds;
      this.yaw=this.turnFrom*f*f*(3-2*f);this.x=clamp(this.turnX,-3*width(this.z),3*width(this.z))*(1-f)+this.turnX*f;
      this.speed=this.side=this.rate=this.keyTurn=this.steer=this.vy=this.vr=this.vp=this.pressure=this.shift=0;
      this.gear=1;this.slowTime=0;this.heave+=(height(this.z,this.x)-this.heave)*.15;for(const w of this.wheels)w.omega=0;
      this.resolveWalls();return;
    }
    this.slowTime=hypot(this.speed,this.side)*3.6<H.stuckKmh?this.slowTime+step:0;
    let u = this.speed,
      v = this.side,
      r = this.rate,
      throttle = +input.gas || 0,
      brake = +input.brake || 0,
      hand = !!input.hand,
      turn = (+input.left || 0) - (+input.right || 0);
    this.hitPulse *= exp(-step * 6.4);
    this.bump *= exp(-step * 14);
    this.notice = max(0, this.notice - step);
    if(brake&&throttle){throttle=0;this.gear=1}
    else if(brake&&u<.38){this.gear=-1;this.shift=this.pressure=0;throttle=1;brake=0}
    else if(throttle&&this.gear<0){if(u>=-.38){this.gear=1;this.shift=this.pressure=0}else{throttle=0;brake=1}}
    if(this.gear>1&&abs(u)<7){this.gear=1;this.shift=0}
    if (this.wreck) {
      brake = 1;
      throttle = 0;
    }
    if (brake && !this.wasBraking) {
      this.entrySpeed = hypot(u, v);
      this.brakeDistance = 0;
    }
    if (brake && this.entrySpeed > 2) {
      this.brakeDistance += hypot(u, v) * step;
      this.notice = 1.7;
    }
    if (this.wasBraking && !brake) this.exitKmh = hypot(u, v) * 3.6;
    this.wasBraking = !!brake;
    this.pressure +=
      (brake - this.pressure) * (1 - exp(-step * (brake ? 32 : 55)));
    this.braking = brake || hand;
    let S = sin(this.yaw),
      C = cos(this.yaw),
      a = abs(u);
    const speedTurn=setup?.turn||1;
    this.keyTurn+=clamp(turn-this.keyTurn,-step*speedTurn/(turn?H.turnTime:H.centerTime),step*speedTurn/(turn?H.turnTime:H.centerTime));
    const beta=atan2(v,max(5,a)),drifting=(hand||brake&&turn)&&u>7;
    this.drift=drifting?.58:max(0,this.drift-step*(turn?1:2));
    let maxAngle=speedTurn*wheelLimit(a*3.6),target=this.keyTurn*maxAngle+this.toe*min(1,a/6);
    const slipDeg=abs(atan2(v,max(1,a)))*180/Math.PI;
    const strength=clamp((slipDeg-H.slipStart)/(H.slipMax-H.slipStart),0,1);
    const rear=atan2(v-r*1.38,max(a,3));
    if(stable&&u>3){
      // Резерв угла для контрруля не зависит от ограничителя обычного руля.
      const correction=rear*(full?H.counter:.62)-clamp(r-this.keyTurn*maxAngle*u/3,-1,1)*.095;
      const base=target+clamp(correction*(hand?.36:1),-.215,.215);
      target=base+(clamp(rear,-.59,.59)-base)*strength;
      if(full&&!this.drift)throttle*=1-min(.28,abs(this.keyTurn)*.13+abs(beta)*.38);
      // Продольная тяга и боковое сцепление задней оси делят один предел.
      if(!hand)throttle*=1-H.traction*clamp((abs(rear)-.075)*6,0,1);
    }
    if (full && u > 3 && !this.drift && !strength) {
      const horizon=clamp(a*.48,5,16),curvature=rad(angle(this.z+horizon)-angle(this.z))/horizon;
      const error=-this.yaw-atan2(this.x,horizon*.83);
      target+=clamp(curvature*3.22+rad(error)*.56+(v/a)*.21-(r-u*curvature)*.078,-.29,.29)*(1-.68*abs(this.keyTurn));
      if(throttle&&!brake){let safe=H.fullMargin*cornerSpeed(this.z)*(setup?.corner||1)*(setup?1+(setup.speed-1)*.22:1);if(u>safe+.8){throttle=0;brake=clamp((u-safe)*.28,0,.82);this.pressure+=(brake-this.pressure)*.32;this.braking=true}}
    }
    this.steer += (target - this.steer) * (1 - exp(-step * (turn ? 17*speedTurn : 21)));
    let gear = this.gear,
      ratio = (gear < 0 ? -3.1 : ratios[gear - 1]) * 3.8;
    this.rpm +=
      0.13 *
      (max(
        950 + throttle * 950,
        abs((this.wheels[2].omega + this.wheels[3].omega) * 0.5 * ratio) * 9.55,
      ) -
        this.rpm);
    this.rpm = min(this.rpm, 8000);
    this.shift = max(0, this.shift - step);
    if (gear > 0 && !this.shift && !hand) {
      if (this.rpm > 6950 && gear < 6 && a > gear * 8) {
        this.gear++;
        this.shift = 0.21;
      } else if (this.rpm < 3100 && gear > 1) {
        this.gear--;
        this.shift = 0.16;
      }
    }
    const torque =
      (390 - 145 * ((this.rpm - 4700) / 4100) ** 2) *
      ratio *
      0.91 *
      (setup?.acc||1)*(1 - cfg.powerLoss*clamp((this.damage-cfg.wearFrom)/(1-cfg.wearFrom),0,1)) *
      throttle *
      (this.shift > 0.085 ? 0.16 : 1) *
      (gear < 0 ? 0.55 : 1) *
      (this.rpm >= 7650 ? 0.1 : 1);
    let Fx = 0,
      Fy = 0,
      moment = 0,
      total = 0,
      P = 0,
      B = 0,
      ground = 0,
      grip = 2;
    this.slip = 0;
    this.surface = "asphalt";
    const lsd = clamp(
      (this.wheels[3].omega - this.wheels[2].omega) * 18,
      -260,
      260,
    );
    let rough=0;
    for (let [i, w] of this.wheels.entries()) {
      let wx = this.x + w.a * S + w.b * C,
        wz = this.z + w.a * C - w.b * S;
      let o = this.heave + this.pitch * w.a + this.roll * w.b + 0.52,
        hit = ray(wx, wz, o),
        travel = 0.52 - hit.distance;
      w.offset = clamp(travel, -0.137, 0.125);
      let vel = w.previous === null ? 0 : (travel - w.previous) / step;
      w.previous = travel;
      let load =
        travel < -w.rest ? 0 : clamp(K * (w.rest + travel) + D * vel, 0, 11400);
      if (hit.surface === "kerb" || hit.surface === "gravel")
        this.bump = max(this.bump, min(0.8, abs(vel) * 0.17));
      if(load>20)rough+=hit.surface==='kerb'?cfg.barrier.kerb:hit.surface==='gravel'?cfg.barrier.gravel:0;
      w.load = load;
      w.surface = hit.surface;
      total += load;
      P += load * w.a;
      B += load * w.b;
      ground += hit.height * 0.25;
      let steer = i < 2 ? this.steer : 0,
        cs = cos(steer),
        sn = sin(steer),
        long = u - r * w.b,
        lat = v + r * w.a;
      let L = long * cs + lat * sn,
        T = lat * cs - long * sn,
        den = max(4, abs(L));
      let drive = i < 2 ? 0 : torque * 0.5 + (i === 2 ? lsd : -lsd),
        stop =
          this.pressure * (i < 2 ? 2350 : 1580) + (hand && i >= 2 ? 4600 : 0);
      let slipAngle = atan2(T, den),
        sy = -slipAngle / (i < 2 ? 0.115 : 0.127);
      let g = mu[hit.surface]*(setup?.grip||1);
      if (g < grip) {
        grip = g;
        this.surface = hit.surface;
      }
      // Integrate the fast wheel dynamics in substeps to avoid low-speed slip oscillation.
      const count = clamp(Math.ceil((load * 0.0085) / den), 2, 24),
        dt = step / count;
      let tx = 0,
        ty = 0;
      for (let n = 0; n < count; n++) {
        const slip = (w.omega * R - L) / den,
          sx = slip / 0.13,
          mag = hypot(sx, sy);
        const f = (g * load * tire(mag)) / max(0.00001, mag),
          fx = sx * f;
        tx += fx / count;
        ty += (sy * f) / count;
        const tc = hand
          ? 1
          : clamp(1 - (slip * sign(ratio) - 0.12) * 5, 0.28, 1);
        const absFactor =
          !hand && brake && a > 3
            ? clamp(1 + (slip * sign(L) + 0.11) * 7, 0.12, 1)
            : 1;
        const inertia = 2.35;
        let next = w.omega + ((drive * tc - fx * R) * dt) / inertia;
        w.omega = clamp(
          sign(next) * max(0, abs(next) - (stop * absFactor * dt) / inertia),
          -60,
          212,
        );
      }
      if (hand && i >= 2) ty *= 0.36;
      w.skid =
        load > 400
          ? clamp(
              (abs(w.omega * R - L) + 0.9 * abs(T) - (brake ? 1.1 : 1.75)) /
                4.5,
              0,
              1,
            )
          : 0;
      w.wx = wx;
      w.wz = wz;
      w.wy = hit.height;
      w.spin += w.omega * step;
      this.slip = max(this.slip, abs(slipAngle));
      let X = tx * cs - ty * sn,
        Y = ty * cs + tx * sn;
      Fx += X;
      Fy += Y;
      moment += Y * w.a - X * w.b;
    }
    let grade=(height(this.z+.15,this.x)-height(this.z-.15,this.x))/.3;
    const camber=height(this.z,1)-height(this.z);
    const drag =
      0.44 * u * a +
      M *
        (0.16 +
          (1 - throttle) * (0.42 + 0.000125 * this.rpm) +
          max(0,this.damage-cfg.wearFrom)*.3) *
        tanh(u);
    let ax = (total>2500&&gear>0&&!hand?throttle*H.lowPull*max(0,1-a/17):0)+(setup&&total>3000&&throttle&&!brake&&!this.wreck&&u>0?(setup.speed-1)*min(5,u*.15):0)+(total>3000&&!brake&&!this.wreck?2.65*(input.draft||0):0)+(input.boost&&total>3000&&!this.wreck&&!brake?(input.nitro?cfg.nitro.thrust:8.2)*(setup?.power||1):0)+(Fx - drag) / M - G * (grade * C + camber * S),
      ay = Fy / M - G * (camber * C - grade * S);
    this.ax += (ax - this.ax) * 0.12;
    this.ay += (ay - this.ay) * 0.12;
    if(route.id===1){
      if(total<450){this.airborne+=step;this.landing=.24}
      else {this.airborne=0;this.landing=max(0,this.landing-step)}
      if(this.landing>0){
        const ahead=this.z+min(4,max(0,u)*.095),slope=(height(ahead+2,this.x)-height(ahead-2,this.x))*.25;
        const want=clamp(slope*C+camber*S,-.105,.105);
        const bank=camber*C-slope*S;
        this.vp+=step*(190*(want-this.pitch)-24*this.vp);
        this.vr+=step*(175*(bank-this.roll)-23*this.vr);
        this.rate*=.985;
        if(total>1000)this.vy+=(grade*u-this.vy)*.057;
      }
      if(!hand&&total>500){this.rate*=.997}
    }
    this.vy += step * ((total - 0.88 * u * u) / M - G);
    this.heave += step * this.vy;
    this.vp += (step * (P + M * 0.54 * this.ax)) / 2280;
    this.vr += (step * (B + M * 0.54 * this.ay*(setup?.roll||1))) / 1240;
    this.pitch = clamp(this.pitch + this.vp * step, -0.25, 0.25);
    this.roll = clamp(this.roll + this.vr * step, -0.18, 0.18);
    this.rate = clamp(
      this.rate + step * (moment / 2360 - r * (hand ? 0.36 : 1.18)),
      -2,
      2,
    );
    if(route.id===1&&!hand&&total>500)v*=.995;
    this.speed = clamp(u + step * (ax + r * v), -10, setup?.limit||70);
    this.side = clamp(v + step * (ay - r * u), -24, 24);
    if(stable&&!full&&u>2&&total>400){
      // Стабилизация только по движению машины, без информации о центре дороги.
      const load=clamp((abs(rear)-.07)*7.5,0,1);
      const spinLimit=(hand?1.12:.43)+min(.62,6/u);
      const safe=clamp(this.rate,-spinLimit,spinLimit);
      this.rate+=(safe-this.rate)*min(1,step*21);
      const grip=hand?.65:1.55+load*6+strength*9;
      this.side*=exp(-step*grip);
      this.rate+=(beta*.82-this.rate)*step*(hand?strength*6:load*4+strength*9);
      if(hand&&turn){this.rate+=(turn*.76-this.rate)*step*7;this.side+=(-turn*u*.37-this.side)*step*3.5}
      if(!hand&&this.drift&&!turn)this.rate*=exp(-step*8);
    }
    if(full&&u>3&&total>400){
      const slide=abs(beta),excess=max(0,slide-(this.drift?H.driftLimit:.13)),gain=H.stability*(this.drift?(turn?.17:.7):1);
      this.side*=exp(-step*(gain+excess*18));if(this.drift&&!turn)this.rate*=exp(-step*11);
      this.rate+=(beta*.96-this.rate)*min(.5,step*(gain*.26+excess*13));
      if(this.drift&&turn&&u>7){this.side+=(-turn*u*.31-this.side)*step*3.8;this.rate+=(turn*.69-this.rate)*step*10}
    }
    if(full&&u>3&&!this.drift&&!strength&&total>0){
      const cmd=u*bend(this.z+u*.15)-1.88*this.yaw-.99*atan2(this.x,u*.39);
      const lock=1-.64*abs(this.keyTurn);
      this.rate+=(clamp(cmd,-1.18,1.18)-this.rate)*.084*lock;
      this.side*=.968;
    }
    if (a < 2.4) {
      let fade = step * (2.4 - a) * 9;
      this.side *= 1 - fade;
      this.rate += ((this.speed * this.steer) / 2.8 - this.rate) * fade;
    }
    if (!throttle && a < (brake ? 0.45 : 0.23) && abs(v) < 0.52) {
      this.speed = this.side = this.rate = 0;
      for (let w of this.wheels) w.omega = 0;
    }
    this.yaw = atan2(
      sin(this.yaw + this.rate * step),
      cos(this.yaw + this.rate * step),
    );
    this.x += step * (this.speed * S + this.side * C);
    // Integrate in road coordinates, retaining the inertial heading through turns.
    let dz=step*(this.speed*C-this.side*S)/max(.64,1-this.x*bend(this.z));
    this.yaw=rad(this.yaw-rad(angle(this.z+dz)-angle(this.z)));this.z+=dz;
    if(!Number.isFinite(this.z+this.x+this.heave+this.speed+this.yaw+this.roll+this.pitch)){const elapsed=this.time;this.reset(Number.isFinite(this.z)?this.z:0);this.time=elapsed;return}
    if(rough){const drag=exp(-step*rough*.5*min(1,a/12));this.speed*=drag;this.side*=drag}
    this.release=max(0,this.release-step);
    const edge=abs(this.x)/width(this.z);
    // Lane guidance belongs only to full assist, never pushes the vehicle sideways.
    if(full&&edge>3.1&&u>4&&!this.drift&&this.yaw*this.x>0){
      const edgeGain=min(1,(edge-3.1)*.87);
      this.rate-=Math.sign(this.x)*step*edgeGain*3.5;
    }
    this.resolveWalls();
    // Если нос упёрся в стену, газ даёт момент вдоль стены, не поперечный толчок.
    if(stable&&throttle&&!hand&&this.time-this.wallTime<.32&&this.yaw*this.wallSide>.18&&abs(this.yaw)<1.58&&u<8){
      this.rate=-sign(this.yaw)*max(1.28,min(cfg.barrier.escapeRate,abs(this.yaw)*3.0));
    }
    if (this.z < -25) {
      this.z = -25;
      this.speed = max(0, this.speed);
      this.side = 0;
    }
    if (this.z >= this.laps*route.length && !this.wreck) {
      this.z = this.laps*route.length;
      this.done = true;
    }
    if (
      !Number.isFinite(this.x + this.heave + this.speed) ||
      this.heave-ground>8 || ground-this.heave>3.7
    )
      {const t=this.time;this.reset(Number.isFinite(this.z)?this.z:0);this.time=t;}
  }
  resolveWalls() {
    // Body axes: b left, a forward. Solve contact impulses at the deepest corner.
    let side = 0,
      depth = 0,
      A,
      B,
      Z;
    const C = cos(this.yaw),
      S = sin(this.yaw);
    for (const a of [-1.9, 0, 2.32])
      for (const b of [-1.065, 1.065]) {
        const z = this.z + a * C - b * S,
          d = this.x + a * S + b * C - center(z),
          limit = width(z)*5.65;
        if (abs(d) - limit > depth) {
          side = sign(d);
          depth = abs(d) - limit;
          A = a;
          B = b;
          Z = z;
        }
      }
    if (!side) return;
    this.x -= side * (depth + 0.002);
    let d = this.yaw,
      nx = side * cos(d),
      nz = side * sin(d),
      tx = -sin(d),
      tz = cos(d);
    // Spread a broadside or square-on hit across the contact patch.
    let b = B * min(1, abs(nx) * 3.5),
      a = A * min(1, abs(nz) * 8);
    let arm = a * nx - b * nz,
      tarm = a * tx - b * tz,
      inv = 1 / M + (arm * arm) / 2360;
    let normal = this.side * nx + this.speed * nz + this.rate * arm;
    if (normal <= 0) return;
    const slide=this.side*tx+this.speed*tz,j=normal/inv;
    const speed=hypot(this.speed,this.side),incidence=atan2(abs(this.side*nx+this.speed*nz),abs(slide))*180/Math.PI;
    const [light,oblique,front]=cfg.barrier.loss;
    const [lo,mid,hi]=cfg.barrier.angle;
    const loss=incidence<=mid?light+(oblique-light)*clamp((incidence-lo)/(mid-lo),0,1):oblique+(front-oblique)*clamp((incidence-mid)/(hi-mid),0,1);
    const fresh=this.wallSide!==side||this.time-this.wallTime>cfg.barrier.repeat;
    this.wallSide=side;this.wallTime=this.time;
    const hit=fresh&&speed>2&&!this.shield;
    const along=hit?Math.sign(slide)*speed*(1-loss):slide*exp(-cfg.barrier.scrape*step);
    // Kill the velocity into the wall, not reverse it. Contact torque turns the nose only at contact.
    this.speed=along*tz;this.side=along*tx;
    const awayTurn=-side*sign(this.speed||1);
    this.rate=awayTurn*clamp(max(0,this.rate*awayTurn)*.98+min(.6,normal*.16),0,1.4);
    if(!hit)return;
    this.impacts++;
    const dv = j / M,
      severity = clamp((0.6 * dv + 0.4 * normal - 1.1) / 16, 0.025, 1);
    this.lastHit = this.time;
    this.hitPulse = severity;
    this.vp -= clamp((j * nz * 0.19) / 2280, -0.8, 0.8);
    this.vr += clamp((j * nx * 0.15) / 1240, -1, 1);
    const oldDamage = this.damage;
    this.damage = clamp(this.damage + severity ** 1.5 * cfg.barrier.damage, 0, 1);
    this.motor = min(1, this.motor + severity * (a > 0 ? 0.82 : 0.28));
    if (a > 0)
      this.toe = clamp(this.toe + severity * nx * 0.007, -0.038, 0.038);
    if (this.damage >= 1) this.wreck = true;
    this.hits.push({
      x: this.x + a * S + b * C,
      z: this.z + a * C - b * S,
      y: this.heave + 0.52,
      a,
      b,
      nx,
      nz,
      severity,
      loss: Math.floor(this.damage * 100) - Math.floor(oldDamage * 100),
      slide,
      side,
      time: this.time,
    });
    if (this.hits.length > 40) this.hits.shift();
  }
}

const curves=new Map();
export function cornerSpeed(s){if(!curves.has(route.id)){
 let a=Array.from({length:route.length},(_,j)=>min(45,Math.sqrt([8.25,6.45,6.86][route.id]/max(.001,abs(bend(j))))));
 for(let i=2*a.length-1;i>=0;i--){let j=i%a.length;a[j]=min(a[j],Math.sqrt(a[(j+1)%a.length]**2+9.25))}curves.set(route.id,a)}return curves.get(route.id)[floorIndex(s)]}
function floorIndex(s){return Math.floor(wrap(s))}

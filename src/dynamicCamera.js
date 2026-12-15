import {angle,rad,height} from './routes.js';
// Chase-camera offsets in metres/radians/degrees. No writes to Vehicle.
const {min,max,abs,atan2,exp}=Math;
const clamp=(v,a,b)=>min(b,max(a,v));
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
export class DynamicCamera {
  constructor(){this.reset()}
  reset(){
    this.pull=this.turn=this.lift=this.fov=this.roll=this.height=0;
    this.air=this.compression=this.stroke=this.v=this.long=this.sideslip=this.flight=0;
    this.preview=this.curve=this.bank=this.impact=0;
    this.pace=this.flow=0;
    this.ready=false;this.wasY=0;this.cool=0;this.approach=0;
  }
  tick(car,roadY,dt){
    // Two cascaded low-pass stages for acceleration, sideslip and lift.
    const fast=1-exp(-dt/.064), follow=1-exp(-dt/.112);
    const speed=max(0,car.speed),weight=smooth(speed/7), load=car.wheels[0].load+car.wheels[1].load+car.wheels[2].load+car.wheels[3].load;
    // Camera only: combine absolute road speed and fraction of this build's limiter.
    const limit=clamp(car.setup?.limit||60,38,95);
    const v=Math.hypot(speed,car.side),rate=.56*v/52+.44*v/limit;
    const pace=smooth((rate-.17)/.82),flow=smooth((rate-.155)/.74);
    this.pace+=(pace-this.pace)*(this.ready?1-exp(-dt/.16):1);
    this.flow+=(flow*(1+.58*(1-flow))-this.flow)*(this.ready?1-exp(-dt/.095):1);
    const rise=this.ready?(roadY-this.wasY)/dt:0;
    this.wasY=roadY;this.ready=true;
    this.cool=max(0,this.cool-dt);
    if(load<450){
      this.air+=dt;
      this.approach=max(this.approach,rise-car.vy);
    }else if(load>1700){
      if(this.air>.065&&this.cool===0){
        const intensity=smooth((this.air-.055)/.21)*.48+smooth((max(this.approach,rise-car.vy)-.8)/4.3)*.52;
        this.impact=min(3.15,3.15*intensity);this.cool=.34;
      }
      this.air=this.approach=0;
    }
    // Single critically damped landing stroke, no oscillation.
    // Spread the landing impulse in time rather than changing velocity at contact.
    const kick=this.impact*(1-exp(-dt/.031));this.impact-=kick;
    this.v+=(-29*this.v-210.25*this.stroke)*dt-kick;
    this.stroke+=this.v*dt;
    this.compression+=(this.stroke-this.compression)*(1-exp(-dt/.035));
    const gap=clamp(car.heave-roadY-.025,0,.95);
    this.flight+=(gap*smooth(this.air/.105)-this.flight)*fast;
    this.height+=(this.flight*.46-this.height)*(1-exp(-dt/.076));
    this.lift=this.height+this.compression;
    const g=clamp(car.ax/10,-1,1)*weight*(1-smooth(car.hitPulse*2));
    this.long+=(g-this.long)*fast;
    const impulse=clamp(this.long,-1,1);
    this.pull+=((impulse>0?.53:.46)*impulse-this.pull)*follow;
    const slip=atan2(car.side,max(speed,6));
    const turn=clamp(slip*.43,-.108,.108)*smooth((abs(slip)-.026)/.115)*smooth((speed-4)/9);
    this.sideslip+=(turn-this.sideslip)*fast;
    this.turn+=(this.sideslip-this.turn)*follow;
    // Road tangent ahead, in route coordinates. Suppress during spins and at low speed.
    const anticipation=rad(angle(car.z+clamp(speed*.56,7,18))-angle(car.z-2));
    const bias=clamp(anticipation*.20,-.081,.081)*smooth((speed-6)/12)
      *(1-smooth((abs(slip)-.07)/.22))*(1-smooth((abs(car.yaw)-.3)/.5));
    this.curve+=(bias-this.curve)*fast;
    this.preview+=(this.curve-this.preview)*follow;
    this.roll=this.turn*.06;
    this.bank+=(clamp(car.side*.008,-.072,.072)-this.bank)*(1-exp(-dt/.085));
    this.fov+=(impulse*(impulse>0?1.36:.82)-this.fov)*follow;
  }
}

// A symmetric spatial filter avoids frame-rate lag at crests. No camera history across cuts.
export function roadCorrection(z,x,raw){
  return clamp((height(z-6,x)+4*height(z-3,x)+4*height(z+3,x)+height(z+6,x)-10*raw)/16,-.27,.27);
}

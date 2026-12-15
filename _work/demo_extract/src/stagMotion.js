import {width,route} from './routes.js';
const {sin,cos,min,max,abs,PI}=Math;
const sat=u=>min(1,max(0,u)),smooth=u=>sat(u)**2*(3-2*sat(u));
// Shoulder -> rail -> braking strides -> stand -> pivot away. All values in metres.
export function stagMotion(e,t){
 const w=width(e.target),hit=e.fall!=null,dt=hit?max(0,t-e.fall):0;
 const r=t-min(dt,1.15),out=max(0,r-(hit?min(2.52,e.fall):2.52));
 const approach=sat(r/1.31),runIn=1-approach**1.68*(2.68-1.68*approach);
 const recoil=smooth(dt/.43),pivot=smooth(out/.62),dash=max(0,out-.32);
 const escape=7.1*(dash-.22*(1-Math.exp(-dash/.22)));
 e.down=hit?smooth(dt/.26)*(1-smooth((dt-.7)/.45)):0;
 e.x=1.73*w+(6.35-.11*w)*runIn+escape+recoil*.88;
 e.turn=-1.5-.52*smooth((r-.79)/.56)-2.88*pivot;
 e.focus=e.target+1.56*recoil-.34*smooth((r-.88)/.53)-.52*pivot+escape*.17;
 e.travel=6.24*(1-runIn)+escape+1.15*pivot;
 e.gait=min(1,6*approach,(1-approach)*6)+smooth(out/.45);
 const rail=(e.x-5.9*w)/2.18;
 e.jump=(route.id===1?.81:1.29)*max(0,1-rail*rail)**2*(1-e.down);
 e.alert=smooth((r-.67)/.68)*(1-pivot);
 if(hit||e.x>7.1)return;
 // Axial chain approximates rump, rib cage and brisket. Not the rack or tail.
 for(const [z,radius] of hull){const x=e.x+z*sin(e.turn),s=z*cos(e.turn);e.boxes.push([x,s,radius,radius])}
}
const hull=[[-.525,.188],[-.32,.232],[-.09,.251],[.15,.252],[.37,.23],[.555,.167]];
// Circle against vehicle footprint in car coordinates. Rounded corners, not a world AABB.
export function touchesStag(dx,dz,yaw,r){
 const c=cos(yaw),s=sin(yaw),u=max(0,abs(dx*c+dz*s)-.96),v=max(0,abs(dz*c-dx*s)-2.16);
 return u*u+v*v<=r*r;
}

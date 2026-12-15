import {point,width} from './routes.js';
// Stay in the free space above the asphalt, including the inside of hairpins.
export function orbit(s,yaw,pitch,r){
 const along=-Math.cos(yaw)*r*Math.cos(pitch),z=s+Math.max(-9,Math.min(9,along));
 const side=Math.sin(yaw)*Math.cos(pitch)*Math.min(r,4.14*Math.min(width(s),width(z),width((s+z)/2)));
 return point(z,side,Math.max(1.48,Math.min(4.08,.74+r*Math.sin(pitch))));
}

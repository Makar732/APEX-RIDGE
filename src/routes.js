import {noise} from './sky.js';
import * as T from 'three';
const {sin,cos,PI,hypot,atan2,abs,max,min,floor}=Math;
const controls=[
 [[0,0],[0,75],[28,136],[103,179],[114,221],[71,249],[-29,232],[-82,266],[-67,320],[32,342],[155,318],[225,218],[208,152],[162,95],[184,33],[231,-14],[195,-78],[107,-80],[55,-124],[5,-100],[0,-48]],
 [[0,0],[0,81],[-38,144],[-22,203],[52,224],[123,199],[165,145],[122,78],[74,25],[97,-41],[153,-100],[111,-152],[35,-118],[0,-63]],
 [[0,0],[0,125],[0,235],[13,268],[45,269],[61,237],[61,86],[75,56],[143,56],[166,89],[166,193],[189,222],[246,222],[277,188],[277,-105],[250,-135],[178,-135],[154,-110],[154,-54],[132,-31],[86,-39],[70,-103],[37,-125],[5,-102],[0,-54]]];
function make(pts,id){
 const spline=new T.CatmullRomCurve3(pts.map(([x,z])=>new T.Vector3(x,0,z)),true);spline.arcLengthDivisions=8192;
 const points=spline.getSpacedPoints(Math.round(spline.getLength()*2));points.pop();const n=points.length;
 const nodes=points.map((p,i)=>{let a=new T.Vector3();for(let j=-20;j<=20;j++)a.add(points[(i+j+n)%n]);return a.multiplyScalar(1/41)});
 const origin=nodes[0].clone();let yaw=nodes[1].clone().sub(nodes[n-1]);let rot=-atan2(yaw.x,yaw.z);for(let v of nodes)v.sub(origin).applyAxisAngle(new T.Vector3(0,1,0),rot);
 const dist=[0];for(let i=0;i<n;i++)dist.push(dist[i]+nodes[i].distanceTo(nodes[(i+1)%n]));
 const length=Math.round(dist[n]);let xy=[],angles=[],j=0;
 for(let i=0;i<length*2;i++){let d=i*dist[n]/(length*2);while(dist[j+1]<d)j++;xy.push(nodes[j].clone().lerp(nodes[(j+1)%n],(d-dist[j])/(dist[j+1]-dist[j])))}
 let N=xy.length;for(let i=0;i<N;i++){let a=xy[(i+N-3)%N],b=xy[(i+3)%N];angles.push(atan2(b.x-a.x,b.z-a.z))}
 return {id,length,xy,angles,tunnel:[[.493,.548],[0,0],[.639,.702]][id].map(f=>Math.round(f*length)),bridge:[[.703,.78],[0,0],[.3,.443]][id].map(f=>Math.round(f*length))}
}
export const tracks=controls.map(make);export let route=tracks[0];
export function useRoute(i){route=tracks[i]}
export function wrap(s){let L=route.length;return ((s%L)+L)%L}
export function delta(s){return wrap(s+route.length*.5)-route.length*.5}
export const rad=a=>atan2(sin(a),cos(a));
export function angle(s){let k=wrap(s)*2,j=floor(k),a=route.angles;return a[j]+rad(a[(j+1)%a.length]-a[j])*(k-j)}
export const bend=s=>rad(angle(s+2)-angle(s-2))/4;
const smooth=t=>{t=min(1,max(0,t));return t*t*(3-2*t)};
const band=(s,a,b,l)=>smooth((s-a)/l)*smooth((b-s)/l);
export function width(s){return route.id===1?1-.234*(band(wrap(s),149,243,26)+band(wrap(s),534,648,27)):1}
export function elevation(s){s=wrap(s);let t=2*PI*s/route.length;
 if(route.id===0)return 14*(1-cos(t))+4.6*sin(3*t)+3.2*sin(2*t);
 if(route.id===2)return 8*band(s,route.bridge[0]-75,route.bridge[1]+78,78)-3.2*band(s,route.tunnel[0]-55,route.tunnel[1]+55,55);
 let y=3.2*sin(t*2)+1.18*sin(t*5)+band(s,78,route.length-35,20)*(.043*sin(.56*s)+.058*sin(.31*s));
 for(let c of [110,291,575]){let d=s-c;y+= .64*band(d,-17,12,12)}return y-1.07*band(s,380,439,19)
}
export function height(s,w=0){return elevation(s)+w*.023*sin(8*PI*s/route.length)}
export function point(s,w=0,h=0){let k=wrap(s)*2,j=floor(k),v=route.xy[j].clone().lerp(route.xy[(j+1)%route.xy.length],k-j),a=angle(s);v.x+=cos(a)*w;v.z-=sin(a)*w;v.y=height(s,w)+h;return v}
export const road=(s,w=0,h=0)=>point(s,w*width(s),h);
export function align(o,s,w=0,h=0){o.position.copy(road(s,w,h));o.rotation.set(-Math.atan((height(s+1,w)-height(s-1,w))*.5),angle(s),Math.atan(height(s,1)-height(s)), 'YXZ')}
export function inTunnel(s){let [a,b]=route.tunnel;return wrap(s)>a&&wrap(s)<b}
export function onDeck(s){let [a,b]=route.bridge;return wrap(s)>a&&wrap(s)<b}
export function ford(s){return route.id===1&&wrap(s)>397&&wrap(s)<422}
export function puddle(s,x){if(route.id!==1)return false;if(ford(s))return true;
 const u=.5+x/width(s)/10.24,v=1-(wrap(s)/13.5)%1,d=abs(u-.5),rut=Math.exp(-((abs(abs(d-.224)-.095+.016*sin(7*v))/.045)**2));
 return noise(u*6,v*9)*.83+noise(u*35,v*32)*.17+rut*.135>.73}
export function clearRoad(v,r){for(let i=0;i<route.xy.length;i+=6){let p=route.xy[i];if((v.x-p.x)**2+(v.z-p.z)**2<(r+6)**2)return false}return true}

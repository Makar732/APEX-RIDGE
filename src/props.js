import * as T from 'three';
import {add,grid,TAU,canvas,tex,random} from './kit.js';
export function node(parent,x=0,y=0,z=0){const o=new T.Group();o.position.set(x,y,z);parent.add(o);return o}
export function shaft(o,m,a,b,r,t=r,n=8){const p=new T.Vector3(...a),q=new T.Vector3(...b),d=q.clone().sub(p);const s=add(o,new T.CylinderGeometry(t,r,d.length(),n),m);s.position.lerpVectors(p,q,.5);s.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return s}
export function shell(o,m,stations,power=.7,n=32){const f=a=>Math.sign(a)*Math.pow(Math.abs(a),power);return add(o,grid(n,stations.length-1,(u,v,i,j)=>{let [z,w,lo,hi]=stations[j];return [w*f(Math.cos(TAU*u)),lo+(hi-lo)*(.5+.5*f(Math.sin(TAU*u))),z]}),m)}
export function grain(mode){let c=canvas(256),a=random(78);c.fillStyle='#ddd';c.fillRect(0,0,256,256);for(let i=0;i<4500;i++){c.fillStyle=`rgba(50,37,31,${a()*.31})`;c.fillRect(a()*256,a()*256,mode?1+a()*2:6,mode?a()*39:1)}return tex(c,true)}

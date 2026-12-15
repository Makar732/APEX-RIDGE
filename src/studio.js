import * as T from 'three';
import {lit,mat,bevel,batch,ring,TAU,canvas,tex} from './kit.js';
export function hangar(root){
 const floor=mat(0x353b44,.29,.49),steel=mat(0x212735,.33,.73),wall=mat(0x161d27,.75),strip=lit(0xcceaff,3),amber=lit(0xff4708,2.6);
 ring(root,[[0,-.008],[4.2,-.008],[4.33,-.05],[14,-.05]],floor,0,0,0,'y',116);
 ring(root,[[3.95,0],[3.984,0]],strip,0,0,0,'y',116);ring(root,[[3.88,0],[3.92,0]],steel,0,0,0,'y',116);
 ring(root,[[11,-.14],[11,4.6],[10.1,5.3],[7,6],[0,6]],wall,0,0,0,'y',56);
 for(let i=0;i<52;i++){let a=TAU*i/52;let x=Math.sin(a),z=Math.cos(a);bevel(root,x*10.6,2.54,z*10.6,.19,5.2,.31,steel).rotation.y=a;if(i%4===0)bevel(root,x*10.39,2.12,z*10.39,.085,4.32,.089,i%3?strip:amber).rotation.y=a}
 for(let y of [.12,.25,4.08,4.28])ring(root,[[10.36,y],[10.36,y+.061]],y>4?strip:amber,0,0,0,'y',64);
 for(let i=-4;i<=4;i++)bevel(root,0,5.12,i*1.21,12,.06,.37,strip);
 batch(root);
 let c=canvas(1024,512);const g=c.createLinearGradient(0,0,0,512);for(const [v,k] of [[0,'#edf2fa'],[.23,'#adbdd3'],[.48,'#354156'],[.61,'#202733'],[1,'#696971']])g.addColorStop(v,k);c.fillStyle=g;c.fillRect(0,0,1024,512);
 for(const [x,y,color] of [[265,162,'#fff6e5'],[770,133,'#f4fbff']]){const l=c.createRadialGradient(x,y,8,x,y,208);l.addColorStop(0,color);l.addColorStop(1,color+'00');c.fillStyle=l;c.fillRect(0,0,1024,512)}
 let env=tex(c);env.mapping=T.EquirectangularReflectionMapping;return env
}

import {vehicle,cars} from './src/auto.js';import {Vehicle} from './src/physics.js';import {useRoute} from './src/routes.js';import {build} from './src/economy.js';import assert from 'node:assert/strict';
globalThis.document={createElement(){return {getContext(){return new Proxy({canvas:this},{get:(o,k)=>o[k]??(()=>{})})}}}};
let rows=[];
for(let i=0;i<7;i++){let {model,wheels}=vehicle(i,0x726fac);let arr=[];for(let o of model.children){if(!o.isMesh||o.material.name!=='Paint')continue;let p=o.geometry.attributes.position;for(let j=0;j<p.count;j++){let x=p.getX(j),y=p.getY(j),z=p.getZ(j);if(Math.abs(x)>.743&&y<.92)arr.push([x,y,z])}}
 function fit(w,turn,offset){let min=100,pt;for(let [x,y,z] of arr){let X=x-w.b,Z=z-w.a;let b=X*Math.cos(turn)-Z*Math.sin(turn),u=X*Math.sin(turn)+Z*Math.cos(turn);if(Math.abs(b)>.105)continue;let gap=Math.hypot(y-.384-offset,u)-.384;if(gap<min){min=gap;pt=[x,y,z]}}return [min,pt]}
 let initial=100,min=100,worst,spun=false,brake=false,light=false,clear=true;let controls=model.children.find(o=>o.isGroup&&!wheels.some(w=>w.mount===o)&&o.children[0]?.isGroup);
 model.traverse(o=>{if(o.material?.name==='Brakelight')brake=true;if(o.material?.name==='Headlight')light=true;if(o.material?.transparent)clear&&=!o.material.depthWrite});
 if(i===3){let p=model.children.find(o=>o.isGroup&&o.children[0]?.isMesh);model.userData.raise(0);let v=p.rotation.x;model.userData.raise(1);assert(Math.abs(p.rotation.x-v)>.65)}
 for(let w of wheels){let q={a:w.mount.position.z,b:w.mount.position.x};initial=Math.min(initial,fit(q,0,0)[0]);let m=w.mount.children[1];w.w.rotation.x=.75;assert(m.rotation.x===0);w.w.rotation.x=0}
 for(let z=0;z<3;z++){useRoute(z);let v=new Vehicle();v.setup=build(i,undefined,z);v.reset([296,469,215][z]);for(let j=0;j<480;j++){v.tick({gas:j<340,left:j>207&&j<=222,right:j>237&&j<253,brake:j>346},1);if(j%12)continue;
 if(model.userData.turn){model.userData.turn(-v.steer);assert(controls.children[0].rotation.z*v.steer<=0);spun||=Math.abs(controls.children[0].rotation.z)>.01}
 for(let k=0;k<4;k++){let w=wheels[k],t=v.wheels[k];let [gap,pt]=fit({a:w.mount.position.z,b:w.mount.position.x},k<2?v.steer:0,t.offset);if(gap<min){min=gap;worst={z,k,j,pt,travel:t.offset,turn:v.steer}}}}}
 rows.push({id:i,name:cars[i],initial,min,worst,spun,brake,light,clear})}
console.log(JSON.stringify(rows))

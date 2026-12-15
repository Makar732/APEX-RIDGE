import assert from 'node:assert/strict';
import * as T from 'three';
import {vehicle,cars} from './src/auto.js';
import {vehicleVFX} from './src/vehicleVFX.js';
import {Vehicle,ray} from './src/physics.js';
import {useRoute,point} from './src/routes.js';
globalThis.document={createElement(){return {getContext(){return new Proxy({canvas:this},{get:(o,k)=>o[k]??(()=>{})})}}}};
const camera=new T.PerspectiveCamera(),audio={splash(){}},group=new T.Group();
const fx=vehicleVFX(group,camera,()=>{}),stage={},sim=new Vehicle();
let bot,ai,player,q=1;
function start(i,zone){useRoute(zone);sim.reset();sim.speed=24;sim.rpm=7140;sim.laps=Infinity;stage.dropsAt=-10;sim.time=0;
 player=vehicle(i,0xff3322);ai=vehicle(i,0xff3322,true);ai.group=new T.Group();ai.group.add(ai.model);bot={z:0,x:1,v:0,slide:0,brake:false};
 fx.bind(sim,player,[bot],[ai]);assert.equal(fx.drivers,2);
}
function run(z,b=z+10,skid=0){sim.z=z;sim.time+=.025;bot.z=b;
 camera.position.copy(point(z-6,0,2));ai.group.position.copy(point(b,1));player.model.position.copy(point(z,sim.x));
 for(const w of sim.wheels){w.wz=z+w.a;w.wx=sim.x+w.b;const h=ray(w.wx,w.wz,0);w.wy=h.height;w.surface=h.surface;w.load=3320;w.skid=skid;w.omega=sim.speed/.384}
 fx.tick(sim,zone(),q,stage,audio);fx.draw(sim.time);assert(fx.count<=1240);return fx.count;
}
import {route} from './src/routes.js';const zone=()=>route.id;
for(let i=0;i<7;i++){
 start(i,0);const pipes=player.model.userData.outlets?.length||0;assert.equal(pipes,[4,4,4,4,2,2,0][i]);assert.equal(pipes,ai.model.userData.outlets?.length||0);
 assert.equal(run(110),0);sim.gear++;assert.equal(run(110.6),pipes*2);
 sim.time+=.25;bot.v=12.7;run(111);bot.v=13.2;assert.equal(run(111.5),pipes*2);
 sim.time+=.25;bot.v=21;bot.skidding=true;for(let j=0;j<8;j++)run(112+j*.5);assert(fx.count>0);assert(group.children[1].visible);
 sim.braking=bot.brake=true;for(let j=0;j<4;j++)run(116+j*.5,125,.88);
 for(const car of [player,ai]){let signals=0;car.model.traverse(o=>{if(o.material?.name==='Brakelight'){signals++;assert(o.material.emissiveIntensity>4)}});assert(signals>0)}
 start(i,1);bot.v=25;for(let j=0;j<8;j++)run(380+.5*j,394+j*.5);assert.equal(stage.dropsAt,-10);
 for(let j=0;j<22;j++)run(385+j*.5);assert.equal(stage.dropsAt,-10);run(396);assert.equal(stage.dropsAt,sim.time);let stamp=stage.dropsAt;
 for(let j=1;j<=65;j++)run(396+.5*j);assert.equal(stage.dropsAt,stamp);assert(fx.count>0);
 start(i,2);for(let j=0;j<6;j++)run(74+j*.6);assert(fx.count>0);assert.equal(stage.dropsAt,-10);
 fx.clear();fx.draw(0);assert.equal(fx.count,0);console.log(cars[i],pipes,'outlets, player + AI: OK');
}
start(4,1);sim.x=10;for(let i=0;i<17;i++)run(394+i*.6);assert.equal(stage.dropsAt,-10);
start(4,1);run(399);run(400);assert.equal(stage.dropsAt,-10);run(420);run(423.5);run(422.8);assert.equal(stage.dropsAt,sim.time);
for(q=0;q<3;q++){start(0,0);bot.v=28;bot.skidding=true;run(10,115);run(11,116);assert.equal(fx.count,0);for(let i=0;i<130;i++)run(12+i*.6,25+i*.6,1);assert(fx.count>0);fx.draw(12);assert.equal(fx.count,0)}
console.log('gate, reverse entry, culling, cleanup: OK');

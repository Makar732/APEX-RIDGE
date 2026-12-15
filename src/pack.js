import {createRibbon,placeNames} from './raceOverlay.js';
import {wetLens} from './wetLens.js';
import {finishBody} from './coachLight.js';
import * as T from 'three';
import {vehicle} from './auto.js';
import {TAU,mat,lit,add,canvas,tex,ring,batch,dispose,grid} from './kit.js';
import {point,route,angle,align,delta,wrap,height,width} from './routes.js';
const {cos,sin,floor,abs,min,max}=Math;
export const clock=v=>`${floor(v/60)}:${(v%60).toFixed(2).padStart(5,'0')}`;
function contactTexture(){
 const ctx=canvas(64,128);ctx.filter='blur(6px)';ctx.fillStyle='white';ctx.beginPath();if(ctx.roundRect)ctx.roundRect(10,11,44,106,12);else ctx.rect(10,11,44,106);ctx.fill();ctx.filter='blur(2px)';for(const x of [9,55])for(const y of [28,99]){ctx.beginPath();ctx.ellipse(x,y,3.7,7,0,0,TAU);ctx.fill()}
 return tex(ctx)
}
export function opponent(a,contact=null){
 const {model,wheels}=vehicle(a.car,a.color,true);model.userData.raise?.(1);finishBody(model,true);
 const lamps=[];model.traverse(o=>{let m=o.material;if(!m)return;if(m.name==='Paint')m.name='Rival';if(m.name==='Brakelight')lamps.push(m);o.castShadow=m.name==='Rival'||m.name==='Sidewall';
 });

 let shadow=add(model,grid(1,1,(x,y)=>[(x-.5)*2.73,.022,(y-.5)*5.11]),new T.MeshBasicMaterial({map:contact||contactTexture(),color:0x080612,transparent:true,opacity:.78,depthWrite:false,side:T.DoubleSide}));
 // Keep each car's own windows, wings, lenses and body even in the distance.
 // Cluster only dense surfaces, retaining material boundaries and original UVs.
 const lod=[];model.traverse(o=>{
  if(!o.isMesh)return;o.frustumCulled=false;if(o.parent!==model)return;
  const g=o.geometry,ix=g.index?.array;if(!ix||ix.length<2400||o.material.transparent||o.material.isMeshBasicMaterial||o.material.emissiveIntensity>1)return;
  const p=g.attributes.position,remap=new Uint32Array(p.count),seen=new Map(),out=[];
  for(let j=0;j<p.count;j++){
   const h=Math.round(p.getX(j)*23)+256*Math.round(p.getY(j)*23)+65536*Math.round(p.getZ(j)*23);
   if(!seen.has(h))seen.set(h,j);remap[j]=seen.get(h);
  }
  for(let k=0;k<ix.length;k+=3){const x=remap[ix[k]],y=remap[ix[k+1]],z=remap[ix[k+2]];if(x!==y&&y!==z&&z!==x)out.push(x,y,z)}
  if(!out.length||out.length>.9*ix.length)return;
  const low=new T.BufferGeometry();for(const key in g.attributes)low.setAttribute(key,g.attributes[key]);low.setIndex(out);o.userData.lods=[g,low];lod.push(o);
 });
 const group=new T.Group();group.add(model);return {group,model,lamps,wheels,shadow,lod,low:false}
}
export function pack(scene){
 const $=id=>document.getElementById(id);let contact=null,debug=false,cars=[],names=[],heat,proj,base,old='',call='',until=0,randoms=[],first=true;
 const frustum=new T.Frustum(),projView=new T.Matrix4(),bound=new T.Sphere(new T.Vector3(),3.52);
 let map=$('circuit').getContext('2d'),overlay=$('sparks').getContext('2d');
 const ribbon=createRibbon($('ribbon'));let layoutKey='',blocks=[];
 function reserved(){
  const W=innerWidth,H=innerHeight,key=W+':'+H+document.body.className+!!$('callout').textContent+$('ribbon').hidden+$('ribbon').textContent+($('treeLight').style.display==='flex')+$('warning').hidden;
  if(key!==layoutKey){layoutKey=key;blocks=Array.from(document.querySelectorAll('header .row,header #health,#rank,#timeLite,#circuit,#ribbon,#treeLight,#callout,#warning,#meter,#touch button,#nbar,#flagmsg')).map(e=>e.getBoundingClientRect()).filter(b=>b.width&&b.height)}
  return blocks;
 }
 function reset(){projected=[];layoutKey='';ribbon.reset();debug=false;$('drivers').classList.remove('diagnostic');for(let o of cars)dispose(o.group);cars=[];contact?.dispose();contact=null;names=[];proj=null;randoms=[];
 if(base){base.width=base.height=1;base=null}
 $('drivers').replaceChildren();$('drivefx').style.background='';$('flagmsg').textContent='';$('treeLight').style.display='none';old=call='';until=0;heat=null}
 function init(h){reset();heat=h;first=true;names=[];
 if(h.ai.length){contact=contactTexture();contact.userData.gridOwner=true}
 for(let a of h.ai){const car=opponent(a,contact);scene.add(car.group);cars.push(car);let tag=document.createElement('span');tag.textContent=a.name;tag.style.setProperty('--id','#'+a.color.toString(16).padStart(6,'0'));$('drivers').appendChild(tag);names.push(tag)}
 const points=route.xy,xx=points.map(p=>p.x),zz=points.map(p=>p.z),x0=min(...xx),z0=min(...zz),w=max(...xx)-x0,l=max(...zz)-z0,k=min(292/w,254/l);proj=s=>{let v=point(s);return [175-(v.x-x0-w*.5)*k,155-(v.z-z0-l*.5)*k]};
 base=document.createElement('canvas');base.width=350;base.height=310;let g=base.getContext('2d');g.beginPath();g.lineJoin='round';for(let i=0;i<route.length;i+=3)g.lineTo(...proj(i));g.closePath();g.strokeStyle='#050d20e8';g.lineWidth=21;g.stroke();g.strokeStyle='#ffffffed';g.lineWidth=8;g.stroke();let [x,y]=proj(0);g.fillStyle='#ff6923';g.fillRect(x-15,y-5,30,10);
 randoms=Array.from({length:175},()=>[Math.random(),Math.random(),Math.random()]);
 }
 function notify(t,msg){call=msg;until=t+1.06}
 let projected=[];
 function draw(sim,cam,q,hide){if(!heat)return;cam.updateMatrixWorld();frustum.setFromProjectionMatrix(projView.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));const labels=[],named=!document.body.classList.contains('noNames');
 for(let i=0;i<cars.length;i++){let a=heat.ai[i],g=cars[i],d=delta(a.z-sim.z),tag=names[i];tag.style.whiteSpace='nowrap';
 const caption=debug?`${a.name} · ${{line:'линия',pass:'обгон',defend:'защита',attack:a.anger?'ответная атака':'атака',recover:a.err?'ошибка':'возврат'}[a.state]} · ${Math.round(a.z-sim.z)} м · ${clock(a.target)}`:a.name;if(tag.textContent!==caption)tag.textContent=caption;tag.hidden=true;g.group.visible=!hide&&!a.finish&&d> -25&&d<[190,240,290][q];if(!g.group.visible)continue;
 align(g.group,a.z,a.x/width(a.z),.008);g.group.rotateY(a.slide);bound.center.copy(g.group.position);bound.center.y+=.83;if(!frustum.intersectsSphere(bound)){g.group.visible=false;continue}const limit=[34,48,72][q]+(g.low?-3:3),low=g.group.position.distanceToSquared(cam.position)>limit*limit;
 const dist=g.group.position.distanceTo(cam.position);g.model.userData.range(dist);
 const off=dist>(g.noCast?18:22);if(off!==g.noCast){g.noCast=off;g.model.traverse(o=>{if(o.isMesh)o.castShadow=!g.noCast&&['Sidewall','Rival'].includes(o.material.name)})}
 if(low!==g.low){g.low=low;for(const o of g.lod)o.geometry=o.userData.lods[+low]}
 if(g.model.visible){g.model.userData.turn?.(angle(a.z)-angle(a.z+2.8));for(let {w,mount,front} of g.wheels){w.rotation.x=a.z/.384;mount.rotation.y=front?angle(a.z+2.8)-angle(a.z):0}}
 if(debug||named&&dist<106){const u=bound.center;u.y+=.98;u.project(cam);
  if(u.z>=-1&&u.z<1&&abs(u.x)<1&&abs(u.y)<1)labels.push({tag,d:dist,x:(.5+.5*u.x)*innerWidth,y:(.5-.5*u.y)*innerHeight})}
 }
 projected=labels;if(!debug)return;
 const used=[];for(let pos of labels.sort((a,b)=>a.d-b.d)){let {tag,x,y}=pos;x=max(117,min(innerWidth-117,x));y=min(innerHeight-40,max(135,y));while(used.some(p=>abs(p.x-x)<240&&abs(p.y-y)<21))y-=22;pos.x=x;pos.y=y;used.push(pos);tag.hidden=false;tag.style.width=tag.style.height=tag.style.opacity='';tag.style.left=x+'px';tag.style.top=y+'px'}
 }
 function hud(sim,dt,q,stage,en){if(!heat)return;const h=heat,L=route.length,lap=min(sim.laps,1+floor(max(0,sim.z)/L)),t=sim.time,txt=(r,e)=>en?e:r;
 map.clearRect(0,0,350,310);map.drawImage(base,0,0);function dot(z,c,r){map.beginPath();map.arc(...proj(z),r,0,Math.PI*2);map.fillStyle=c;map.fill();map.lineWidth=4;map.strokeStyle='#091523';map.stroke()}
 for(let a of h.ai)dot(a.z,'#'+a.color.toString(16).padStart(6,'0'),9);dot(sim.z,'#fff',15);dot(sim.z,'#ff651d',8);
 let status=(h.race?`<span><strong>${stage.rank||h.position(sim.z)}</strong> / ${h.ai.length+1}</span><small>${txt('КРУГ','LAP')} ${lap}/${sim.laps}</small>`:`<small>${L} ${txt('М','M')}</small>`)+`<b>${clock(t)}</b>`;if(status!==old){if(!old||!$('rank').querySelector('b'))$('rank').innerHTML=status;else{const n=$('rank');n.querySelector('b').textContent=clock(t);if(h.race){n.querySelector('strong').textContent=stage.rank||h.position(sim.z);n.querySelector('small').textContent=txt('КРУГ','LAP')+' '+lap+'/'+sim.laps}}old=status}
 $('nbar').querySelector('i').style.width=(100*h.tank)+'%';const cbox=stage.chain;$('combo').textContent=cbox.x?txt('КОМБО','COMBO')+' ×'+cbox.x+(h.race?'  +'+floor(cbox.pot*stage.format.scale):''):h.combo?`DRIFT  +${floor(h.combo)}  ×${h.mult}`:h.score?`DRIFT  ${h.score}`:'';
 let light=$('treeLight');light.style.display=stage.count>0||h.race&&t<.72?'flex':'none';if(light.style.display==='flex'){let n=Math.ceil(stage.count);light.querySelector('b').textContent=n>3?'':n||txt('ПУСК','GO');light.querySelectorAll('i').forEach((l,i)=>l.className=!n?'go':i<4-n?'lit':'')}
 const msg=$('flagmsg');let notice=null;
 if(!stage.finish&&cbox.events.length&&(t>=(stage.toastAt||0)||cbox.events[0].k==='broken')){
 const {k,x}=notice=cbox.events.shift();stage.toastAt=t+.56;stage.toastEnd=t+.95;
 msg.dataset.kind=k;msg.classList.remove('trick');if(!document.body.classList.contains('compact'))void msg.offsetWidth;msg.classList.add('trick');
 msg.textContent=({pass:txt('ОБГОН!','OVERTAKE!'),near:txt('ВПРИТИРКУ!','CLOSE PASS!'),drift:txt('ДРИФТ!','DRIFT!'),draft:txt('СЛИПСТРИМ!','SLIPSTREAM!'),broken:txt('КОМБО СБИТО','COMBO LOST')})[k]+(x?'  ×'+x:'');
 }else if(stage.finish||!(stage.toastEnd>t)){msg.classList.remove('trick');msg.textContent=stage.finish?txt('ФИНИШ','FINISH'):t<until?call:''}
 ribbon.show(t,h,sim,notice,stage.finish,call,until,en,document.body.classList.contains('compact'));
 if(!debug&&projected.length)placeNames(projected,innerWidth,innerHeight,reserved());
 $('drivefx').classList.toggle('boosting',!!h.boost&&!stage.finish);
 
 $('drivefx').style.background=h.combo?'radial-gradient(ellipse, transparent 48%, #12051a69)':'';
 let c=overlay,W=innerWidth,H=innerHeight;
 const drops=t-(stage.dropsAt??-10);
 if(drops>=1.98&&!stage.finish){if(c.canvas.width>1)c.canvas.width=1;return}
 if(c.canvas.width!==W||c.canvas.height!==H){c.canvas.width=W;c.canvas.height=H}c.clearRect(0,0,W,H);
 if(drops>=0&&drops<1.98&&!stage.finish)wetLens(c,drops,stage.water,stage.splashSeed,q);
 if(stage.finish>0){let f=stage.finish;for(let i=0;i<(q?154:44);i++){let [x,y,z]=randoms[i];c.fillStyle=['#fc6032','#ffc738','#57fbef','#fff'][i%4];c.fillRect((x+.05*sin(f*4+i))*W,(y+f*(.37+z*.29))%1*H,4+z*6,3+4*cos(i+f*6))}
 if(route.id===2)for(let n=0;n<4;n++){let u=(f*.95+n*.35)%1;c.fillStyle=`rgba(255,${125+n*33},206,${1-u})`;for(let j=0;j<32;j++){let a=j*2*Math.PI/32;c.fillRect(W*(.15+n*.225)+cos(a)*u*120,H*.26+sin(a)*u*120+60*u*u,3,3)}}}
 }
 return {get views(){return cars},init,reset,hud,draw,notify,toggleDebug(){debug=!debug;$('drivers').classList.toggle('diagnostic',debug)}}
}

import * as T from 'three';
import {lit,mat,canvas,tex,add,TAU,random} from './kit.js';
// APEX RIDGE region map — a stylised 3D diorama for location select.
// Mountains (Sunset Pass), forest (Forest Rally) and the neon city (Neon
// City) sit on one plate with glowing roads; the camera glides to the picked
// region. Mouse drag/scroll and touch drag/pinch navigate.

const ZONES=[
 {key:'pass',  pos:new T.Vector3(-6.2,0,-3.4),cam:new T.Vector3(-4.6,7.4,.8),aim:new T.Vector3(-6.6,0,-4.4)},
 {key:'forest',pos:new T.Vector3(-8.8,0, 5.6),cam:new T.Vector3(-6.2,7.2, 9.2),aim:new T.Vector3(-8.8,0,5.6)},
 {key:'city',  pos:new T.Vector3( 8.6,0, 4.2),cam:new T.Vector3( 6.2,7.8, 8.6),aim:new T.Vector3( 8.6,0,4.2)},
];
const HOME={cam:new T.Vector3(0,17.5,15.5),aim:new T.Vector3(0,0,-.6)};

function plateTexture(){
 const c=canvas(2048,1448);
 const g=c.createLinearGradient(0,0,2048,1448);
 for(const [v,k] of [[0,'#18202e'],[.42,'#1c2431'],[.7,'#1a2028'],[1,'#151a22']])g.addColorStop(v,k);
 c.fillStyle=g;c.fillRect(0,0,2048,1448);
 const rnd=random(732);
 // Terrain masses: warm ridge north-west, forest west/south-west, city south-east.
 const sun=c.createRadialGradient(360,320,60,360,320,620);
 sun.addColorStop(0,'#5c4134');sun.addColorStop(.55,'#43342c');sun.addColorStop(1,'#43342c00');
 c.fillStyle=sun;c.fillRect(0,0,1100,900);
 for(let i=0;i<26;i++){ // ridge lines
  c.strokeStyle=`rgba(255,178,120,${.05+rnd()*.09})`;c.lineWidth=2+rnd()*3;
  c.beginPath();const y=140+i*26+rnd()*14;
  c.moveTo(40,y+80);
  for(let x=40;x<860;x+=60)c.lineTo(x,y+Math.sin(x*.012+i)*38+rnd()*22);
  c.stroke();
 }
 for(let i=0;i<2;i++){
  const f=c.createRadialGradient(420+i*180,1080,40,420+i*180,1080,560);
  f.addColorStop(0,'#20402c');f.addColorStop(1,'#20402c00');c.fillStyle=f;
  c.fillRect(0,700,1100,748);
 }
 for(let i=0;i<170;i++){ // forest speckle
  const x=rnd()*1020,y=760+rnd()*640;
  c.fillStyle=`rgba(${40+rnd()*40|0},${86+rnd()*52|0},${52+rnd()*30|0},.5)`;
  c.beginPath();c.arc(x,y,4+rnd()*10,0,TAU);c.fill();
 }
 const city=c.createRadialGradient(1600,1120,80,1600,1120,640);
 city.addColorStop(0,'#2c2745');city.addColorStop(1,'#2c274500');c.fillStyle=city;
 c.fillRect(1000,600,1048,848);
 c.strokeStyle='#7d6bd622';c.lineWidth=2;
 for(let i=0;i<14;i++){const x=1080+i*72;c.beginPath();c.moveTo(x,760);c.lineTo(x,1430);c.stroke()}
 for(let i=0;i<9;i++){const y=790+i*72;c.beginPath();c.moveTo(1060,y);c.lineTo(2030,y);c.stroke()}
 for(let i=0;i<80;i++){ // city lights
  c.fillStyle=['#ffd28a','#8ad7ff','#ff86b7','#b79bff'][(rnd()*4)|0]+'cc';
  c.fillRect(1080+rnd()*900,780+rnd()*620,4+rnd()*7,4+rnd()*7);
 }
 // River across the plate.
 c.strokeStyle='#2d4a66';c.lineWidth=42;c.lineCap='round';
 c.beginPath();c.moveTo(760,60);c.bezierCurveTo(860,420,640,700,900,980);c.bezierCurveTo(1080,1180,1320,1240,1420,1430);c.stroke();
 c.strokeStyle='#3d628429';c.lineWidth=10;
 c.beginPath();c.moveTo(760,60);c.bezierCurveTo(860,420,640,700,900,980);c.bezierCurveTo(1080,1180,1320,1240,1420,1430);c.stroke();
 // Glowing roads between the three hubs (map units -> canvas px).
 const road=(x1,y1,x2,y2)=>{
  c.strokeStyle='#ffb46a';c.lineWidth=13;c.shadowColor='#ff9a4e';c.shadowBlur=26;
  c.beginPath();c.moveTo(x1,y1);c.quadraticCurveTo((x1+x2)/2+90,(y1+y2)/2-120,x2,y2);c.stroke();
  c.shadowBlur=0;c.strokeStyle='#ffe2bc55';c.lineWidth=4;
  c.beginPath();c.moveTo(x1,y1);c.quadraticCurveTo((x1+x2)/2+90,(y1+y2)/2-120,x2,y2);c.stroke();
 };
 const hub=(x,y)=>{const r=c.createRadialGradient(x,y,6,x,y,90);r.addColorStop(0,'#ffd9a8');r.addColorStop(1,'#ffd9a800');c.fillStyle=r;c.fillRect(x-90,y-90,180,180)};
 hub(470,360);hub(370,1130);hub(1640,1100);
 road(470,360,370,1130);road(470,360,1640,1100);road(370,1130,1640,1100);
 // Contour grid + vignette for the stylised look.
 c.strokeStyle='#ffffff08';c.lineWidth=1;
 for(let x=0;x<2048;x+=128){c.beginPath();c.moveTo(x,0);c.lineTo(x,1448);c.stroke()}
 for(let y=0;y<1448;y+=128){c.beginPath();c.moveTo(0,y);c.lineTo(2048,y);c.stroke()}
 const vig=c.createRadialGradient(1024,724,430,1024,724,1240);
 vig.addColorStop(0,'#00000000');vig.addColorStop(1,'#00000088');c.fillStyle=vig;c.fillRect(0,0,2048,1448);
 return tex(c)
}

export function createRegionMap(canvasEl,onSelect){
 const renderer=new T.WebGLRenderer({canvas:canvasEl,antialias:true,alpha:false});
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
 const scene=new T.Scene();
 scene.background=new T.Color(0x0d1119);
 scene.fog=new T.Fog(0x0d1119,26,64);
 const camera=new T.PerspectiveCamera(46,1.6,.1,140);
 scene.add(new T.HemisphereLight(0x8fa8ff,0x2c2320,1.15));
 const sun=new T.DirectionalLight(0xffc79a,2.5);sun.position.set(-16,22,-12);scene.add(sun);
 const glowCity=new T.PointLight(0x7d6bd6,320,26,1.8);glowCity.position.set(8.6,3,4.2);scene.add(glowCity);
 const glowPass=new T.PointLight(0xff8a4a,220,22,1.8);glowPass.position.set(-8.2,3,-6.4);scene.add(glowPass);
 // Plate.
 const plate=new T.Mesh(new T.BoxGeometry(30,1.2,21.4),mat(0x232a35,.66,.1));
 plate.position.y=-.62;scene.add(plate);
 const top=new T.Mesh(new T.PlaneGeometry(29.6,21),new T.MeshStandardMaterial({map:plateTexture(),roughness:.82,metalness:.08}));
 top.rotation.x=-Math.PI/2;top.position.y=.001;scene.add(top);
 // North-west mountains.
 const rock=mat(0x4a423f,.92),snow=mat(0xd9d2c4,.86);
 for(const [x,z,h,r] of [[-9.6,-7.4,5.2,3.4],[-6.9,-8.2,3.9,2.7],[-11.2,-4.6,3.2,2.4],[-8.2,-5.2,2.6,2.0]]){
  const m=new T.Mesh(new T.ConeGeometry(r,h,7),rock);m.position.set(x,h/2-.02,z);m.rotation.y=x*z;scene.add(m);
  const cap=new T.Mesh(new T.ConeGeometry(r*.38,h*.3,7),snow);cap.position.set(x,h*.86-.02,z);cap.rotation.y=x*z;scene.add(cap);
 }
 // Forest belt: stylised conifers.
 const tree=mat(0x22402c,.9),trunk=mat(0x3c2c20,.9);
 const rnd=random(21);
 for(let i=0;i<90;i++){
  const x=-11.8+rnd()*6.6,z=1.4+rnd()*8.4;
  if(Math.hypot(x+8.8,z-5.6)<1.6)continue;
  const h=1+ rnd()*1.5;
  const t=new T.Mesh(new T.ConeGeometry(.32+rnd()*.3,h,6),tree);t.position.set(x,h/2,z);scene.add(t);
  const g=new T.Mesh(new T.CylinderGeometry(.05,.07,.4,5),trunk);g.position.set(x,.2,z);scene.add(g);
 }
 // City blocks with glowing tops.
 const rnd2=random(94);
 const concrete=mat(0x2c2a3c,.7,.25);
 for(let i=0;i<44;i++){
  const x=5.2+rnd2()*7,z=-.4+rnd2()*8.4,w=.5+rnd2()*.9,h=.6+rnd2()*3.1;
  const b=new T.Mesh(new T.BoxGeometry(w,h,w),concrete);b.position.set(x,h/2,z);scene.add(b);
  const glow=new T.Mesh(new T.BoxGeometry(w*.86,.06,w*.86),lit(['#ffd28a','#8ad7ff','#ff86b7'][(rnd2()*3)|0],1.1));
  glow.position.set(x,h+.02,z);scene.add(glow);
 }
 // Zone markers: ring pad + floating pin.
 const markers=ZONES.map((z)=>{
  const grp=new T.Group();grp.position.copy(z.pos);
  const pad=new T.Mesh(new T.CylinderGeometry(1.18,1.34,.16,36),mat(0x2b333d,.5,.35));pad.position.y=.09;grp.add(pad);
  const ringM=new T.Mesh(new T.RingGeometry(1.02,1.2,42),lit(0xff8a4a,1.35));ringM.rotation.x=-Math.PI/2;ringM.position.y=.19;grp.add(ringM);
  const beam=new T.Mesh(new T.CylinderGeometry(.06,.34,3.3,12,1,true),new T.MeshBasicMaterial({color:0xffa25e,transparent:true,opacity:.2,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide}));
  beam.position.y=1.85;grp.add(beam);
  const diamond=new T.Mesh(new T.OctahedronGeometry(.42),lit(0xffb268,1.2));diamond.position.y=3.2;grp.add(diamond);
  scene.add(grp);
  return {grp,ringM,beam,diamond,pad};
 });
 // Camera state + tweening.
 const camPos=HOME.cam.clone(),camAim=HOME.aim.clone();
 let tween=null,drag=false,lastX=0,lastY=0,pinch=0,az=0,zen=.96,dist=23,idle=0;
 function tweenTo(pos,aim,ms){tween={t0:performance.now(),ms,fromP:camPos.clone(),fromA:camAim.clone(),toP:pos.clone(),toA:aim.clone()}}
 function project(v){const p=v.clone().project(camera);return {x:(p.x*.5+.5),y:(-p.y*.5+.5)}}
 function placePins(){
  for(const [i,z] of ZONES.entries()){
   const s=project(new T.Vector3(z.pos.x,2.5,z.pos.z));
   const el=canvasEl.parentElement.querySelector(`.map-pin[data-zone="${i}"]`);
   if(!el)continue;
   el.style.left=`${s.x*100}%`;el.style.top=`${s.y*100}%`;
   el.style.opacity=s.y>1||s.y<0?.2:1;
  }
 }
 function frame(){
  if(tween){
   const k=Math.min(1,(performance.now()-tween.t0)/tween.ms),e=k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;
   camPos.lerpVectors(tween.fromP,tween.toP,e);camAim.lerpVectors(tween.fromA,tween.toA,e);
   if(k>=1)tween=null;
  }else if(!drag){
   idle+=.0032;
   const h=Math.hypot(HOME.cam.x,HOME.cam.z),a0=Math.atan2(HOME.cam.x,HOME.cam.z)+Math.sin(idle)*.13;
   camPos.x=Math.sin(a0)*h;camPos.z=Math.cos(a0)*h;camPos.y=HOME.cam.y+Math.sin(idle*.8)*.7;
  }
  camera.position.copy(camPos);camera.lookAt(camAim);
  const t=performance.now()*.001;
  for(const [i,m] of markers.entries()){
   m.diamond.rotation.y=t*1.2+i;m.diamond.position.y=3.2+Math.sin(t*1.7+i*2)*.16;
   m.ringM.rotation.z=t*.42*(i%2?1:-1);
   const sel=canvasEl.dataset.zone==String(i);
   const k=sel?1+.18*Math.sin(t*3.2):1;
   m.grp.scale.setScalar(sel?k:1);
   m.beam.material.opacity=sel?.34:.16;
  }
  renderer.render(scene,camera);
  placePins();
 }
 let raf=0;const loop=()=>{raf=requestAnimationFrame(loop);if(!canvasEl.hidden)frame()};
 // Pointer navigation: drag to orbit the plate, wheel to zoom.
 canvasEl.addEventListener('pointerdown',e=>{drag=true;lastX=e.clientX;lastY=e.clientY;canvasEl.setPointerCapture(e.pointerId)});
 canvasEl.addEventListener('pointermove',e=>{
  if(!drag)return;
  const dx=e.clientX-lastX,dy=e.clientY-lastY;lastX=e.clientX;lastY=e.clientY;
  az-=dx*.0052;zen=Math.max(.36,Math.min(1.28,zen+dy*.0042));
  const d=camPos.distanceTo(camAim);
  camPos.set(camAim.x+Math.sin(az)*Math.cos(zen)*d,camAim.y+Math.sin(zen)*d,camAim.z+Math.cos(az)*Math.cos(zen)*d);
  tween=null;
 });
 const end=()=>{drag=false};
 canvasEl.addEventListener('pointerup',end);canvasEl.addEventListener('pointercancel',end);
 canvasEl.addEventListener('wheel',e=>{
  e.preventDefault();
  const d=Math.max(7.5,Math.min(34,camPos.distanceTo(camAim)*(1+Math.sign(e.deltaY)*.09)));
  camPos.sub(camAim).setLength(d).add(camAim);tween=null;
 },{passive:false});
 canvasEl.addEventListener('touchstart',e=>{if(e.touches.length===2)pinch=Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY)},{passive:true});
 canvasEl.addEventListener('touchmove',e=>{
  if(e.touches.length===2&&pinch){
   const d2=Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY);
   const d=Math.max(7.5,Math.min(34,camPos.distanceTo(camAim)*(pinch/d2)));
   camPos.sub(camAim).setLength(d).add(camAim);pinch=d2;tween=null;
  }
 },{passive:true});
 function resize(){
  const r=canvasEl.getBoundingClientRect();
  if(r.width<2||r.height<2)return;
  renderer.setPixelRatio(Math.min(1.6,devicePixelRatio||1));
  renderer.setSize(r.width,r.height,false);
  camera.aspect=r.width/r.height;camera.updateProjectionMatrix();
 }
 new ResizeObserver(resize).observe(canvasEl);
 canvasEl.hidden=false;resize();loop();
 return {
  home(){tweenTo(HOME.cam,HOME.aim,900);canvasEl.dataset.zone='';},
  select(i,announce=true){
   const z=ZONES[i];if(!z)return;
   canvasEl.dataset.zone=String(i);
   tweenTo(z.cam,z.aim,1050);
   if(announce)onSelect?.(i);
  },
  dispose(){cancelAnimationFrame(raf);renderer.dispose()},
 };
}

import * as T from 'three';
import {Reflector} from 'three/addons/objects/Reflector.js';
import {lit,mat,bevel,ring,TAU,canvas,tex,add} from './kit.js';
// APEX RIDGE showroom v2 — a premium gallery hall inspired by the reference
// board: warm wood-slat wall, city window, recessed ceiling light lines, one
// hero podium with a polished-stone reflection (alpha-blended, never a cheap
// full mirror) and quality key/rim lighting that flatters the paint.
const W=15.2,D=11.2,C=8.2; // half-width, half-depth, ceiling height

function studioEnv(){
 const c=canvas(1024,512);
 const g=c.createLinearGradient(0,0,0,512);
 for(const [v,k] of [[0,'#12161c'],[.22,'#1b2028'],[.42,'#33291d'],[.52,'#463320'],[.62,'#2c3138'],[1,'#141619']])g.addColorStop(v,k);
 c.fillStyle=g;c.fillRect(0,0,1024,512);
 // Ceiling light lines and the hero softbox overhead.
 for(let i=0;i<5;i++){
  const x=96+i*208,l=c.createLinearGradient(0,20,0,120);
  l.addColorStop(0,'#ffe2ba');l.addColorStop(1,'#ffe2ba00');c.fillStyle=l;
  c.fillRect(x,20,26,100);
 }
 const soft=c.createRadialGradient(512,86,30,512,86,330);
 soft.addColorStop(0,'#ffe8cc');soft.addColorStop(1,'#ffe8cc00');c.fillStyle=soft;c.fillRect(180,0,664,190);
 // Warm window sector with a faint skyline, and the brand glow opposite.
 const win=c.createLinearGradient(0,150,0,330);
 win.addColorStop(0,'#1d2b45');win.addColorStop(.55,'#7c4c2c');win.addColorStop(1,'#b57a4c');
 c.fillStyle=win;c.fillRect(150,150,190,180);
 c.fillStyle='#131a26';
 for(let i=0;i<9;i++)c.fillRect(162+i*20,232-(i%3)*22,15,90);
 const glow=c.createRadialGradient(245,300,20,245,300,220);
 glow.addColorStop(0,'#d9945e');glow.addColorStop(1,'#d9945e00');c.fillStyle=glow;c.fillRect(20,120,450,300);
 const brand=c.createRadialGradient(742,220,10,742,220,170);
 brand.addColorStop(0,'#c65f26');brand.addColorStop(1,'#c65f2600');c.fillStyle=brand;c.fillRect(560,120,370,220);
 // Neutral cool wall sectors keep paint reflections balanced.
 const coolW=c.createLinearGradient(520,140,520,330);
 coolW.addColorStop(0,'#232b38');coolW.addColorStop(1,'#171c24');c.fillStyle=coolW;c.fillRect(470,140,120,190);
 // Floor sheen streaks below the light lines.
 const floor=c.createLinearGradient(0,330,0,512);
 floor.addColorStop(0,'#2c3138');floor.addColorStop(1,'#14171b');c.fillStyle=floor;c.fillRect(0,330,1024,182);
 for(let i=0;i<5;i++){
  const x=96+i*208,s=c.createLinearGradient(0,330,0,500);
  s.addColorStop(0,'#ffffff14');s.addColorStop(1,'#ffffff00');c.fillStyle=s;c.fillRect(x,330,30,170);
 }
 const env=tex(c);env.mapping=T.EquirectangularReflectionMapping;return env
}

function floorTexture(){
 const c=canvas(512,512);
 const g=c.createLinearGradient(0,0,512,512);
 g.addColorStop(0,'#2e333a');g.addColorStop(.5,'#292e35');g.addColorStop(1,'#22262c');
 c.fillStyle=g;c.fillRect(0,0,512,512);
 c.globalAlpha=.16;
 for(let i=0;i<900;i++){
  const v=Math.random()*36+18|0;c.fillStyle=`rgb(${v},${v+3},${v+7})`;
  c.fillRect(Math.random()*512,Math.random()*512,Math.random()*26+6,Math.random()*2+1);
 }
 c.globalAlpha=1;c.strokeStyle='#ffffff0d';c.lineWidth=2;
 for(let i=0;i<=512;i+=128){c.beginPath();c.moveTo(i,0);c.lineTo(i,512);c.moveTo(0,i);c.lineTo(512,i);c.stroke()}
 return tex(c,true)
}

function woodTexture(){
 const c=canvas(256,128);
 const g=c.createLinearGradient(0,0,0,128);
 g.addColorStop(0,'#7c5836');g.addColorStop(.45,'#68482c');g.addColorStop(1,'#593d26');
 c.fillStyle=g;c.fillRect(0,0,256,128);
 for(let i=0;i<26;i++){
  c.strokeStyle=i%3?'#00000022':'#ffffff14';c.lineWidth=Math.random()*2+.6;
  const y=Math.random()*128;c.beginPath();c.moveTo(0,y);
  c.bezierCurveTo(70,y+Math.random()*7-3,170,y+Math.random()*7-3,256,y);c.stroke();
 }
 return tex(c,true)
}

function windowTexture(){
 const c=canvas(1024,384);
 const g=c.createLinearGradient(0,0,0,384);
 for(const [v,k] of [[0,'#1b2c4e'],[.42,'#4d5d8e'],[.62,'#c97f4d'],[.78,'#e8a76c'],[1,'#f2c288']])g.addColorStop(v,k);
 c.fillStyle=g;c.fillRect(0,0,1024,384);
 const sun=c.createRadialGradient(770,268,8,770,268,180);
 sun.addColorStop(0,'#ffe7bb');sun.addColorStop(1,'#ffe7bb00');c.fillStyle=sun;c.fillRect(540,120,460,264);
 // Distant skyline silhouettes with warm windows.
 for(const [x,w,h] of [[40,90,150],[150,64,210],[230,110,120],[360,74,180],[455,96,140],[580,60,220],[660,120,110],[800,84,170],[910,104,130]]){
  c.fillStyle='#202942';c.fillRect(x,384-h,w,h);
  c.fillStyle='#ffca8a';
  for(let wy=384-h+12;wy<372;wy+=17)for(let wx=x+8;wx<x+w-9;wx+=15)if(((wx*wy)|0)%4)c.fillRect(wx,wy,6,8);
 }
 const haze=c.createLinearGradient(0,214,0,384);
 haze.addColorStop(0,'#e8a76c00');haze.addColorStop(1,'#e8a76c55');c.fillStyle=haze;c.fillRect(0,214,1024,170);
 return tex(c)
}

function brandTexture(){
 const c=canvas(1024,96);
 const g=c.createLinearGradient(0,0,0,96);g.addColorStop(0,'#161c26');g.addColorStop(1,'#0d1219');
 c.fillStyle=g;c.fillRect(0,0,1024,96);
 c.font='900 italic 54px Arial';c.textBaseline='middle';
 c.fillStyle='#ff5e1f';c.fillRect(36,22,14,52);c.fillRect(58,22,8,52);
 c.fillStyle='#e8d9c4';c.fillText('APEX',88,40);
 c.fillStyle='#d9622c';c.fillText('RIDGE',232,40);
 c.fillStyle='#2b3442';for(let k=0;k<7;k++)c.fillRect(380+k*22,26,12,44);
 c.fillStyle='#8a97a6';c.font='600 20px Arial';c.fillText('DRIVE · COLLECT · RETURN',560,44);
 return tex(c)
}

export function hangar(root, quality=2){
 const wall=mat(0x1a2027,.72,.12),ceil=mat(0x151a21,.8,.08),trim=mat(0x2b323c,.32,.78),
  floorM=mat(0x2e333a,.3,.3,{map:floorTexture()}),
  wood=[mat(0x6d4c2e,.62,.06,{map:woodTexture()}),mat(0x7c5836,.6,.06,{map:woodTexture()}),mat(0x5d3f26,.66,.05,{map:woodTexture()})],
  dark=mat(0x10151b,.86,.06),stone=mat(0x39414a,.42,.24),
  warm=lit(0xffb268,1.35),warmBright=lit(0xffd9a8,2),cool=lit(0xbfe2ff,1.5),brand=lit(0xff7a2e,1.25);
 // Floor slab with seam texture.
 add(root,new T.BoxGeometry(W*2+2,.2,D*2+2),floorM,0,-.1,0);
 // Hero podium: stone disc, warm rim light, polished reflection patch.
 ring(root,[[3.98,0],[3.98,.148],[3.8,.162],[0,.162]],stone,0,0,0,'y',96);
 ring(root,[[3.98,.028],[4.04,.05],[4.04,.012]],trim,0,0,0,'y',96);
 ring(root,[[3.99,.072],[4.03,.072]],warm,0,0,0,'y',96);
 if(quality>0){
  const refl=new Reflector(new T.CircleGeometry(3.62,72),{
   clipBias:.003,textureWidth:quality>1?1024:512,textureHeight:quality>1?1024:512,color:0x4d555f,
  });
  refl.rotation.x=-Math.PI/2;refl.position.y=.1645;
  // Polished stone, not a mirror: alpha-blend the planar reflection.
  const frag=refl.material.fragmentShader;
  if(frag.includes('1.0 );'))refl.material.fragmentShader=frag.replace('1.0 );','0.32 );');
  refl.material.transparent=true;refl.material.depthWrite=false;
  root.add(refl);
  root.userData.clean=()=>{refl.dispose?.();};
 }
 // Back wall: dark panel + horizontal wood slats + light niches + brand band.
 bevel(root,0,C*.52,-D-.35,W*2+2,C+1,.7,wall);
 for(let i=0;i<13;i++){
  const y=.62+i*.485;
  bevel(root,0,y,-D-.02,26.6,.375,.17,wood[i%3]);
  bevel(root,0,y+.222,-D+.02,26.6,.045,.09,dark);
 }
 for(const x of [-8.8,0,8.8]){
  bevel(root,x,3.42,-D+.16,.44,5.7,.14,dark);
  bevel(root,x,3.42,-D+.26,.17,5.25,.05,warmBright);
 }
 bevel(root,0,C-1.05,-D-.05,W*2+2,1.35,.35,dark);
 const brandPlane=add(root,new T.PlaneGeometry(13.4,1.26),new T.MeshBasicMaterial({map:brandTexture()}),0,C-1.03,-D+.22);
 brandPlane.castShadow=false;
 // Left wall: big dusk window with skyline, deep frame + mullions.
 bevel(root,-W-.35,C*.47,0,.7,C+.1,D*2+2,wall);
 const glass=add(root,new T.PlaneGeometry(11.4,4.25),new T.MeshBasicMaterial({map:windowTexture()}),-W+.04,3.55,-1.4);
 glass.rotation.y=Math.PI/2;glass.castShadow=false;
 for(const [z,h] of [[-7.1,.42],[4.3,.42]])bevel(root,-W+.16,3.55,z,.42,4.7,h+3.4,dark);
 for(const y of [1.28,5.82])bevel(root,-W+.16,y,-1.4,.42,.4,12.3,dark);
 bevel(root,-W+.16,3.55,-1.4,.42,4.7,.26,dark);
 bevel(root,-W+.24,3.55,-1.4,.16,4.32,11.5,mat(0x243040,.12,.4)); // inner glass sheen
 // Right wall: dark panels, cool accents, chevron brand mark.
 bevel(root,W+.35,C*.47,0,.7,C+.1,D*2+2,wall);
 for(let i=0;i<6;i++)bevel(root,W-.18,C*.47,-D+1.2+i*4.15,.3,C-.4,.16,trim);
 for(const z of [-5.2,3.1])bevel(root,W-.26,3.3,z,.12,6.1,.22,cool);
 for(let k=0;k<3;k++){
  const bar=bevel(root,W-.3,4.1-k*1.15,-.2,.14,.42,3.4-k*.85,brand);
  bar.rotation.x=.46;
 }
 // Hero brand wall behind the default camera: dark panel, chevrons, wall wash.
 bevel(root,0,C*.52,D+.35,W*2+2,C+1,.7,wall);
 bevel(root,0,C-1.05,D+.05,W*2+2,1.35,.35,dark);
 const brandPlane2=add(root,new T.PlaneGeometry(13.4,1.26),new T.MeshBasicMaterial({map:brandTexture()}),0,C-1.03,D-.22);
 brandPlane2.rotation.y=Math.PI;brandPlane2.castShadow=false;
 for(let k=0;k<3;k++){
  const bar=bevel(root,-3.2+k*1.5,3.9,D-.28,.5,3.6-k*.7,.18,brand);
  bar.rotation.z=.42;
 }
 for(const x of [-9.2,9.2]){
  bevel(root,x,3.42,D-.2,.44,5.7,.14,dark);
  bevel(root,x,3.42,D-.3,.17,5.25,.05,warmBright);
 }
 bevel(root,0,.62,D-.02,26.6,.375,.17,wood[1]);
 bevel(root,0,1.2,D-.02,26.6,.375,.17,wood[0]);
 bevel(root,0,1.78,D-.02,26.6,.375,.17,wood[2]);
 // Ceiling slab + recessed warm light lines + hero softbox.
 add(root,new T.BoxGeometry(W*2+2,.5,D*2+2),ceil,0,C+.25,0);
 for(const x of [-11.6,-5.8,0,5.8,11.6]){
  bevel(root,x,C-.13,-1.2,.62,.07,15.6,dark);
  bevel(root,x,C-.19,-1.2,.34,.05,15.2,warm);
 }
 bevel(root,0,C-.12,0,6.6,.09,4.6,dark);
 bevel(root,0,C-.19,0,6.05,.05,4.1,lit(0xfff2e0,1.3));
 for(const [x,z,w,d] of [[0,-2.5,7.2,.14],[0,2.5,7.2,.14],[-3.55,0,.14,5.1],[3.55,0,.14,5.1]])bevel(root,x,C-.24,z,w,.1,d,trim);
 // Baseboard glow lines tie the room together.
 for(const [x,z,w,d] of [[0,-D+.02,25,.08],[0,D+.28,W*2,.08],[-W+.28,0,.08,D*2],[W-.28,0,.08,D*2]])
  bevel(root,x,.085,z,w,.05,d,warm);
 // Vehicle bays: floor glow patches + slim overhead bars (parked fleet rows).
 for(const sx of [-1,1])for(const z of [-5.6,-.6,4.4]){
  const patch=add(root,new T.PlaneGeometry(3.5,6.2),new T.MeshBasicMaterial({
   color:0x2c333c,transparent:true,opacity:.55,
  }),sx*7.9,.012,z);
  patch.rotation.x=-Math.PI/2;patch.castShadow=false;
  bevel(root,sx*7.9,C-.22,z,1.7,.06,4.6,dark);
  bevel(root,sx*7.9,C-.28,z,1.35,.04,4.2,sx<0?warm:cool);
 }
 // Slim planters by the window keep the hall from feeling synthetic.
 const leaf=mat(0x2c4a34,.85),pot=mat(0x1c222a,.55,.24);
 for(const z of [-8.1,5.9]){
  add(root,new T.CylinderGeometry(.5,.4,.74,12),pot,-W+1.15,.37,z);
  for(let k=0;k<5;k++){
   const b=new T.Mesh(new T.ConeGeometry(.17,1.02,5),leaf);
   b.position.set(-W+1.15+Math.sin(k*2.1)*.27,1.2+k*.14,z+Math.cos(k*2.3)*.27);
   b.rotation.set(Math.sin(k*1.7)*.5,k*1.3,Math.cos(k*2.1)*.5);root.add(b);
  }
 }
 // Key, rims and practical fills. Shadows stay with the sun (cheap + soft).
 const key=new T.SpotLight(0xffe4cc,300,32,.66,.86,1.65);
 key.position.set(0,10.2,5.1);key.target.position.set(0,.55,0);root.add(key,key.target);
 const rimA=new T.SpotLight(0xff8a4a,190,26,.72,.88,1.75);
 rimA.position.set(-9.6,5.9,-7.8);rimA.target.position.set(0,.8,-.4);root.add(rimA,rimA.target);
 const rimB=new T.SpotLight(0x74b6ff,175,26,.72,.88,1.75);
 rimB.position.set(9.4,5.5,-7.4);rimB.target.position.set(0,.8,-.2);root.add(rimB,rimB.target);
 const winGlow=new T.PointLight(0xffb37a,58,24,1.8);winGlow.position.set(-W+2.6,3.4,-1.4);root.add(winGlow);
 const coolFill=new T.PointLight(0x6fa8ff,32,21,1.9);coolFill.position.set(W-2.8,3,1.8);root.add(coolFill);
 return studioEnv()
}

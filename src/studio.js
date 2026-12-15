import * as T from 'three';
import {Reflector} from 'three/addons/objects/Reflector.js';
import {lit,mat,bevel,batch,ring,canvas,tex} from './kit.js';

// Architectural Alpine-Pavilion 7-Car Showroom.
// All meshes, textures, lights, and Reflector belong to `root` and are disposed on exit.
function concreteFloorTexture(){
 const c=canvas(1024,1024);
 c.fillStyle='#2b2f36';
 c.fillRect(0,0,1024,1024);
 // Subtle honed concrete mottling
 for(let i=0;i<2200;i++){
  const x=Math.random()*1024,y=Math.random()*1024,r=6+Math.random()*38;
  c.fillStyle=Math.random()>.5?'rgba(255,255,255,0.018)':'rgba(0,0,0,0.028)';
  c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
 }
 // Architectural slab expansion joints
 c.strokeStyle='rgba(10,12,16,0.52)';
 c.lineWidth=3;
 for(let k=0;k<=1024;k+=256){
  c.beginPath();c.moveTo(k,0);c.lineTo(k,1024);c.stroke();
  c.beginPath();c.moveTo(0,k);c.lineTo(1024,k);c.stroke();
 }
 c.strokeStyle='rgba(255,255,255,0.035)';
 c.lineWidth=1;
 for(let k=2;k<=1024;k+=256){
  c.beginPath();c.moveTo(k,0);c.lineTo(k,1024);c.stroke();
  c.beginPath();c.moveTo(0,k);c.lineTo(1024,k);c.stroke();
 }
 const t=tex(c,true);
 t.repeat.set(5,5);
 t.anisotropy=4;
 return t;
}

function oakWallTexture(){
 const c=canvas(512,512);
 c.fillStyle='#1f1916';
 c.fillRect(0,0,512,512);
 for(let x=0;x<512;x+=16){
  const tone=42+Math.floor(Math.random()*18);
  c.fillStyle=`rgb(${tone+26},${tone+4},${tone-14})`;
  c.fillRect(x+2,0,10,512);
  c.fillStyle='rgba(0,0,0,0.22)';
  c.fillRect(x+12,0,2,512);
  // Subtle wood grain
  c.fillStyle='rgba(255,230,190,0.04)';
  for(let j=0;j<8;j++)c.fillRect(x+3+Math.random()*7,Math.random()*512,1,40+Math.random()*100);
 }
 const t=tex(c,true);
 t.repeat.set(4,1);
 return t;
}

function brandSignTexture(){
 const c=canvas(1024,192);
 c.fillStyle='#12161d';
 c.fillRect(0,0,1024,192);
 // Thin amber top/bottom pinstripes
 c.fillStyle='#ff6a29';
 c.fillRect(48,22,928,4);
 c.fillRect(48,166,928,3);
 // Clean geometric emblem + lettering
 c.fillStyle='#ff6a29';
 c.beginPath();c.moveTo(102,130);c.lineTo(146,62);c.lineTo(174,62);c.lineTo(130,130);c.closePath();c.fill();
 c.beginPath();c.moveTo(154,130);c.lineTo(198,62);c.lineTo(226,62);c.lineTo(204,96);c.lineTo(232,130);c.lineTo(199,130);c.lineTo(182,107);c.lineTo(167,130);c.closePath();c.fill();
 c.fillStyle='#f4f6fa';
 c.font='italic 900 72px Arial,sans-serif';
 c.textBaseline='middle';
 c.fillText('APEX RIDGE',268,96);
 c.fillStyle='#ff9f66';
 c.font='700 22px Arial,sans-serif';
 c.fillText('SHOWROOM  ·  ALPINE PAVILION',698,136);
 return tex(c);
}

function vistaTexture(){
 const c=canvas(2048,768);
 // Twilight alpine sky
 const sky=c.createLinearGradient(0,0,0,768);
 sky.addColorStop(0,'#111c2d');
 sky.addColorStop(0.28,'#253c59');
 sky.addColorStop(0.56,'#676b86');
 sky.addColorStop(0.76,'#d98d68');
 sky.addColorStop(0.88,'#f7b87d');
 sky.addColorStop(1,'#3a3a4a');
 c.fillStyle=sky;
 c.fillRect(0,0,2048,768);

 // Soft solar horizon bloom centered right behind the panoramic window (x=1024)
 const sun=c.createRadialGradient(1024,470,18,1024,470,460);
 sun.addColorStop(0,'rgba(255,246,214,0.96)');
 sun.addColorStop(0.22,'rgba(255,192,124,0.68)');
 sun.addColorStop(0.55,'rgba(255,124,74,0.28)');
 sun.addColorStop(1,'rgba(255,120,70,0)');
 c.fillStyle=sun;
 c.fillRect(520,10,1008,750);

 // Soft glowing sunset clouds
 for(let i=0;i<28;i++){
  const x=Math.random()*2048,y=140+Math.random()*260,w=140+Math.random()*360,h=10+Math.random()*24;
  const g=c.createLinearGradient(x,y,x,y+h);
  g.addColorStop(0,'rgba(255,228,195,0.28)');
  g.addColorStop(1,'rgba(120,100,130,0)');
  c.fillStyle=g;
  c.beginPath();c.ellipse(x,y,w*0.5,h,0,0,Math.PI*2);c.fill();
 }

 // Layered jagged alpine ranges placed high enough to fill the panoramic glass wall cleanly
 const layers=[
  {base:470,amp:155,col:'#5c6684',rim:'#ffd0a6',seed:1.1},
  {base:530,amp:135,col:'#3d4862',rim:'#de9c7e',seed:2.7},
  {base:595,amp:110,col:'#273146',rim:'#967980',seed:4.3},
  {base:660,amp:70,col:'#151c29',rim:'#4b5868',seed:6.8},
 ];
 layers.forEach((L)=>{
  c.beginPath();c.moveTo(0,768);
  const pts=[];
  for(let x=0;x<=2048;x+=24){
   const n=Math.sin(x*0.0042+L.seed)*0.55+Math.sin(x*0.0115+L.seed*1.8)*0.32+Math.cos(x*0.023+L.seed)*0.18;
   const y=L.base-Math.abs(n)*L.amp;
   pts.push([x,y]);c.lineTo(x,y);
  }
  c.lineTo(2048,768);c.closePath();c.fillStyle=L.col;c.fill();
  c.strokeStyle=L.rim;c.lineWidth=2.5;c.globalAlpha=0.35;
  c.beginPath();pts.forEach(([x,y],idx)=>idx?c.lineTo(x,y):c.moveTo(x,y));c.stroke();
  c.globalAlpha=1;
  // Subtle misty valley band between ranges
  const mist=c.createLinearGradient(0,L.base-25,0,768);
  mist.addColorStop(0,'rgba(240,175,135,0)');
  mist.addColorStop(0.55,'rgba(170,145,155,0.14)');
  mist.addColorStop(1,'rgba(30,36,48,0.22)');
  c.fillStyle=mist;c.fillRect(0,L.base-25,2048,768-(L.base-25));
 });
 // Sparse dark alpine pine silhouette strip right outside the terrace
 c.fillStyle='#0e141c';
 for(let x=0;x<2048;x+=18){
  const h=18+Math.random()*58,w=7+Math.random()*11,y=748;
  c.beginPath();c.moveTo(x-w,y);c.lineTo(x,y-h);c.lineTo(x+w,y);c.closePath();c.fill();
 }
 return tex(c);
}

// 6 horseshoe flanking bays around the central turntable
export const GARAGE_SLOTS = [
 [-8.8, -1.7, 0.56],
 [-9.2, 3.2, 0.36],
 [-7.2, 8.0, 0.16],
 [8.8, -1.7, -0.56],
 [9.2, 3.2, -0.36],
 [7.2, 8.0, -0.16],
];

export function hangar(root){
 const floorMap=concreteFloorTexture();
 const oakMap=oakWallTexture();
 const floor=new T.MeshStandardMaterial({map:floorMap,color:0xadb4be,roughness:.30,metalness:.26});
 const platform=new T.MeshStandardMaterial({color:0x1b1f26,roughness:.19,metalness:.78});
 const steel=mat(0x161a21,.34,.74);
 const brushed=mat(0x4c535e,.26,.85);
 const wall=mat(0x1f2329,.84,.08);
 const oak=new T.MeshStandardMaterial({map:oakMap,color:0xc9a07b,roughness:.68,metalness:.06});
 const bayPad=mat(0x1b1f26,.42,.38);
 const stripWarm=lit(0xffdfb4,2.2);
 const stripCool=lit(0xa8dbff,1.6);
 const accent=lit(0xff6b2b,2.1);

 // Continuous architectural slab floor & subtle recessed perimeter channel
 const slab=new T.Mesh(new T.CircleGeometry(24,72),floor);
 slab.rotation.x=-Math.PI/2;slab.position.y=-.08;slab.receiveShadow=true;root.add(slab);
 ring(root,[[0,-.075],[4.15,-.075],[4.32,-.005],[4.0,-.005],[3.95,-.006]],steel,0,0,0,'y',96);
 ring(root,[[0,-.005],[3.90,-.005]],platform,0,0,0,'y',96);
 // Dual luminous turntable rings: warm amber inner pulse + brushed steel lip + crisp cool outer ring
 ring(root,[[3.90,.004],[3.96,.004]],accent,0,0,0,'y',96);
 ring(root,[[4.04,.003],[4.10,.003]],brushed,0,0,0,'y',96);
 ring(root,[[4.28,.002],[4.32,.002]],stripCool,0,0,0,'y',96);

 // Flank showroom bay pads with corner orange LED accents
 for(const [bx,bz,byaw] of GARAGE_SLOTS){
  const padGroup=new T.Group();padGroup.position.set(bx,-.068,bz);padGroup.rotation.y=byaw;
  bevel(padGroup,0,0,0,2.75,.04,5.4,bayPad,.02);
  for(const sx of [-1.32,1.32]){
   bevel(padGroup,sx,.025,0,.045,.018,4.9,steel,.005);
   bevel(padGroup,sx,.027,2.25,.05,.02,.45,accent,.004);
   bevel(padGroup,sx,.027,-2.25,.05,.02,.45,stripWarm,.004);
  }
  root.add(padGroup);
 }

 // Open-span pavilion roof & architectural steel ribs
 bevel(root,0,6.6,0,30,.28,28,wall);
 for(let z=-11;z<=11;z+=5.5){
  bevel(root,0,6.32,z,29.5,.28,.24,steel,.02);
 }
 for(let x=-11;x<=11;x+=5.5){
  bevel(root,x,6.35,0,.22,.22,27,steel,.02);
 }
 // Exterior dusk sky / alpine vista panorama — aligned so the glowing sun & peaks fill the entire glass facade (+Z)
 const vistaTex=vistaTexture();
 vistaTex.colorSpace=T.SRGBColorSpace;
 const vistaMat=new T.MeshBasicMaterial({map:vistaTex,side:T.DoubleSide,fog:false,toneMapped:false});
 const vista=new T.Mesh(new T.CylinderGeometry(20.5,20.5,9.4,64,1,true),vistaMat);
 vista.position.set(0,3.85,0);
 vista.rotation.y=Math.PI;
 root.add(vista);

 // Side walls with acoustic oak timber slats & recessed vertical LED wall washers
 for(const side of [-1,1]){
  bevel(root,side*14.1,3.2,0,.38,6.6,27,wall);
  bevel(root,side*13.84,3.2,0,.12,5.9,22,oak);
  for(let z=-10;z<=10;z+=2.0){
   bevel(root,side*13.70,3.2,z,.09,5.8,.08,steel,.01);
  }
  for(const z of [-7.5,-2.5,2.5,7.5]){
   bevel(root,side*13.66,3.2,z,.05,5.5,.065,stripWarm,.01);
  }
  // Low sleek architectural showroom credenzas / display plinths
  bevel(root,side*12.75,.52,2.2,1.35,1.0,10.5,steel,.03);
  bevel(root,side*12.70,1.06,2.2,1.55,.08,10.8,oak,.02);
  // Subtle wheel display / rim trophy silhouettes on wall pedestals
  for(const z of [-1.2,2.2,5.6]){
   bevel(root,side*12.6,1.18,z,.7,.04,1.1,brushed,.01);
   bevel(root,side*12.02,.18,z,.04,.04,1.4,accent,.005);
  }
 }

 // Rear panoramic glass facade with slender matte-black steel mullions (low parapet + full height glass)
 bevel(root,0,.42,12.6,28.4,.85,.38,wall,.02);
 bevel(root,0,6.28,12.6,28.4,.42,.38,steel,.02);
 for(let x=-12.6;x<=12.6;x+=4.2){
  bevel(root,x,3.35,12.55,.16,5.8,.22,steel,.01);
 }
 bevel(root,0,3.55,12.55,25.2,.10,.16,steel,.01);
 // Subtle tinted glass glazing layer
 const glass=new T.Mesh(
  new T.PlaneGeometry(25.2,5.4),
  new T.MeshPhysicalMaterial({color:0x8fb5d6,transparent:true,opacity:.045,roughness:.06,metalness:.15,reflectivity:.85,depthWrite:false})
 );
 glass.position.set(0,3.5,12.48);glass.rotation.y=Math.PI;root.add(glass);

 // Subtle front backdrop wall (behind camera when viewing 3/4) so reflections & 360 orbit never show void
 bevel(root,0,3.2,-12.6,28.4,6.6,.38,wall);
 bevel(root,0,3.1,-12.34,12.2,5.2,.14,oak);
 for(const x of [-6.4,6.4])bevel(root,x,3.1,-12.24,.08,5.1,.08,stripCool,.01);
 const signMat=new T.MeshBasicMaterial({map:brandSignTexture()});
 const sign=new T.Mesh(new T.PlaneGeometry(8.6,1.62),signMat);
 sign.position.set(0,4.0,-12.20);
 root.add(sign);

 // Suspended architectural halo rings & 6 rectangular softbox studio canopies for rich paint reflections
 for(const [r,m] of [[3.0,stripWarm],[3.85,stripCool],[4.75,brushed]]){
  ring(root,[[r,5.38],[r+.065,5.38]],m,0,0,0,'y',96);
 }
 const softboxMat=lit(0xfff5e6,2.15);
 const softboxCool=lit(0xcfe8ff,1.95);
 for(const sx of [-5.8,0,5.8]){
  for(const sz of [-4.2,4.2]){
   bevel(root,sx,5.88,sz,3.6,.09,1.25,steel,.02);
   bevel(root,sx,5.81,sz,3.35,.04,1.02,sz>0?softboxCool:softboxMat,.01);
   bevel(root,sx-1.5,6.18,sz,.06,.55,.06,steel);
   bevel(root,sx+1.5,6.18,sz,.06,.55,.06,steel);
  }
 }
 // Subtle corner uplight pillars framing the vista
 for(const sx of [-10.8,10.8]){
  bevel(root,sx,3.2,11.6,.42,6.4,.42,steel,.03);
  bevel(root,sx-Math.sign(sx)*.22,1.6,11.38,.05,3.1,.05,accent,.005);
 }

 batch(root);

 // Real planar floor reflection under the turntable car (enabled on MEDIUM/HIGH only; cleanly disposed).
 const mirror=new Reflector(new T.CircleGeometry(3.86,64),{textureWidth:512,textureHeight:512,multisample:0,color:0x8a92a0});
 mirror.rotation.x=-Math.PI/2;mirror.position.y=.0015;
 mirror.material.transparent=true;mirror.material.depthWrite=false;
 mirror.material.fragmentShader=mirror.material.fragmentShader.replace(
  'vec4( blendOverlay( base.rgb, color ), 1.0 )',
  'vec4( blendOverlay( base.rgb, color ), 0.50 )'
 );
 root.add(mirror);
 root.userData.floorMirror=mirror;

 // Showroom accent lights: warm golden key + cool alpine rim + under-gallery fill
 const warm=new T.PointLight(0xffb574,48,22,2);warm.position.set(-5.2,4.6,-2.5);root.add(warm);
 const cool=new T.PointLight(0x9ed4ff,40,22,2);cool.position.set(5.4,4.8,6.2);root.add(cool);
 const rim=new T.PointLight(0xff924c,34,26,2);rim.position.set(0,3.2,10.8);root.add(rim);
 root.userData.studioLights=[warm,cool,rim];

 // Equirectangular studio softbox environment map for razor-sharp automotive clearcoat reflections
 const c=canvas(1024,512);
 const g=c.createLinearGradient(0,0,0,512);
 for(const [v,k] of [[0,'#fff7ea'],[.16,'#d8e2ea'],[.38,'#4f6177'],[.52,'#262e3c'],[.68,'#1b2029'],[1,'#4d4b4a']])g.addColorStop(v,k);
 c.fillStyle=g;c.fillRect(0,0,1024,512);
 // Crisp overhead softbox reflection strips
 c.fillStyle='#ffffff';
 for(const x of [110,360,640,860]){
  c.globalAlpha=0.72;c.fillRect(x,64,130,30);
  c.globalAlpha=0.22;c.fillRect(x-12,56,154,48);
 }
 c.globalAlpha=1;
 // Warm amber & cool alpine window horizon bounces
 for(const [x,y,r,color] of [[256,225,210,'#ffcf99'],[775,180,230,'#c6e6ff'],[512,240,180,'#ff9658']]){
  const l=c.createRadialGradient(x,y,8,x,y,r);
  l.addColorStop(0,color+'c8');l.addColorStop(1,color+'00');
  c.fillStyle=l;c.fillRect(0,0,1024,512);
 }
 const env=tex(c);env.mapping=T.EquirectangularReflectionMapping;return env;
}

import * as T from 'three';
import {Reflector} from 'three/addons/objects/Reflector.js';
import {lit,mat,bevel,ring,TAU,canvas,tex,grid,add} from './kit.js';
// APEX RIDGE showroom: a circular exhibition pavilion around the hero car.
// Mirrored floor (planar reflection on MEDIUM/HIGH), light truss, amber/cool
// accents matching the brand, and a soft studio environment for the paint.
function studioEnv(){
 const c=canvas(1024,512);
 const g=c.createLinearGradient(0,0,0,512);
 for(const [v,k] of [[0,'#f3e8d2'],[.16,'#c9c3b4'],[.38,'#7c838f'],[.55,'#4a505b'],[.72,'#31353d'],[1,'#22242a']])g.addColorStop(v,k);
 c.fillStyle=g;c.fillRect(0,0,1024,512);
 // Ceiling truss glow and two big softboxes for crisp paint highlights.
 for(const [x,y,r,color] of [[256,120,240,'#e8dcc8'],[768,120,240,'#d6e0ee'],[512,60,420,'#e2c294'],[120,330,180,'#c98d62'],[900,330,180,'#7fb0d8']]){
  const l=c.createRadialGradient(x,y,10,x,y,r);
  l.addColorStop(0,color);l.addColorStop(1,color+'00');
  c.fillStyle=l;c.fillRect(0,0,1024,512);
 }
 c.fillStyle='#ff5e1f14';c.fillRect(0,300,1024,64);
 const env=tex(c);env.mapping=T.EquirectangularReflectionMapping;return env
}
function bannerTexture(){
 const c=canvas(2048,256);
 c.fillStyle='#0c1016';c.fillRect(0,0,2048,256);
 const g=c.createLinearGradient(0,0,0,256);g.addColorStop(0,'#141b26');g.addColorStop(1,'#0a0e14');
 c.fillStyle=g;c.fillRect(0,0,2048,256);
 c.font='900 italic 96px Arial';c.textBaseline='middle';
 for(let i=0;i<4;i++){
  const x=70+i*512;
  c.save();c.translate(x,128);c.transform(1,0,-.18,1,0,0);
  c.fillStyle='#ff5e1f';c.fillRect(-24,0,16,128);c.fillRect(-2,0,10,128);
  c.fillStyle='#c8d2dd';c.fillText('APEX',40,-22);
  c.fillStyle='#d9622c';c.fillText('RIDGE',40,52);
  c.restore();
  c.fillStyle='#2b3442';for(let k=0;k<7;k++)c.fillRect(x+330+k*22,96,12,64);
 }
 const t=tex(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(-3,1);t.offset.x=1;return t
}
function floorTexture(){
 const c=canvas(512,512);
 const g=c.createRadialGradient(256,256,30,256,256,360);
 g.addColorStop(0,'#3a4048');g.addColorStop(.55,'#2c3138');g.addColorStop(1,'#1d2126');
 c.fillStyle=g;c.fillRect(0,0,512,512);
 c.strokeStyle='#ffffff08';c.lineWidth=1;
 for(let i=0;i<28;i++){const a=i/28*TAU;c.beginPath();c.moveTo(256,256);c.lineTo(256+362*Math.cos(a),256+362*Math.sin(a));c.stroke()}
 for(let r=64;r<360;r+=64){c.beginPath();c.arc(256,256,r,0,TAU);c.stroke()}
 return tex(c)
}
export function hangar(root, quality=2){
 const floor=mat(0x394049,.24,.66,{map:floorTexture()}),
  steel=mat(0x222831,.34,.72),wall=mat(0x151b24,.82,.12),
  trim=mat(0x2c333d,.3,.8),dark=mat(0x0e1219,.9,.05);
 const stripCool=lit(0xcceaff,2.5),stripWarm=lit(0xff5e1f,2.2),amber=lit(0xff7a2e,1.9);
 // Floor + podium.
 ring(root,[[0,-.012],[14.6,-.012]],floor,0,0,0,'y',64);
 ring(root,[[4.42,.045],[4.52,.055],[4.62,.055],[4.62,.02]],trim,0,0,0,'y',96);
 ring(root,[[4.5,.058],[4.57,.058]],stripWarm,0,0,0,'y',96);
 ring(root,[[5.25,.012],[5.3,.026],[5.42,.026],[5.42,0]],steel,0,0,0,'y',96);
 ring(root,[[5.28,.03],[5.36,.03]],stripCool,0,0,0,'y',96);
 // Outer wall panels and columns with vertical accents.
 ring(root,[[11.35,-.1],[11.35,5.3],[10.4,5.9],[7,6.35],[0,6.35]],wall,0,0,0,'y',64);
 for(let i=0;i<18;i++){
  const a=TAU*i/18,x=Math.sin(a),z=Math.cos(a);
  bevel(root,x*10.95,2.6,z*10.95,.26,5.35,.42,i%3===0?trim:steel).rotation.y=a;
  bevel(root,x*10.72,2.2,z*10.72,.075,4.25,.085,i%2?stripWarm:stripCool).rotation.y=a;
 }
 for(const y of [.14,.32,4.62,4.86])ring(root,[[10.7,y],[10.7,y+.062]],y>4?stripCool:amber,0,0,0,'y',72);
 // Wrapping brand banner.
 const banner=new T.Mesh(new T.CylinderGeometry(10.62,10.62,1.55,72,1,true),new T.MeshBasicMaterial({map:bannerTexture(),side:T.DoubleSide}));
 banner.position.y=3.45;root.add(banner);
 // Ceiling truss, light bars and a central softbox.
 ring(root,[[9.4,5.62],[9.4,5.82],[7.9,5.82],[7.9,5.62]],steel,0,0,0,'y',56);
 ring(root,[[8.1,5.6],[8.18,5.6]],stripCool,0,0,0,'y',56);
 ring(root,[[2.6,5.86],[2.6,5.96],[0,5.96]],trim,0,0,0,'y',48);
 ring(root,[[2.2,5.88],[0,5.88]],lit(0xfff1dc,1.7),0,0,0,'y',48);
 for(let i=0;i<12;i++){
  const a=TAU*i/12,x=Math.sin(a)*8.55,z=Math.cos(a)*8.55;
  const bar=bevel(root,x,5.52,z,1.25,.14,.3,stripWarm);bar.rotation.y=a;
  const lamp=bevel(root,x,5.34,z,.34,.24,.34,dark);lamp.rotation.y=a;
 }
 // Six soft light cones (additive gradient shells) — pure decoration.
 const coneTex=(()=>{const c=canvas(64,256);const g=c.createLinearGradient(0,0,0,256);g.addColorStop(0,'#ffd9b826');g.addColorStop(1,'#ffd9b800');c.fillStyle=g;c.fillRect(0,0,64,256);return tex(c)})();
 const coneMat=new T.MeshBasicMaterial({map:coneTex,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide});
 for(let i=0;i<6;i++){
  const a=TAU*(i+.5)/6;
  const cone=new T.Mesh(new T.ConeGeometry(1.9,5.2,18,1,true),coneMat);
  cone.position.set(Math.sin(a)*8.2,2.85,Math.cos(a)*8.2);root.add(cone);
 }
 // Planters between columns keep the room from feeling synthetic.
 const leaf=mat(0x27422f,.85),pot=mat(0x1a2027,.6,.2);
 for(let i=0;i<9;i++){
  const a=TAU*(i+.5)/9,x=Math.sin(a)*9.9,z=Math.cos(a)*9.9;
  add(root,new T.CylinderGeometry(.52,.42,.72,10),pot,x,.36,z);
  for(let k=0;k<5;k++){
   const b=new T.Mesh(new T.ConeGeometry(.16,.95,5),leaf);
   b.position.set(x+Math.sin(k*2.1)*.26,1.14+k*.13,z+Math.cos(k*2.1)*.26);
   b.rotation.set(Math.sin(k*1.7)*.5,k*1.3,Math.cos(k*2.3)*.5);
   root.add(b);
  }
 }
 // Lights: one key spot over the podium, two rims. No shadows (cheap + soft).
 const key=new T.SpotLight(0xfff0dd,340,26,.62,.72,1.6);
 key.position.set(0,8.6,3.2);key.target.position.set(0,.6,0);root.add(key,key.target);
 const rimA=new T.SpotLight(0xff8a4a,190,22,.8,.85,1.8);rimA.position.set(-8.4,5.2,-6.2);rimA.target.position.set(0,.8,0);root.add(rimA,rimA.target);
 const rimB=new T.SpotLight(0x74b6ff,150,22,.8,.85,1.8);rimB.position.set(8.8,5,-6);rimB.target.position.set(0,.8,0);root.add(rimB,rimB.target);
 // Real planar reflection of the car and light rig in the floor (MEDIUM/HIGH).
 if(quality>0){
  const refl=new Reflector(new T.CircleGeometry(14.4,64),{
   clipBias:.004,textureWidth:quality>1?512:320,textureHeight:quality>1?512:320,color:0x3a4048,
  });
  refl.rotation.x=-Math.PI/2;refl.position.y=.012;
  refl.material.blending=T.AdditiveBlending;refl.material.transparent=true;
  root.add(refl);
  root.userData.clean=()=>{refl.dispose?.();};
 }
 return studioEnv()
}

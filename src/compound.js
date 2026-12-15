// Tileable microsurfaces, independent of paint colour. One set per renderer.
import * as T from 'three';
import {canvas,tex,random,TAU} from './kit.js';
const bank=new Map();let limit=4;
export function coachCaps(r){limit=Math.min(8,r.capabilities.getMaxAnisotropy()||1)}
function stock(key,create){if(!bank.has(key)){
 const t=create();t.anisotropy=limit;t.userData.fleet=true;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;bank.set(key,t)
}return bank.get(key)}
function surface(key,n,fn,linear=true){return stock(key,()=>{let c=canvas(n),im=c.createImageData(n,n),rng=random(298);if(im){for(let j=0;j<n;j++)for(let i=0;i<n;i++)im.data.set([...fn(i,j,rng),255],4*(j*n+i));c.putImageData(im,0,0)}let t=tex(c,true);if(linear)t.colorSpace=T.NoColorSpace;return t})}
export function finish(kit,id){let {paint,dark,seat,glass,red}=kit;
 let coat=surface('coat',256,(i,j,r)=>{let u=r(),v=r();return [98+u*60,99+v*58,247]});coat.repeat.set(5,9);paint.normalMap=coat;paint.normalScale.setScalar(id===4?.026:.052);
 let orm=surface('flake',256,(i,j,r)=>[255,176+r()*78,181+r()*74]);orm.repeat.set(6,9);paint.roughnessMap=paint.metalnessMap=orm;
 let weave=(i,j)=>{let a=(i>>3)+(j>>3),t=((a&2)?i:j);return Math.sin(t*Math.PI/4)*.55+Math.sin(t*Math.PI)*.2+((a&2)?.45:0)};
 if(id!==4){let cloth=surface('twill',128,(i,j)=>{let t=176+weave(i,j)*65;return [t,t,t]},false);cloth.repeat.set(4,3);dark.map=cloth;dark.color.setHex(0x242934);dark.roughness=.36;dark.normalMap=surface('bias',128,(i,j)=>[128+weave(i,j)*32,128-weave(i,j)*32,247]);dark.normalMap.repeat.set(4,3);dark.normalScale.setScalar(.19)}
 glass.opacity=[.64,.7,.57,.59,.48,.53,.68][id];glass.color.setHex(id===4?0x2f484a:0x172837);glass.clearcoat=.73;
 seat.color.setHex([0x472326,0x181f29,0x594131,0x87352a,0x9e5738,0x262933,0xb6b8af][id]);seat.roughness=.59;seat.normalMap=coat;seat.normalScale.setScalar(.29);
 red.color.setHex(0x760310);return kit
}
// UV strip: lettering and bead, tread blocks, inner bead. Same layout for height and albedo.
export function compound(allTerrain){let key=allTerrain?'trail':'road';let map=stock(key,()=>{
 let c=canvas(1024,256),rand=random(103);c.fillStyle='#191b20';c.fillRect(0,0,1024,256);
 for(let y=0;y<256;y++){c.fillStyle=`rgba(135,138,142,${rand()*.065})`;c.fillRect(0,y,1024,1)}
 for(let y of [4,9,12,46,49,54,58,198,215,248]){c.fillStyle='#303035';c.fillRect(0,y,1024,1)}
 for(let x=0;x<1024;x+=2){c.fillStyle='#24262a';c.fillRect(x,14,1,29)}
 c.fillStyle='#77787b';c.font='italic 900 25px Arial';for(let x of [0,512]){c.fillText(allTerrain?'RIDGE   A/T':'APEX   SPORT',x+25,39);c.font='bold 15px Arial';c.fillStyle='#54555a';c.fillText(allTerrain?'275/50     XL    •    M+S':'295/30    ZR    •    ROTATION  ››',x+241,35);c.fillStyle='#77787b';c.font='italic 900 25px Arial'}
 c.strokeStyle='#08090c';c.lineWidth=allTerrain?7:4;
 for(let j of [-1,1]){for(let x=-32;x<=1056;x+=allTerrain?32:16){c.beginPath();c.moveTo(x,128+j*67);c.lineTo(x+8,128+j*35);c.lineTo(x+5,128+j*28);c.lineTo(x+13,128+j*10);c.stroke()}
 c.fillStyle='#07090a';for(let y of [11,42])c.fillRect(0,128+j*y-3,1024,6)}let copy=canvas(1024,256);copy.drawImage(c.canvas,0,0);c.save();c.translate(0,316);c.scale(1,-1);c.drawImage(copy.canvas,0,60,1024,196,0,60,1024,196);c.restore();return tex(c,true)});
 let norm=stock(key+'N',()=>{let c=canvas(1024,256);c.drawImage(map.image,0,0);let a=c.getImageData(0,0,1024,256)?.data;let out=c.createImageData(1024,256);if(a&&out){for(let i=0;i<a.length;i+=4){let x=(a[(i-4)&1048575]-a[(i+4)&1048575])*3,y=(a[(i+4096)&1048575]-a[(i-4096)&1048575])*3,k=127/Math.hypot(x,y,75);out.data.set([128+x*k,128+y*k,128+75*k,255],i)}c.putImageData(out,0,0)}let t=tex(c,true);t.colorSpace=T.NoColorSpace;return t});return {map,normalMap:norm}
}
export function rotor(){return stock('rotor',()=>{let c=canvas(512),r=random(316);c.translate(256,256);for(let i=260;i>0;i--){let t=i<124?76:149+r()*60;c.fillStyle=`rgb(${t},${t},${t+4})`;c.beginPath();c.arc(0,0,i,0,TAU);c.fill()}
 for(let i=0;i<24;i++){c.rotate(TAU/24);for(let j=0;j<4;j++){let x=148+j*27,y=j*j*3;for(let k=1;k>=0;k--){c.fillStyle=k?'#eee':'#131418';c.beginPath();c.arc(x+k,y+k,5,0,TAU);c.fill()}}}return tex(c)})}

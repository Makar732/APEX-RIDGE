import {panorama,rangeImage} from './surfaces.js';
import * as T from 'three';
import {TAU,canvas,tex,clamp,mix,random} from './kit.js';
const {pow,cos,sin,floor,max,min,sqrt,abs,exp}=Math;
let rng=random(),noiseData=Float32Array.from({length:65536},rng);
export function noise(x,y=0){let i=floor(x),j=floor(y),a=x-i,b=y-j;a*=a*(3-2*a);b*=b*(3-2*b);const s=(u,v)=>noiseData[(u&255)+((v&255)<<8)];return mix(mix(s(i,j),s(i+1,j),a),mix(s(i,j+1),s(i+1,j+1),a),b)}
function fb(x,y,n=6){let a=.52,w=0;for(let i=0;i<n;i++){w+=a*noise(x,y);a*=.5;x=x*2.08+17;y=y*2.09-10}return w}
export const sunPhi=2.566;
export function skyMap(type){
 const W=3072,H=1536,m=W/TAU,ctx=canvas(W,H),rng=random(59),night=type===2,forest=type===1;
 let img=ctx.createImageData(W,H),data=img.data;
 const top=night?[6,7,27]:forest?[62,104,134]:[46,78,122],middle=night?[34,27,74]:forest?[164,188,194]:[149,160,188],base=night?[137,61,120]:forest?[131,160,148]:[255,162,93];
 let sunX=(sunPhi/TAU+.5)*W;
 for(let y=0;y<H;y++){
  let h=(H*.5-y)/m,t=clamp(h/.42),c=clamp((h-.26)/.6);
  for(let x=0;x<W;x++){
   let a=(x-sunX)/m,d=h-(type?.084:.197);let diffuse=exp(-a*a*2.25-d*d*10);
   
   let i=(y*W+x)*4;
   for(let k=0;k<3;k++){
    let v=mix(mix(base[k],middle[k],t),top[k],c);
    let glow=night?0:diffuse*[85,61,26][k];v+=glow;
    if(h<0)v=mix(v,(night?[8,10,18]:[54,54,61])[k],clamp(-h*5));data[i+k]=v
   }data[i+3]=255
  }
 }
 ctx.putImageData(img,0,0);
 // The original sunset palette is the base layer. Move the cloud bank into the driving FOV.
 ctx.save();ctx.globalAlpha=night?.82:forest?.88:.76;
 if(type)ctx.drawImage(panorama(type),0,0,W,768);
 else{
  // Lift the photographic sun with the analytic disc and extend the warm horizon.
  
  ctx.drawImage(panorama(0),0,509,2048,3,0,720,W,60);
  ctx.drawImage(panorama(0),0,0,W,722);
 }
 if(forest)ctx.drawImage(panorama(type),0,0,2048,510,0,260,W,508);
 if(!night&&!forest){ctx.globalAlpha=.47;ctx.drawImage(panorama(1),0,45,2048,452,0,210,W,565);
 ctx.globalCompositeOperation='soft-light';ctx.globalAlpha=.46;ctx.drawImage(panorama(0),0,0,W,746)}
 if(night){ctx.globalAlpha=.55;ctx.globalCompositeOperation='screen';ctx.drawImage(panorama(2),0,0,2048,310,0,547,W,219)}
 ctx.restore();
 if(night){for(let i=0;i<2500;i++){ctx.fillStyle=`rgba(191,220,255,${rng()*.66})`;ctx.fillRect(rng()*W,rng()*752,rng()*1.65+.6,1.6)}}
 // Distance terrain painted into the environment in overlapping, eroded strata.
 for(let layer=0;layer<(type?6:0);layer++){
 if(!night&&layer===4){
  ctx.save();ctx.globalAlpha=forest?.68:.78;
  const ridge=rangeImage(type),h=forest?222:252;
  ctx.drawImage(ridge,0,815-h,W,h);
  ctx.drawImage(ridge,0,ridge.height-1,ridge.width,1,0,815,W,180);ctx.restore();
 }
  let ys=[],base=night?['#453555','#392b4e','#2c2544','#272139','#1b1e32','#111828']:forest?['#a7b3ac','#869898','#738788','#516b68','#334c49','#1b3335']:['#ec9a7b','#c47768','#995e61','#b16c5d','#b47667','#96615c'];
  for(let x=0;x<W;x++){let a=(x-sunX)/m,r=fb(x*.006,13+layer*9,8);ys.push(floor(H*.5+layer*16-98+(r-.45)*205+exp(-a*a*9)*(63-layer*5)))}
  let col=parseInt(base[layer].slice(1),16);for(let x=0;x<W;x++){
   let y=ys[x],sl=(ys[(x+3)%W]-ys[(x+W-3)%W])/6,b=clamp(sl*(x<sunX?1:-1),-1,1)*.011;
   ctx.fillStyle=`rgb(${(col>>16)*(1+b)},${((col>>8)&255)*(1+b)},${(col&255)*(1+b)})`;ctx.fillRect(x,y,1,H-y);
   if(layer>2&&rng()<.6){let l=(2+rng()*(layer-1)**2)*.76;ctx.beginPath();ctx.moveTo(x-2,y+2);ctx.lineTo(x,y-l);ctx.lineTo(x+2,y+2);ctx.fill()}
  }
  if(layer>=1){let band=ctx.getImageData(0,550,W,390),arr=band.data;
 for(let x=0;x<W;x++)for(let y=max(550,ys[x]);y<min(940,ys[x]+145);y++){
 let v=fb(.075*x+.039*y,.043*y,4)*.34+.831;let a=((y-550)*W+x)*4;for(let j=0;j<3;j++)arr[a+j]*=v
 }ctx.putImageData(band,0,550)}
 let fog=ctx.createLinearGradient(0,660,0,862);fog.addColorStop(0,'#ffca9600');fog.addColorStop(1,night?'#463c7b33':forest?'#648d8380':'#ffc49049');ctx.fillStyle=fog;ctx.fillRect(0,635,W,285)
 }
 if(!night&&!forest){let flare=ctx.createRadialGradient(sunX,672,1,sunX,672,213);for(let [p,v] of [[0,'#ffca79'],[.06,'#ffae59'],[.24,'#ff942766'],[.65,'#ff854539'],[1,'#f9603000']])flare.addColorStop(p,v);ctx.fillStyle=flare;ctx.fillRect(sunX-267,436,534,534)}
 if(night){
  // Distant illuminated skyline silhouettes so the horizon reads as a deep living metropolis
  for(let layerIdx=0;layerIdx<2;layerIdx++){
   for(let x=0;x<W;){
    let w=layerIdx?6+rng()*18:10+rng()*26;
    let h=(layerIdx?28+rng()**1.7*185:48+rng()**1.4*132);
    let y=790-h;
    ctx.fillStyle=layerIdx?'#0c0f22':'#171432';
    ctx.fillRect(x,y,w,h+50);
    // Subtle cyan/magenta roof beacon lines
    if(rng()<.38){ctx.fillStyle=rng()<.5?'#35d4ff':'#ff3898';ctx.fillRect(x,y,w,2)}
    if(rng()<.28){ctx.fillStyle=rng()<.5?'#35d4ff':'#ff428e';ctx.fillRect(x+1,y,2,h)}
    for(let j=2;j<w-1;j+=3)for(let k=6;k<h;k+=5)if(rng()<(layerIdx?.58:.32)){
     ctx.fillStyle=rng()<.45?'#8fd4ff':rng()<.65?'#ffae6e':'#c087e8';
     ctx.fillRect(x+j,y+k,1.6,2.2);
    }
    x+=w+(layerIdx?1:2);
   }
  }
 }
 if(forest){
 ctx.globalAlpha=.68;const air=ctx.createLinearGradient(0,120,0,790);air.addColorStop(0,'#599ad5');air.addColorStop(.74,'#97cce9');air.addColorStop(1,'#dfebdc');ctx.fillStyle=air;ctx.fillRect(0,0,W,792);ctx.globalAlpha=1;
 }
 if(!type){
  const air=ctx.createLinearGradient(0,150,0,778);air.addColorStop(0,'#3a68959c');air.addColorStop(.67,'#89b4c982');air.addColorStop(.89,'#ffe2a670');air.addColorStop(1,'#ffe2b487');ctx.fillStyle=air;ctx.fillRect(0,0,W,778);
 }
 // The same broad solar aureole feeds the PMREM as well as the visible sky.
 if(!type){
  const glow=ctx.createRadialGradient(sunX,672,4,sunX,672,373);
  for(const [t,colour] of [[0,'#fff4d78c'],[.26,'#ffce9958'],[.62,'#ffa27d23'],[1,'#fe947500']])glow.addColorStop(t,colour);
  ctx.fillStyle=glow;ctx.fillRect(sunX-374,298,748,480);
 }
 // Elevation and azimuth of the direct lights, shared by background and IBL.
 const sx=forest?W*(.5+Math.atan2(-.8081031,-1.5859916)/TAU):sunX;
 const sy=forest?H*.5-m*Math.atan2(1,Math.hypot(1.5859916,.8081031)):672;
 const pixels=ctx.getImageData(0,0,W,H).data;
 // Join the two edges of the equirectangular panorama (including clouds and the ridgeline).
 for(let y=0;y<H;y++)for(let j=0;j<95;j++){
 const k=.5*(1-j/95)**2;
 for(let ch=0;ch<3;ch++){const a=(y*W+j)*4+ch,b=(y*W+W-1-j)*4+ch,l=(pixels[b]-pixels[a])*k;pixels[a]+=l;pixels[b]-=l}
 }
 // Preserve over-white sunlight and emissive skylight in linear radiance.
 const w=W/2,h=H/2,raw=new Uint16Array(w*h*4),half=T.DataUtils.toHalfFloat;
 let lut=Array.from({length:256},(_,v)=>pow(v/255,2.35));
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){let i=(x+y*w)*4,k=(x*2+(H-1-y*2)*W)*4;let dist=((x*2-sx)**2+(H-1-y*2-sy)**2);
 let hot=night?0:23*clamp((5.9-sqrt(dist))/2.6)+1.92*exp(-dist/340)+.69*exp(-dist/15900);
 const cloud=night||forest?0:exp(-dist/197000)*clamp((pixels[k]+pixels[k+1]-123)/307);
 for(let l=0;l<3;l++){let v=lut[pixels[k+l]];raw[i+l]=half(v*(night?1.42:1.03)+hot*[1,.68,.34][l]+cloud*[.44,.092,.017][l])}raw[i+3]=15360}
 let map=new T.DataTexture(raw,w,h,T.RGBAFormat,T.HalfFloatType);map.mapping=T.EquirectangularReflectionMapping;map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true;
 return {map,ctx};
}
export function thumb(type){let r=random(940),ctx=canvas(360,154);let grad=ctx.createLinearGradient(0,0,0,150);for(let [i,c] of (type===0?['#636995','#ffd096','#cc6d45']:type===1?['#286774','#bad7bc','#3c7664']:['#151334','#ae3c97','#29165b']).entries())grad.addColorStop(i*.5,c);ctx.fillStyle=grad;ctx.fillRect(0,0,360,154);
 if(type===0){ctx.fillStyle='#fff9c9';ctx.beginPath();ctx.arc(232,57,18,0,TAU);ctx.fill()}
 for(let k=0;k<4;k++)for(let x=0;x<360;x++){
 let y=27+noise(x*.014,k*5)*65+14*k+noise(.1*x,k)*6;if(type===0)y-=30*cos(.022*x-1.7);ctx.fillStyle=['#9e6062','#693e52','#383046','#1b1927'][k];if(type===1)ctx.fillStyle=['#74948a','#37645c','#1f4742','#122c29'][k];ctx.fillRect(x,y,1,158-y);
 if(type===1&&r()<.23){ctx.beginPath();let h=r()*(22+k*14);ctx.moveTo(x-h*.2,y+4);ctx.lineTo(x,y-h);ctx.lineTo(x+h*.2,y+4);ctx.fill()}}
 if(type===2)for(let i=0;i<37;i++){let x=r()*360,h=r()*124;ctx.fillStyle='#16132a';ctx.fillRect(x,145-h,21,150);ctx.fillStyle=r()<.5?'#ff4d9d':'#62e8ff';ctx.fillRect(x,145-h,2,h);for(let j=0;j<5;j++)for(let y=0;y<h;y+=6)if(r()<.5)ctx.fillRect(x+4+j*3,148-h+y,2,3)}return ctx.canvas.toDataURL()}

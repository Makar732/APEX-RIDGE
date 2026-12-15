import * as T from 'three';
// Local hemispherical visibility cache. R = near-field contact, G = canopy
// enclosure. World fixed, independent of which LOD is currently rendered.
export const field={value:null},fieldBox={value:new T.Vector4()};
export const irradianceGLSL=`uniform sampler2D localSky; uniform vec4 fieldBox;
vec2 openness(vec3 p){return texture2D(localSky,(p.xz-fieldBox.xy)*fieldBox.zw).rg;}`;
export const crowns={value:null};
let data,N,step,volume;
function envelope(p,width,h){
 const k=step*.5,cx=(p.x-fieldBox.value.x)*k-.5,cy=(p.z-fieldBox.value.y)*k-.5,R=Math.max(1.2,width*.53*k);
 const lo=Math.max(0,Math.round((p.y+48+h*.24)*255/128));
 for(let y=Math.max(0,Math.ceil(cy-R));y<=Math.min(511,cy+R);y++)for(let x=Math.max(0,Math.ceil(cx-R));x<=Math.min(511,cx+R);x++){
  const f=Math.hypot(x-cx,y-cy)/R;if(f>=1)continue;
  const i=(y*512+x)*4;
  volume[i]=Math.min(volume[i],lo);volume[i+1]=Math.max(volume[i+1],Math.min(255,Math.round((48+p.y+h*(1-.46*f))*255/128)));
  volume[i+2]=Math.max(volume[i+2],Math.floor(255*(1-f*f)));
 }
}
export function releaseField(){
 field.value?.dispose();field.value=null;data=null;
 crowns.value?.dispose();crowns.value=volume=null;
}
export function startField(type){
 releaseField();if(type===2)return;
 volume=new Uint8Array(512*512*4);for(let i=0;i<volume.length;i+=4)volume[i]=255;
 const canopy=crowns.value=new T.DataTexture(volume,512,512);
 canopy.magFilter=canopy.minFilter=T.LinearFilter;canopy.needsUpdate=true;
 N=1024;const width=type?448:576;step=N/width;
 fieldBox.value.set(type?-176:-192,type?-194:-172,1/width,1/width);
 data=new Uint8Array(N*N*2);data.fill(255);
 const t=field.value=new T.DataTexture(data,N,N,T.RGFormat);
 t.generateMipmaps=true;t.minFilter=T.LinearMipMapLinearFilter;t.magFilter=T.LinearFilter;t.needsUpdate=true;
}
function disk(x,z,r,gain,c){
 const a=(x-fieldBox.value.x)*step-.5,b=(z-fieldBox.value.y)*step-.5,R=Math.max(1.27,r*step),inv=1/(R*R);
 const i0=Math.max(0,Math.ceil(a-R)),i1=Math.min(N-1,Math.floor(a+R)),j1=Math.min(N-1,Math.floor(b+R));
 for(let j=Math.max(0,Math.ceil(b-R));j<=j1;j++)for(let i=i0;i<=i1;i++){
  const w=1-((i-a)**2+(j-b)**2)*inv;if(w<=0)continue;
  const k=2*(j*N+i)+c;data[k]=Math.round(data[k]*(1-gain*w*w));
 }
}
export function canopySite(p,width,h){envelope(p,width,h);disk(p.x,p.z,1.42,.84,0);disk(p.x,p.z,width*.66+h*.24,.37,1)}
export function groundSites(obj,key){
 if(!data)return;const stone=key.startsWith('rock');
 if(!stone&&!['thicket','bush','fern','sward'].includes(key))return;
 const a=obj.instanceMatrix.array;for(let i=0;i<a.length;i+=16){
  const r=Math.hypot(a[i],a[i+2]);disk(a[i+12],a[i+14],r*(stone?1.23:.46),stone?.89:key==='sward'?.19:.49,0);
  if(stone&&r>1.7)disk(a[i+12],a[i+14],r*1.9,.48,1);
 }
}

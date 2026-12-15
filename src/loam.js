import * as T from 'three';
import {canvas,tex,random,TAU} from './kit.js';
// R aggregate colour, G height and B understorey litter. Periodic over 4.1 m.
export function detritus(){
 const g=canvas(768,768),r=random(178329);
 g.fillStyle='#807f70';g.fillRect(0,0,768,768);
 for(let j=0;j<16400;j++){
  const x=12+744*r(),y=12+744*r(),w=.37+8.7*r()**7,h=w*(.43+.54*r()),a=r()*TAU;
  const tone=62+r()*190;
  for(let i=0;i<3;i++){
   const d=[1.24,1,.71][i];g.fillStyle=i===0?'#412948':`rgb(${tone*(i===1?.84:1)},${i===1?157:223},${55+129*r()})`;
   g.beginPath();g.ellipse(x,y,w*d,h*d,a,0,TAU);g.fill();
  }
 }
 for(let i=0;i<10500;i++){
  let x=28+r()*710,y=28+r()*710,a=r()*TAU,l=4+19*r();g.strokeStyle=`rgba(137,124,${r()<.52?235:24},.77)`;
  g.lineWidth=.9+1.72*r();g.beginPath();g.moveTo(x,y);g.lineTo(x+l*Math.cos(a),y+l*Math.sin(a));g.stroke();
 }
 // Use the interior period; change UV phase below to hide straight tile joins.
 const t=tex(g,true);t.colorSpace=T.NoColorSpace;t.anisotropy=4;return t;
}
// Both materials sample one function, in exactly the same metric coordinates.
export const floorGLSL=`
vec3 forestSoil(sampler2D grassTile,sampler2D screeTile,vec2 st){
   vec2 p=st*1.53;
   vec3 duff=texture2D(screeTile,p+.043*sin(p.yx*3.1)).rgb;
   vec3 moss=texture2D(grassTile,st).rgb;
   float sponge=texture2D(grassTile,st*.347+duff.r*.058).g;
   float scatter=smoothstep(.055,.19,sponge+.035*sin(p.x*1.71+p.y)+.19*(duff.g-.5));
   vec3 earth=vec3(.104,.062,.029)*(.3+1.34*duff.b+.8*(duff.r-.5));
   float bankDistance=abs(st.x)/.184;
   float pocket=sin(st.y*8.5+st.x*16.)*.23+sin(st.y*2.5)*.36+.69*(duff.g-.5)+.6*(duff.b-.5);
   float needles=smoothstep(6.42,7.59,bankDistance+pocket);
   return mix(earth,moss*(.69+.83*duff.b),.19+.81*scatter*(.28+.72*needles));
}`;
export function litter(m){
 const map=detritus();m.addEventListener('dispose',()=>map.dispose());m.userData.soil=map;
 m.onBeforeCompile=sh=>{
  sh.uniforms.scree={value:map};sh.fragmentShader='uniform sampler2D scree;\n'+floorGLSL+'\n'+sh.fragmentShader.replace('#include <map_fragment>',`vec3 verge=forestSoil(map,scree,vMapUv);
   float transition=smoothstep(7.03,8.48,abs(vMapUv.x)/.184+.29*sin(vMapUv.y*12.8));
   diffuseColor.rgb*=verge*mix(vec3(1.42,1.55,1.49),vec3(1.),transition);`);
 };
}

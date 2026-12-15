import {floorGLSL} from './loam.js';
import {facets,wearMap} from './weathering.js';
import {beams,trafficTail} from './roadLights.js';
import * as T from 'three';
import {pixels,stones} from './lookData.js';
const images={},sources={};
export async function prepare(){
 for(const [name,webp] of Object.entries(pixels)){

  const data=atob(webp),bytes=new Uint8Array(data.length);for(let i=0;i<data.length;i++)bytes[i]=data.charCodeAt(i);
  const blob=new Blob([bytes],{type:'image/webp'});
  if(['canopyBeam','floorAO','lowSun','pineShade'].includes(name)){
   const im=await createImageBitmap(blob),w=im.width,h=im.height,mono=new Uint8Array(w*h);
   const c=document.createElement('canvas');c.width=w;c.height=128;const ctx=c.getContext('2d',{willReadFrequently:true});
   for(let y=0;y<h;y+=128){ctx.drawImage(im,0,y,w,128,0,0,w,128);const rgba=ctx.getImageData(0,0,w,128).data;
    for(let i=0;i<w*128;i++)mono[w*y+i]=rgba[i*4];}
   im.close();c.width=1;
   const tex=images[name]=new T.DataTexture(mono,w,h,T.RedFormat);tex.generateMipmaps=true;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipMapLinearFilter;tex.needsUpdate=true;continue;
  }
  if(typeof createImageBitmap==='function'){
   images[name]=await createImageBitmap(blob,{imageOrientation:/^(sky|alps)/.test(name)?'from-image':'flipY',premultiplyAlpha:'none'});
  }
  else{
   const im=images[name]=new Image(),url=URL.createObjectURL(blob);
   try{im.src=url;await im.decode()}finally{URL.revokeObjectURL(url)}
  }

 }
}
export const rangeImage=type=>images['alps'+type];
export const panorama=type=>images['sky'+type];
export function photo(name,tile=false,data=false){
 if(images[name]?.isDataTexture)return images[name];
 const tex=new T.Texture(images[name]);if(/^(graniteN?|lichen)$/.test(name))tex.source=sources[name]??=tex.source;tex.needsUpdate=true;
 if(!data)tex.colorSpace=T.SRGBColorSpace;
 if(tile)tex.wrapS=tex.wrapT=T.RepeatWrapping;
 tex.anisotropy=tile?(/^(road|chipseal|pavement)/.test(name)?8:4):2;return tex;
}
export function boulder(i,close=false){
 const [pos,idx]=facets(...stones[i%2],i,close),p=[],uv=[];
 // Split the cylindrical seam without stretching the stone across it.
 for(let j=0;j<idx.length;j+=3){const face=idx.slice(j,j+3).map(k=>pos.slice(k*3,k*3+3));
  const u=face.map(([x,y,z])=>.5+Math.atan2(z,x)/(2*Math.PI));
  const seam=Math.max(...u)-Math.min(...u)>.5;
  face.forEach(([x,y,z],k)=>{p.push(x,y,z);uv.push(2*(u[k]+(seam&&u[k]<.5?1:0)),y+.21*z)})
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();return g;
}
export function rockMaterial(cliff=false,pass=false){
 if(pass){
  const map=photo('granite',true),normalMap=photo('graniteN',true,true),moss=photo('lichen',true);
  map.repeat.set(cliff?.105:1.05,cliff?.105:.65);normalMap.repeat.copy(map.repeat);
  const m=new T.MeshStandardMaterial({map,normalMap,normalScale:new T.Vector2(.96,.96),roughness:.88,side:T.DoubleSide,metalness:0,envMapIntensity:.68});
  m.onBeforeCompile=sh=>{sh.uniforms.lichen={value:moss};sh.fragmentShader='uniform sampler2D lichen;\n'+sh.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
   vec3 rockTint=texture2D(lichen,vMapUv*1.43).rgb;
   vec3 bands=texture2D(map,vMapUv*vec2(.43,1.68)+rockTint.rb*.13).rgb;
   float seam=smoothstep(.09,.255,bands.r*.68+rockTint.g*.32);
   float mossCover=texture2D(lichen,vMapUv*.52+bands.gb*.16).g;
   float up=max(0.,inverseTransformDirection(normalize(vNormal),viewMatrix).y);
   float moss=smoothstep(.231,.338,mossCover+.113*up+.062*(1.-seam)+.21*(rockTint.g-.15));
   diffuseColor.rgb*=mix(vec3(.62,.74,.86),vec3(1.06,1.11,1.18),seam);
   diffuseColor.rgb=mix(diffuseColor.rgb,rockTint*vec3(.33,.71,.235),moss*.85);`).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
   roughnessFactor=clamp(.725+.164*seam+.094*moss,.7,.99);`)};
  m.addEventListener('dispose',()=>moss.dispose());return m;
 }
 const map=photo('stone',true),normalMap=photo('stoneN',true,true);
 if(cliff){map.repeat.set(.11,.12);normalMap.repeat.copy(map.repeat)}
 const m=new T.MeshStandardMaterial({map,normalMap,normalScale:new T.Vector2(1.08,1.08),roughness:.9,side:T.DoubleSide});
 const lichen=photo('lichen',true);m.addEventListener('dispose',()=>lichen.dispose());
 m.onBeforeCompile=sh=>{sh.uniforms.rockFilm={value:lichen};
 sh.fragmentShader='uniform sampler2D rockFilm;\n'+sh.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
 vec3 mineral=texture2D(map,vMapUv.yx*3.74).rgb;
 vec3 film=texture2D(rockFilm,vMapUv*1.43).rgb;
 float crust=smoothstep(.054,.21,film.g+.27*mineral.r+.083*inverseTransformDirection(normalize(vNormal),viewMatrix).y);
 diffuseColor.rgb=mix(diffuseColor.rgb*(1.03+mineral*3.74),film*vec3(.87,.83,.45)+vec3(.051,.043,.026),crust*.47);`)};
 return m;
}
// Road and verge share one atlas and continuous metre coordinates. Vary UV phase
// along each circuit and take the mirrored sample only inside the carriageway.
// Evaluate the underbody footprint on the actual receiving surface. The
// existing soft contact card alone can intersect a banked road or a crest.
export const bodyHeight={value:0};
export function groundContact(m){
 const before=m.onBeforeCompile;m.defines={...m.defines,RECEIVER:1};
 m.onBeforeCompile=function(sh,renderer){
  before.call(this,sh,renderer);
  Object.assign(sh.uniforms,{footPose:tailPose,bodyHeight});
  sh.vertexShader='varying vec3 receiver;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    receiver=(modelMatrix*vec4(transformed,1.)).xyz;`);
  sh.fragmentShader='varying vec3 receiver;uniform vec4 footPose;uniform float bodyHeight;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',`
   vec2 away=receiver.xz-footPose.xy;
   if(dot(away,away)<13.){
    vec2 axis=abs(vec2(dot(away,footPose.wz*vec2(1.,-1.)),dot(away,footPose.zw)));
    float gap=abs(receiver.y-bodyHeight);
    float base=length(max(axis-vec2(.69,1.86),vec2(0.)));
    float axle=dot(away,footPose.zw)>0.?1.485:1.314;
    float tireAO=length((axis-vec2(.965,axle))*vec2(1.34,.91));
    float contactAO=.61*(1.-smoothstep(.0,1.12+.23*gap,base))+.34*(1.-smoothstep(.04,.43,tireAO));
    outgoingLight*=1.-contactAO*(1.-smoothstep(.21,1.19,gap));
   }
   #include <opaque_fragment>`);
 };
 return m;
}
export const flashEnergy={value:0};
export const tailPose={value:new T.Vector4()},tailEnergy={value:0};
export function surface(type,L,moisture){
 const wet=type===2,mud=type===1,map=photo('road'+type,true),grain=photo('grain',true,true);
 map.repeat.set(1/16,Math.round(L/25.6)/L);map.offset.x=.5;
 grain.repeat.set(.36,.36);
 const m=new T.MeshStandardMaterial({map,vertexColors:true,bumpMap:grain,bumpScale:mud?.046:.024,metalness:wet?.105:.025,roughness:wet?.37:mud?.88:.81,envMapIntensity:wet?1.49:.66,side:T.DoubleSide});
 if(!type){
  m.defines.RIDGE_PASS=1;m.color.setRGB(1.05,1.025,1.01);m.metalness=0;m.envMapIntensity=.74;
  m.normalMap=photo('chipseal',true,true);m.roughnessMap=photo('pavement',true,true);
  m.normalMap.repeat.set(1/7.2,Math.round(L/7.2)/L);m.roughnessMap.repeat.copy(m.normalMap.repeat);
  m.normalScale.set(.48,.48);m.roughness=1.065;
 }
 if(mud)m.roughnessMap=moisture;
 const relief=wet?null:wearMap();if(relief)m.addEventListener('dispose',()=>relief.dispose());
 m.userData.road=true;
 m.onBeforeCompile=sh=>{
 if(mud){sh.uniforms.scree={value:m.userData.scree};sh.fragmentShader='uniform sampler2D scree;\n'+floorGLSL+'\n'+sh.fragmentShader}
 if(!wet){
  sh.uniforms.relief4={value:relief};sh.uniforms.vergeTex={value:m.userData.marginMap};
  sh.vertexShader='varying vec2 bankUv;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   bankUv=uv;`);
  sh.fragmentShader='uniform sampler2D vergeTex,relief4;varying vec2 bankUv;\n'+sh.fragmentShader;
 }
 sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>',`
 vec2 st=vMapUv;float dx=st.x-.5; float lateral=abs(dx);
 float phase=st.y*6.2831853;
 float fleck=texture2D(bumpMap,vBumpMapUv).r-.5;
 vec4 albedo=texture2D(map,st);
 float blend=smoothstep(-.52,.53,sin(phase*.368+dx*14.)+.48*sin(phase*.873+dx*9.)+fleck*1.65);
 vec3 alt=texture2D(map,vec2(1.-st.x,.45-st.y)).rgb;
 albedo.rgb=mix(albedo.rgb,alt,blend*(1.-smoothstep(.26,.309,lateral)));
 #ifdef RIDGE_RAIN
 // City asphalt: worn mineral grain, gutter slots, and staggered paving beyond the kerb.
 vec2 metres=vec2(abs(dx)*16.,st.y*25.6);
 vec2 tile=metres*vec2(1.15,.79);
 tile.y+=.5*mod(floor(tile.x),2.);
 vec2 edgeTile=abs(fract(tile)-.5);
 float joint=(1.-smoothstep(.003,.022+min(.06,fwidth(tile.x)),.5-max(edgeTile.x,edgeTile.y)))*(1.-smoothstep(.07,.31,fwidth(metres.y)));
 float curb=smoothstep(5.28,5.55,metres.x);
 float tar=texture2D(bumpMap,vBumpMapUv.yx*2.47).r-.5;
 float trough=smoothstep(4.65,4.94,metres.x)*(1.-smoothstep(5.08,5.16,metres.x));
 float drain=trough*(1.-smoothstep(.38,.44,abs(mod(metres.y,9.)-4.5)));
 float bars=smoothstep(.17,.32,abs(fract(metres.y*11.)-.5));
 float polish=1.-smoothstep(.12,.44,abs(abs(metres.x-2.26)-.97+.055*sin(phase)));
 albedo.rgb*=clamp(1.+.53*tar-.085*polish-.27*trough,.42,1.38);
 albedo.rgb=mix(albedo.rgb,vec3(.03,.042,.052)*(.17+bars),drain);
 vec3 blocks=vec3(.154,.157,.182)*(.79+.44*fleck+.36*tar+.2*sin(dot(floor(tile),vec2(6.83,2.15))));
 albedo.rgb=mix(albedo.rgb,blocks*(1.-.42*joint),curb);
 #endif
 #ifdef RIDGE_PASS
 vec3 gritP=texture2D(roughnessMap,vRoughnessMapUv).rgb;
 vec3 smaller=texture2D(roughnessMap,vec2(-vRoughnessMapUv.y,vRoughnessMapUv.x)*2.73).rgb;
 float pores=gritP.r-.5+.52*(smaller.r-.515);
 float damage=1.-smoothstep(.44,.93,gritP.b);
 float laneWeight=1.-smoothstep(.255,.333,lateral+.018*pores+.013*fleck);
 float oldPatch=smoothstep(.29,.76,blend+pores*.5);
 float wheelTrack=1.-smoothstep(.009,.037,abs(abs(lateral-.143)-.059+.008*sin(phase*1.63)+.012*pores));
 float worn=wheelTrack*laneWeight*(.58+.23*oldPatch+.13*sin(phase*.71));
 vec3 neutral=vec3(dot(albedo.rgb,vec3(.25,.58,.17)));
 albedo.rgb=mix(albedo.rgb,mix(albedo.rgb,neutral,.69)*(1.01+pores*1.63+fleck*.41-.074*worn)*mix(.84,1.,oldPatch)*(1.-.39*damage),laneWeight);
 albedo.rgb*=1.-.115*smoothstep(.295,.35,lateral+fleck*.022);
 #endif
 #ifdef RIDGE_MUD
 float grey=dot(albedo.rgb,vec3(.27,.61,.12));
 albedo.rgb=mix(albedo.rgb,vec3(grey),.44*(1.-smoothstep(.19,.30,lateral)))*vec3(1.09,.976,.855);
 albedo.rgb*=1.+smoothstep(.21,.33,lateral)*vec3(.44,.47,.35);
 #endif
 #ifndef RIDGE_RAIN
 // Dirt collects outside wheel paths. Sample in road metres before fog and lighting.
 float margin4=abs(bankUv.x),wav4=sin(bankUv.y*.47)+.54*cos(bankUv.y*1.23+bankUv.x);
 vec2 fissureUV=bankUv*vec2(.106,.078)+vec2(.019*sin(bankUv.y*.66),.004*wav4);
 vec3 fault=texture2D(relief4,fissureUV).rgb;
 vec3 chip=texture2D(relief4,bankUv*vec2(.413,.28)).rgb;
 float track4=1.-smoothstep(.095,.51,abs(abs(margin4-2.25)-.95+.075*wav4+fleck*.18));
 float grit4=smoothstep(3.48,5.37,margin4+.21*wav4+fleck*.98+chip.r*.39);
 #ifdef RIDGE_MUD
 // Aggregate migrates from the wheel paths to ridges and the irregular shoulder.
 vec2 driftUV=bankUv*.244+vec2(.044*sin(bankUv.y*.51),.07*sin(bankUv.x*1.5));
 vec3 stones=texture2D(scree,driftUV).rgb;
 vec3 crumbs=texture2D(scree,driftUV.yx*1.93+.11).rgb;
 float grainHeight=(stones.g-.5)+.53*(crumbs.g-.5);
 float meander=.14*sin(.22*bankUv.y+bankUv.x*.267)+.075*sin(.53*bankUv.y)+.055*(blend-.5);
 float offsetTrack=abs(abs(margin4-2.25)-.95+meander+.12*fleck+.21*grainHeight);
 float wheel=1.-smoothstep(.098,.46,offsetTrack);
 float shoulder=smoothstep(3.32,5.12,margin4+.31*wav4+fleck+grainHeight*.75);
 float berm=(1.-smoothstep(.05,.25,abs(offsetTrack-.49)))*(.39+.61*blend);
 float loose=clamp(.245+.15*blend+.64*shoulder+.32*berm-.29*wheel+.23*grainHeight,0.,1.);
 vec3 compact=albedo.rgb*vec3(1.31,1.106,.89);
 float dust=.73+.44*blend+.75*fleck+1.44*(chip.r-.5)+.74*(fault.r-.5);
 vec3 bankLoam=vec3(.171,.119,.077)*max(.25,dust);
 albedo.rgb=mix(compact,bankLoam,.16+.69*loose);
 albedo.rgb*=1.-wheel*(.22+.14*blend)+.115*berm;
 albedo.rgb*=max(.35,1.+(.26+1.63*loose)*((stones.r-.5)+.61*(crumbs.r-.5))+.36*grainHeight);
 albedo.rgb+=vec3(.31,.288,.241)*smoothstep(.18,.59,grainHeight)*(.13+loose);
 #else
 albedo.rgb*=1.+.43*(chip.r-.5)-.66*fault.g-.096*track4;
 albedo.rgb=mix(albedo.rgb,vec3(.18,.119,.064)*(.47+chip.r+fleck),.61*grit4);
 #endif
 albedo.rgb+=vec3(.27,.223,.154)*chip.b*(.17+1.64*grit4);
 // Read the adjacent turf at the very same metric coordinates, including the bend.
 float bank=abs(bankUv.x);
 #ifdef RIDGE_PASS
 float dryShoulder=smoothstep(4.21,5.74,bank+.17*wav4+pores*.22);
 vec3 shale=texture2D(relief4,bankUv.yx*vec2(.374,.64)+.058*fault.rg).rgb;
 albedo.rgb*=1.+.28*pores-.17*damage*oldPatch;
 albedo.rgb=mix(albedo.rgb,vec3(.216,.157,.102)*max(.29,.67+.54*chip.r+1.67*(shale.r-.5)+fleck),.65*dryShoulder);
 albedo.rgb+=dryShoulder*vec3(.18,.14,.093)*shale.b;
 #endif
 if(bank>4.42){
  #ifdef RIDGE_MUD
   vec3 soil=forestSoil(vergeTex,scree,bankUv*vec2(.184,.164));
  #else
   vec3 soil=texture2D(vergeTex,bankUv*vec2(.184,.164)).rgb;
  #endif
  float pocket=sin(bankUv.y*1.3+bank*3.1)*.09+.13*sin(bankUv.y*.48)+.58*fleck;
  float mask=smoothstep(5.47,7.02,bank+pocket+clamp(soil.g-.11,-.1,.22));
  #ifdef RIDGE_PASS
   mask=mix(mask,1.,smoothstep(6.34,6.94,bank));
   soil*=mix(vec3(.76,.68,.55),vec3(1.21,1.05,.94),smoothstep(.03,.17,texture2D(vergeTex,bankUv*vec2(.184,.164)*2.31+vec2(.17,.05)).g));
  #endif
  #ifdef RIDGE_MUD
   mask=mix(mask,1.,smoothstep(6.5,7.02,bank));
  #endif
  float scuff=smoothstep(4.43,5.26,bank+fleck*.29)*(.47+.48*blend);
  #ifdef RIDGE_MUD
   vec3 tint=mix(vec3(.93,.88,.77),vec3(.74,.69,.61),smoothstep(6.07,7.02,bank));
   albedo.rgb=mix(albedo.rgb,albedo.rgb*vec3(1.22,1.04,.73)+vec3(.028,.016,.004),scuff);
  #else
   vec3 tint=vec3(1.16,1.01,.84);
   albedo.rgb=mix(albedo.rgb,vec3(.184,.142,.087)*(1.+fleck*.64),.47*scuff);
  #endif
  #ifdef RIDGE_MUD
   albedo.rgb=mix(albedo.rgb,soil*tint,mask);
  #else
   albedo.rgb=mix(albedo.rgb,soil*tint,mask*.94);
  #endif
 }
 #endif
 diffuseColor*=albedo;
 `).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
 roughnessFactor=clamp(roughnessFactor+fleck*.42,.16,.97);
 #ifndef RIDGE_RAIN
 roughnessFactor=clamp(roughnessFactor+.14*grit4-.126*track4+.13*fault.g,.27,.99);
 #endif
 #ifdef RIDGE_PASS
 roughnessFactor=clamp(roughnessFactor+pores*.49+.071*oldPatch+.076*damage+.047*laneWeight+.145*(1.-laneWeight)-.124*worn,.465,.96);
 #endif
 #ifdef RIDGE_RAIN
 roughnessFactor=mix(clamp(roughnessFactor+.12*tar-.049*polish-.058*trough,.18,.72),.68+.18*joint,curb);
 #endif
 #ifdef RIDGE_MUD
 roughnessFactor=max(.68,roughnessFactor+.087*loose-.09*wheel-.05*smoothstep(.16,.28,.34-length(albedo.rgb)));
 #endif`);
 if(mud)sh.fragmentShader=sh.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 float stoneHeight=grainHeight*(.038+.13*loose);
 normal=perturbNormalArb(-vViewPosition,normal,vec2(dFdx(stoneHeight),dFdy(stoneHeight)),faceDirection);`);
 if(wet||mud)sh.fragmentShader=sh.fragmentShader.replace('#include <dithering_fragment>',`#include <dithering_fragment>
 #ifndef TONE_MAPPING
  gl_FragColor.a=1.-(1.-smoothstep(.305,.335,lateral))*(1.-smoothstep(.12,.63,roughnessFactor))*.71;
 #endif`);
 if(wet){
 Object.assign(sh.uniforms,{tailPose,tailEnergy,flashEnergy,beams,trafficTail});
 sh.vertexShader='varying vec3 roadWorld;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 roadWorld=(modelMatrix*vec4(transformed,1.)).xyz;`);
 sh.fragmentShader='varying vec3 roadWorld;uniform vec4 tailPose,beams[5];uniform float tailEnergy,flashEnergy,trafficTail[5];\n'+sh.fragmentShader.replace('#include <emissivemap_fragment>' ,`#include <emissivemap_fragment>
 vec2 relative=roadWorld.xz-tailPose.xy;
 float back=-dot(relative,tailPose.zw)-2.02;
 float width=abs(dot(relative,vec2(tailPose.w,-tailPose.z)));
 float head=0.,rear=0.;
 for(int k=0;k<6;k++){
  vec4 lens=tailPose;float rearPower=tailEnergy;
  if(k>0){lens=beams[k-1];rearPower=trafficTail[k-1];if(rearPower<=0.)continue;}
  vec2 at=roadWorld.xz-lens.xy;
  float forwardM=dot(at,lens.zw),along=forwardM-2.26;
  float sideM=abs(dot(at,vec2(lens.w,-lens.z)));
  if(along>0.&&along<39.){
   float cone=(sideM-.70-.017*along)/(.42+.177*along);
   float centre=exp(-cone*cone*1.24),spill=exp(-cone*cone*.37);
   float reach=k==0?39.:24.;
   head+=smoothstep(.0,3.6,along)*(1.-smoothstep(6.,reach,along))*(.72*centre+.28*spill)*(k==0?.374:.184)/(1.+.0028*along*along);
  }
  float trail=-forwardM-2.015;
  if(trail>0.&&trail<6.7&&sideM<3.){
   float band=(sideM-.766+.092*fleck)/(.22+.11*trail);
   float lobes=.68*exp(-band*band)+.32*exp(-.23*band*band);
   rear+=lobes*smoothstep(.0,.48,trail)*exp(-trail*.69)*rearPower;
  }
 }
 totalEmissiveRadiance+=vec3(.81,.91,1.)*(head/(1.+head*.75))*(.87+fleck*.46);
 totalEmissiveRadiance+=vec3(1.,.019,.007)*rear*(.94+fleck*.68)*(.92-.47*roughnessFactor);
 if(flashEnergy>0.&&back>0.){
  float streakFire=exp(-pow(abs(width-.64+.1*fleck)/(.14+.124*back),2.))*smoothstep(.01,.57,back)*exp(-abs(back-.74)*1.47);
  totalEmissiveRadiance+=vec3(3.2,.78,.081)*flashEnergy*streakFire*(.79+fleck)*max(0.,1.-roughnessFactor);
 }
 float lane=dx*1.5625;float s=st.y*1.896;float grit=albedo.r+fleck*.43;
 float streak=pow(max(.0,1.-abs(abs(lane)-.315+sin(s*3.)*.057+grit*.46)*5.),3.);
 float stripe=abs(fract(s*.84375+grit*.32)-.5);
 float echo=pow(max(0.,1.-abs(abs(lane)-.39+grit*.48)*9.),2.)*(.23+.56*smoothstep(.07,.48,stripe));
 totalEmissiveRadiance+=(1.-smoothstep(.3,.345,lateral))*max(.08,.68+fleck*2.4)*(
 mix(vec3(.009,.149,.31),vec3(.35,.012,.136),step(.0,lane))*streak*(.6+.42*sin(s*4.+lane))+
 mix(vec3(.83,.012,.28),vec3(.008,.36,.78),step(.0,lane))*echo*.55);`);}
 };
 if(wet)m.defines.RIDGE_RAIN=1;if(mud)m.defines.RIDGE_MUD=1;return m;
}

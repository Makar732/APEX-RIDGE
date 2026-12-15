import {passMap,passProject} from './alpine.js';
import * as T from 'three';
import {CSM} from 'three/addons/csm/CSM.js';
import {FullScreenQuad} from 'three/addons/postprocessing/Pass.js';
import {october,sunMap,sunCode} from './sunbreak.js';
import {sunDir} from './world.js';
export function optics(renderer,scene,camera,sun){
 const uni={projRay:{value:new T.Matrix4()},isPass:{value:0},shaft:passMap,eyeWorld:{value:camera.position},solarAtlas:sunMap,colorTex:{value:null},depthTex:{value:null},sunUV:{value:new T.Vector2()},size:{value:new T.Vector2()},night:{value:0},forest:{value:0},flow:{value:0},speed:{value:0},height:{value:0},invProj:{value:new T.Matrix4()},sunEffect:{value:0},hi:{value:0}};
 const screen=new FullScreenQuad(new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:uni,vertexShader:`varying vec2 tc;void main(){tc=uv;gl_Position=vec4(position.xy,0.,1.);}`,fragmentShader:`
 ${sunCode}
 ${passProject}
 uniform sampler2D shaft;uniform float isPass;
 uniform vec3 eyeWorld; varying vec2 tc;uniform sampler2D colorTex,depthTex;uniform vec2 sunUV,size;uniform float flow,speed,night,forest,sunEffect,hi,height;uniform mat4 invProj,projRay;
 float dep(vec2 uv){return .065/max(.000045,1.-texture2D(depthTex,uv).r*.99995517);}
 void main(){
 vec4 pixel=texture2D(colorTex,tc);vec3 col=pixel.rgb;float d=dep(tc);vec2 q=tc-.5;
 vec4 ray=invProj*vec4(tc*2.-1.,1.,1.);
 vec3 surfacePoint=ray.xyz*d;
 vec3 dx=dFdx(surfacePoint),dy=dFdy(surfacePoint);
 vec3 normalEye=cross(dx,dy);normalEye/=max(length(normalEye),.000001);
 // Alpha carries a wet-surface weight in the opaque HDR pass only. Reflected
 // samples are never written into the input buffer (no temporal feedback).
 if(pixel.a<.965&&d<56.&&normalEye.y>.68&&forest+night>.5){
  float ripple=sin(17.*surfacePoint.x+eyeWorld.x*17.+sin((eyeWorld.z+surfacePoint.z)*42.));
  vec3 n=normalize(mix(normalEye,vec3(0.,1.,0.),forest*.68)+vec3(.004*ripple,0.,.003*ripple));
  vec3 direction=reflect(normalize(ray.xyz),n);
  float fresnel=pow(1.-clamp(dot(-normalize(ray.xyz),n),0.,1.),3.);
  float travel=.17,previous=.1;vec2 hit=tc;float confidence=0.;
  for(int t=0;t<16;t++){
   if(hi<.5&&t==10)break;
   travel=travel*(hi>.5?1.29:1.51)+.16;
   vec4 clip=projRay*vec4(surfacePoint+direction*travel,1.);
   vec2 at=clip.xy/clip.w*.5+.5;
   if(clip.w<.1||any(lessThan(at,vec2(.005)))||any(greaterThan(at,vec2(.995))))break;
   float z=dep(at),gap=clip.w-z;
   if(gap>0.){
    if(gap<.32+travel*.54){
     for(int h=0;h<3;h++){
      float mid=(previous+travel)*.5;vec4 ref=projRay*vec4(surfacePoint+direction*mid,1.);
      vec2 coord=ref.xy/ref.w*.5+.5;
      if(ref.w>dep(coord)){travel=mid;at=coord;}else previous=mid;
     }
     hit=at;confidence=smoothstep(.0,.11,.5-max(abs(at.x-.5),abs(at.y-.5)))*smoothstep(.006,.043,distance(at,tc));
    }break;
   }previous=travel;
  }
  vec3 mirror=texture2D(colorTex,hit).rgb;
  vec2 blur=vec2(1.75,1.47)/size;
  mirror=.52*mirror+.24*(texture2D(colorTex,hit-blur).rgb+texture2D(colorTex,hit+blur).rgb);
  float amount=confidence*(1.-pixel.a)*(.26+.69*fresnel)*(1.-smoothstep(30.,56.,d));
  col=mix(col,min(mirror,vec3(2.5)),amount);
 }
 float ao=0.;vec3 halo=vec3(0);float occ=0.,discOpen=0.;
 vec2 dir=vec2(1.,0.);
 // Sample a bounded metric radius. Reject coplanar samples on banked roads.
 float r=clamp(size.y*.27/d,2.,24.);
 float count=hi>.5?12.:6.;
 for(int i=0;i<12;i++){
   float f=(float(i)+.5)/12.;dir=mat2(-.737,-.675,.675,-.737)*dir;
   if(float(i)<count){
    f=(float(i)+.5)/count;
    if(d<53.){
     vec2 tap=tc+dir*(r*sqrt(f))/size;float tz=dep(tap);
     vec3 offset=(invProj*vec4(tap*2.-1.,1.,1.)).xyz*tz-surfacePoint;
     float dist=length(offset);
     float above=dot(offset,normalEye)-.011-.00046*d;
     ao+=clamp(above/max(.032,dist)-.08,0.,1.)*(1.-smoothstep(.16,.82,dist));
    }
    vec3 a=texture2D(colorTex,tc+dir*f*f*size.y*.028/size).rgb;
    float lum=dot(a,vec3(.24,.68,.08));
    halo+=min(a,vec3(5.))*smoothstep(.65,1.74,lum)*(1.-f);
   }
   if(sunEffect>.0){
    // Share the existing 12 depth reads between the ray and the solar disc.
    if(i<7)occ+=smoothstep(78.,188.,dep(mix(tc,sunUV,(float(i)+.5)*(.87/7.))));
    else discOpen+=.2*smoothstep(135.,360.,dep(sunUV+dir*(size.y*.009)/size));
   }
 }
 col*=1.-min(.275,.88*ao/count)*(1.-smoothstep(28.,53.,d));
 col+=min(halo/count,vec3(1.77))*(.095+.044*night);
 // One four-tap exposure, with D2 weights at zero flow. Depth attenuates skyline.
 if((speed>.01||flow>.001)&&dot(q,q)>.018){
  float radius=length(q);
  float shutter=speed*smoothstep(.226,.6,radius)*smoothstep(1.8,4.,d);
  float span=.016*shutter,weight=.48*shutter;
  if(flow>.001){
   float side=abs(q.x)*min(1.,size.x/size.y);
   float edge=smoothstep(.135,.51,length(vec2(side,q.y*.83)));
   float nearField=1.-smoothstep(12.,64.,d);
   // Soft central exclusion scaled in screen heights, also on portrait displays.
   float across=abs(q.x)*size.x/size.y;
   float clearCar=max(smoothstep(.28,.43,across),smoothstep(.0,.16,q.y));
   clearCar=max(clearCar,smoothstep(.31,.46,-q.y));
   float streak=edge*flow*clearCar*smoothstep(1.6,4.,d);
   float protect=mix(1.,clearCar,smoothstep(.0,.14,flow));
   span=max(span*protect,streak*(.012+.026*nearField));
   weight=max(weight*protect,streak*(.48+.31*nearField));
  }
  if(weight>0.){
   // Merge neighbouring taps at shorter exposures (same centroid).
   float split=1.-smoothstep(.45,.62,flow);
   if(flow<.001)split=0.;
   vec2 stride=q*span;
   vec3 exposure;
   if(flow<=.45&&speed<=.01){
    exposure=.5*(texture2D(colorTex,tc-stride*.375).rgb+texture2D(colorTex,tc-stride*.875).rgb);
   }else{
    float shift=.125*split;
    exposure=.25*(texture2D(colorTex,tc-stride*(.25+shift)).rgb+texture2D(colorTex,tc-stride*(.5-shift)).rgb+
                  texture2D(colorTex,tc-stride*(.75+shift)).rgb+texture2D(colorTex,tc-stride*(1.-shift)).rgb);
   }
   col=mix(col,exposure,weight);
  }
 }
 float altitude=ray.y*d+height;
 if(forest>.5){
  // Integrate scattering only up to the visible surface. Mip 2 softens the penumbra.
  float range=min(d,58.);float sum=0.;float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005838))));
  float taps=hi>.5?12.:8.;
  for(int i=0;i<12;i++){
   if(float(i)>=taps)break;
   float z=(float(i)+.34+.32*jitter)*range/taps;vec3 pos=eyeWorld+ray.xyz*z;
   float exposure=textureLod(solarAtlas,sunlightUV(pos),1.97+.036*z).r;
   sum+=exposure*(.26+.74*exposure)*(1.-smoothstep(7.,17.,pos.y));
  }
  float scatter=sum*range*.0096/taps*(.72+.82*max(0.,dot(normalize(ray.xyz),normalize(vec3(-1.586,1.,-.808)))));
  float veil=(1.-exp(-max(0.,d-9.)*.0052))*(1.-smoothstep(67.,230.,d));
  col=mix(col,vec3(.335,.391,.399),veil*.48);
  col+=vec3(1.,.793,.47)*scatter;
 }
 if(isPass>.5){
  float lit=0.,reach=min(68.,d),phase=pow(max(0.,dot(normalize(ray.xyz),vec3(-.822,.196,.534))),5.);
  {
   float steps=hi>.5?10.:5.;
   for(int j=0;j<10;j++){
    if(float(j)>=steps)break;
    vec3 pos=eyeWorld+ray.xyz*(float(j)+.5)*reach/steps;
    float beam=textureLod(shaft,passUV(pos),hi>.5?1.64:2.3).r;
    float density=exp(-.046*max(0.,pos.y-3.));
    lit+=beam*beam*(.25+.75*density);
   }
   col+=vec3(1.,.62,.28)*(lit/steps)*reach*.00185*(.13+phase*3.35);
  }
  float worldY=eyeWorld.y+altitude;
  float valley=1.-smoothstep(-8.,46.,worldY);
  float air=(1.-exp(-max(0.,d-25.)*.006))*(.46+valley)*(1.-smoothstep(460.,1030.,d));
  col=mix(col,mix(vec3(.30,.34,.405),vec3(1.28,.57,.234),sqrt(phase)),air*.254);
  if(sunEffect>0.){
   vec2 aspectFix=vec2(size.x/size.y,1.);
   vec2 radial=(tc-sunUV)*aspectFix;
   float offAxis=length((sunUV-.5)*aspectFix);
   float openSun=discOpen*sunEffect;
   float veil=exp(-dot(radial,radial)*18.);
   vec2 ghost=(q+.43*(sunUV-.5))*aspectFix;
   float lens=exp(-dot(ghost,ghost)*206.);
   float adapt=openSun*(1.-smoothstep(.13,.72,offAxis));
   col*=1.-adapt*.083*smoothstep(.21,1.42,dot(col,vec3(.24,.69,.07)));
   col+=vec3(1.,.61,.27)*phase*(occ/7.)*.112*sunEffect*(.31+.69*discOpen);
   col+=openSun*(vec3(.135,.077,.034)*veil+vec3(.009,.024,.021)*lens*smoothstep(.08,.3,offAxis));
  }
  float l=dot(col,vec3(.24,.69,.07));
  col=mix(vec3(l),col,.919)*mix(vec3(.94,.99,1.06),vec3(1.045,1.01,.979),smoothstep(.04,.36,l));
  col*=1.025-.126*dot(q,q);
 }else{
 float mist=(1.-smoothstep(-6.,13.,altitude))*smoothstep(15.,125.,d)*(1.-smoothstep(145.,400.,d));
 col=mix(col,mix(vec3(.75,.48,.26),vec3(.045,.055,.145),night),mist*.19*(1.-.93*forest));

 col*=mix(vec3(1.025,.999,.976),vec3(.89,.95,1.16),night);col*=mix(vec3(1.),vec3(.86,.85,.78),forest);
 col*=1.055-dot(q,q)*.36;}gl_FragColor=vec4(col,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`}));
 let target,csm,quality=-1;const lastProjection=new T.Matrix4();const hooked=new Map(),size=new T.Vector2();
 // CSM owns uniforms that are referenced by the live WebGL program. Keep the
 // same cascades across selections, unregister only materials being discarded.
 function releaseMaterial(event){
   const m=event.target, original=hooked.get(m);
   if(!original)return;
   m.removeEventListener('dispose',releaseMaterial);
   hooked.delete(m);
   csm.shaders.delete(m);
   m.onBeforeCompile=original.hook;
   m.customProgramCacheKey=original.key;
   delete m.defines.USE_CSM;
   delete m.defines.CSM_CASCADES;
   delete m.defines.CSM_FADE;
   m.needsUpdate=true;
 }
 function clearCascades(){
   if(!csm)return;
   // Changing quality: invalidate every cached program that referenced the
   // old uniform table. Three will recompile these materials on next use.
   for(const m of [...hooked.keys()])releaseMaterial({target:m});
   for(const l of csm.lights)l.shadow.dispose();
   csm.remove();csm.dispose();csm=null;
   scene.add(sun,sun.target);
 }
 function resize(q){quality=q;renderer.getDrawingBufferSize(size);target?.dispose();target=null;uni.colorTex.value=uni.depthTex.value=null;
 if(q&&renderer.extensions.has('EXT_color_buffer_float')){
 const gl=renderer.getContext(),limit=q===2?4:2;
 const supported=gl.getInternalformatParameter(gl.RENDERBUFFER,gl.RGBA16F,gl.SAMPLES);
 const samples=Array.from(supported??[]).find(n=>n<=limit)??(supported?.includes(4)?4:0);
 target=new T.WebGLRenderTarget(size.x,size.y,{type:T.HalfFloatType,depthTexture:new T.DepthTexture(size.x,size.y),samples});uni.colorTex.value=target.texture;uni.depthTex.value=target.depthTexture;uni.size.value.copy(size);uni.hi.value=q===2?1:0}
 if(q!==2)clearCascades();else if(!csm){scene.remove(sun,sun.target);csm=new CSM({camera,parent:scene,cascades:2,maxFar:108,shadowMapSize:Math.min(2048,renderer.capabilities.maxTextureSize),lightDirection:sunDir.clone().negate(),lightMargin:65,lightFar:228,shadowBias:-.000143});csm.fade=true;csm.updateFrustums();lastProjection.copy(camera.projectionMatrix);}
 }
 function draw(zone,vel,flow=0){camera.updateMatrixWorld();if(csm){
 csm.lightDirection.copy(zone===1?october:sunDir).negate();
 scene.traverse(o=>{let m=o.material;if(!(m?.isMeshStandardMaterial||m?.isMeshLambertMaterial||m?.isMeshPhongMaterial)||hooked.has(m))return;const hook=m.onBeforeCompile,key=m.customProgramCacheKey;hooked.set(m,{hook,key});m.addEventListener('dispose',releaseMaterial);csm.setupMaterial(m);const casc=m.onBeforeCompile;m.onBeforeCompile=function(sh,r){hook.call(m,sh,r);casc(sh,r)};m.customProgramCacheKey=()=>hook.toString()+'cs';m.needsUpdate=true});
 for(let l of csm.lights){l.color.copy(sun.color);l.intensity=sun.intensity;l.shadow.normalBias=zone===0?.032:.046}if(!lastProjection.equals(camera.projectionMatrix)){lastProjection.copy(camera.projectionMatrix);csm.updateFrustums()}csm.update()}
 if(!target){renderer.render(scene,camera);return}
 let p=sunDir.clone().multiplyScalar(450).add(camera.position).project(camera);uni.sunUV.value.set(p.x*.5+.5,p.y*.5+.5);uni.sunEffect.value=zone===0&&p.z<1?1-T.MathUtils.smoothstep(Math.max(Math.abs(p.x),Math.abs(p.y)),.71,1.):0;
 uni.isPass.value=zone===0?1:0;uni.night.value=zone===2?1:0;uni.forest.value=zone===1?1:0;uni.invProj.value.extractRotation(camera.matrixWorld).multiply(camera.projectionMatrixInverse);uni.projRay.value.copy(uni.invProj.value).invert();uni.height.value=0;uni.flow.value=flow*(quality===2?1:.85);uni.speed.value=Math.min(1,Math.max(0,(vel-29)/19))*(quality===2?1:.76);
 renderer.setRenderTarget(target);renderer.render(scene,camera);renderer.setRenderTarget(null);screen.render(renderer)
 }
 return {draw,resize}
}

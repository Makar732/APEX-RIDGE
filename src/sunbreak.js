import {field,fieldBox,irradianceGLSL} from './irradiance.js';
import * as T from 'three';
import {photo} from './surfaces.js';
import {random} from './kit.js';
import {route,road,point,delta,puddle,ford} from './routes.js';
// Projection used by the offline canopy bake: 352 x 480 m in the plane of y=0.
export const october=new T.Vector3(-1.5859916,1,-.8081031).normalize();
export const sunMap={value:null},soilMap={value:null},breeze={value:0};
export const forestProject=`vec2 sunlightUV(vec3 p){return (p.xz+p.y*vec2(1.5859916,.8081031)+vec2(106.,206.))/vec2(352.,480.);}
`;
export const sunCode=`uniform sampler2D solarAtlas;
${forestProject}
float aperture(vec3 p){return texture2D(solarAtlas,sunlightUV(p)).r;}`;
// Only forest objects use these hooks. Keep the original wind and material shaders.
export function dapple(m,kind=0){
 if(!m||m.userData.sunbreak)return;m.userData.sunbreak=true;
 m.defines={...m.defines,SUN_KIND:kind};const previous=m.onBeforeCompile;
 m.onBeforeCompile=function(sh,renderer){previous.call(m,sh,renderer);
 Object.assign(sh.uniforms,{localSky:field,fieldBox,solarAtlas:sunMap,soilAtlas:soilMap,windPhase:breeze});
 sh.vertexShader='varying vec3 forestP;varying float crownH; uniform float windPhase;\n'+sh.vertexShader.replace('#include <project_vertex>',`
   crownH=position.y;
   #ifdef USE_INSTANCING
   #if SUN_KIND == 2
   float gust=sin(instanceMatrix[3].x*.33+windPhase*1.4)+.38*sin(instanceMatrix[3].z*.66+windPhase*2.1);
   transformed.x+=gust*.012*position.y*position.y;
   transformed.z+=.003*sin(windPhase*2.5+position.y*17.)*position.x;
   #endif
   forestP=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
   #else
   forestP=(modelMatrix*vec4(transformed,1.)).xyz;
   #endif
   #include <project_vertex>`);
 sh.fragmentShader=irradianceGLSL+'\nvarying vec3 forestP;varying float crownH;uniform sampler2D soilAtlas;\n'+sunCode+'\n'+sh.fragmentShader.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
   float skySample=texture2D(solarAtlas,sunlightUV(forestP),-.18).r;
   float directSky=smoothstep(.048,.94,skySample);
   #if SUN_KIND == 1
    // Penumbra widens as projected footprints shrink on the far carriageway.
    float wideSky=textureLod(solarAtlas,sunlightUV(forestP),2.65).r;
    directSky=mix(directSky,wideSky,.42*smoothstep(24.,71.,distance(cameraPosition,forestP)));
   #endif
   reflectedLight.directDiffuse*=.09+.91*directSky;
   reflectedLight.directSpecular*=.04+.96*directSky;
   vec3 forestN=inverseTransformDirection(normal,viewMatrix);
   float floorLight=textureLod(solarAtlas,sunlightUV(forestP),4.).r;
   reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.14,.13,.05)*(.52-.48*forestN.y)*(.22+.78*floorLight);
   reflectedLight.indirectSpecular*=.64+.36*floorLight;`).replace('#include <opaque_fragment>',`
   float beam=texture2D(solarAtlas,sunlightUV(forestP),.29).r;
   vec2 airLocal=openness(forestP);
   float ambient=texture2D(soilAtlas,(forestP.xz+vec2(106.,206.))/vec2(352.,480.)).r;
   #if SUN_KIND == 1
    // Gravel: keep wet reflections and tyre marks, illuminate the diffuse component.
    outgoingLight*=mix(vec3(.74,.85,.91),vec3(1.02,1.035,1.04),airLocal.g)*(.57+.43*ambient)*(.54+.46*airLocal.r);
    outgoingLight+=diffuseColor.rgb*vec3(.24,.18,.09)*beam*beam;
   #elif SUN_KIND == 2
    // Needles and leaves catch a warm rim, especially towards the crown.
    vec3 eyeDir=normalize(forestP-cameraPosition);
    float transmission=pow(max(0.,dot(eyeDir,normalize(vec3(-1.586,1.,-.808)))),3.);
    float tips=smoothstep(.42,.92,crownH);
    outgoingLight*=vec3(.86,1.025,.91)+vec3(1.21,1.05,.53)*beam+vec3(.44,.46,.23)*tips;
    outgoingLight+=diffuseColor.rgb*vec3(2.38,1.94,.77)*transmission*(.18+beam+tips)*(.5+.5*airLocal.g);
   #elif SUN_KIND == 4
    float soft=smoothstep(.0,.66,crownH);
    outgoingLight*=mix(.49,1.16,ambient)*(.78+.22*soft);
    outgoingLight+=diffuseColor.rgb*(vec3(.56,.63,.39)+beam*vec3(1.45,1.39,.68))*(.53+.47*soft);
    vec3 viewLeaf=normalize(forestP-cameraPosition);
    float scatter=pow(max(0.,dot(viewLeaf,normalize(vec3(-1.586,1.,-.808)))),3.);
    outgoingLight+=diffuseColor.rgb*vec3(1.55,1.36,.51)*soft*scatter*(.25+beam);
   #elif SUN_KIND == 3
    float foot=mix(.31,1.,smoothstep(.01,.15,crownH));
    outgoingLight*=foot*vec3(.92,.98,1.)*mix(.71,1.,airLocal.g);
    outgoingLight+=diffuseColor.rgb*vec3(.81,.59,.28)*aperture(forestP+vec3(-.19,.08,-.15))*foot;
   #else
    outgoingLight*=mix(.44,.98,ambient)*mix(.72,1.,airLocal.r)*vec3(.93,.98,.91);
    outgoingLight+=diffuseColor.rgb*(vec3(.27,.223,.124)*beam+vec3(.069,.071,.063)*airLocal.g);
   #endif
   #include <opaque_fragment>`);
 };return m;
}
// World-fixed particle seeds. Depth testing clips them against trees, cars and banks.
export function forestAir(root){
 if(!sunMap.value){sunMap.value=photo('canopyBeam',false,true);soilMap.value=photo('floorAO',false,true)}
 const rng=random(48115),count=22000,capacity=0,base=new Float32Array((capacity+count)*3),state=new Float32Array((capacity+count)*3);
 for(let i=capacity;i<count+capacity;i++){
  const p=point(rng()*route.length,24*rng()-12,.18+8*rng()**1.55);p.toArray(base,3*i);
  state.set([rng()*64,.3+.7*rng(),0],i*3);
 }
 const geo=new T.BufferGeometry(),attr=new T.BufferAttribute(base,3),values=new T.BufferAttribute(state,3);
 geo.setAttribute('position',attr);geo.setAttribute('seed',values);
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
 uniforms:{solarAtlas:sunMap,windPhase:breeze},vertexShader:`${sunCode}
 attribute vec3 seed;uniform float windPhase;varying float gain;varying float smoke;
 void main(){
 vec3 p=position;float phase=seed.x;float t=windPhase;smoke=seed.z;
 float age=t-phase;
 if(smoke>.5){p+=vec3(.61*age,.38*age+.27*age*seed.y,.24*age*sin(phase*6.));}
 else p+=vec3(.55*sin(t*.73+phase)+.18*cos(t*1.5+phase*3.),.23*cos(phase+t*.82)+.11*sin(t*1.91+phase),.52*sin(t*.42+phase*9.));
 vec4 mv=modelViewMatrix*vec4(p,1.);float d=-mv.z;gl_Position=projectionMatrix*mv;
 if(d<.45||d>46.||seed.y==0.){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;gain=0.;return;}
 float light=aperture(p);float fade=smoothstep(.65,3.,d)*(1.-smoothstep(18.,44.,d));
 if(smoke>.5){gl_PointSize=clamp((.29+age*1.52)*510./d,2.,164.);gain=(.024+.099*light)*seed.y*fade*(1.-smoothstep(.07,1.37,age))*smoothstep(0.,.12,age);}
 else{gl_PointSize=clamp(1.32+23.*seed.y/d,1.28,4.8);gain=(.046+1.39*light)*fade*seed.y*(.66+.32*sin(phase+t*1.7));}
 }`,fragmentShader:`varying float gain;varying float smoke;void main(){vec2 q=gl_PointCoord*2.-1.;float a=max(0.,1.-dot(q,q));
 gl_FragColor=vec4(mix(vec3(1.,.77,.39),vec3(.84,.59,.35),smoke),gain*a*a);}`});
 const motes=new T.Points(geo,mat);motes.frustumCulled=false;motes.renderOrder=5;root.add(motes);
 return (s,q,t)=>{breeze.value=t;geo.setDrawRange(0,q?count:5100)};
}

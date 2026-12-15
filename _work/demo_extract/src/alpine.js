import {route} from './routes.js';
import {field,fieldBox,irradianceGLSL} from './irradiance.js';
import * as T from 'three';
import {photo} from './surfaces.js';
// Orthographic ray transmission in the plane y=0, with a separate forest-floor AO bake.
export const passMap={value:null},under={value:null};
export const passProject=`vec2 passUV(vec3 p){return (p.xz+p.y*vec2(4.19,-2.725)+vec2(152.,310.))/vec2(640.,704.);}`;
export function lightPass(m,soil=0){
 if(!m||m.userData.passLight)return m;
 if(!passMap.value){passMap.value=photo('lowSun',false,true);under.value=photo('pineShade',false,true)}
 m.userData.passLight=true;m.defines={...m.defines,ALPINE_SOIL:soil};const previous=m.onBeforeCompile;
 const [entry,exit]=route.tunnel;
 m.onBeforeCompile=function(sh,r){previous.call(this,sh,r);Object.assign(sh.uniforms,{localSky:field,fieldBox,slit:passMap,roots:under});
 sh.vertexShader='varying vec3 ridgePoint;\n'+sh.vertexShader.replace('#include <project_vertex>',`
 #ifdef USE_INSTANCING
 ridgePoint=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
 #else
 ridgePoint=(modelMatrix*vec4(transformed,1.)).xyz;
 #endif
 #include <project_vertex>`);
 sh.fragmentShader=irradianceGLSL+'\nvarying vec3 ridgePoint;uniform sampler2D slit,roots;\n'+passProject+'\n'+sh.fragmentShader.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
 vec2 localAir=openness(ridgePoint);
 float amber=texture2D(slit,passUV(ridgePoint),.37).r;
 amber=smoothstep(.025,.98,amber);
 float shade=texture2D(roots,(ridgePoint.xz+vec2(152.,310.))/vec2(640.,704.)).r;
 reflectedLight.directDiffuse*=.08+.92*amber;
 reflectedLight.directSpecular*=.09+.91*amber;
 reflectedLight.indirectDiffuse*=mix(.39,1.,shade)*mix(vec3(.76,.89,1.09),vec3(1.055,1.01,.92),amber);
 // Ground bounce: warm fill on occluded slopes, attenuated at the roots.
 vec3 slopeN=inverseTransformDirection(normal,viewMatrix);
 float facing=dot(slopeN,vec3(-.822,.196,.534));
 float groundView=.5-.46*slopeN.y;
 float nearby=textureLod(slit,passUV(ridgePoint),4.4).r;
 float bounce=(.22+.78*nearby)*(.25+.75*shade)*(.5+.5*localAir.g)*groundView*(1.-.62*max(0.,facing));
 reflectedLight.indirectDiffuse*=mix(vec3(.66,.77,.82),vec3(1.09,1.07,1.),localAir.g);
 reflectedLight.indirectSpecular*=mix(.42,1.,localAir.g)*(.65+.35*nearby);
 #ifdef USE_INSTANCING
  reflectedLight.indirectDiffuse*=mix(.71,1.02,smoothstep(-.06,.8,slopeN.y));
 #endif
 #ifndef USE_INSTANCING
  reflectedLight.indirectDiffuse*=.47+.53*localAir.r;
  reflectedLight.directDiffuse*=.66+.34*localAir.r;
 #endif
 reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.32,.184,.084)*bounce;
 #if ALPINE_SOIL==1
  reflectedLight.indirectDiffuse*=1.-.22*smoothstep(4.55,5.8,abs(vMapUv.x-.5)*16.);
 #endif`);
 if(soil){
  sh.vertexShader='attribute float station; varying float metres;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   metres=station;`);
  sh.fragmentShader='\nvarying float metres;\n'+sh.fragmentShader.replace('#include <aomap_fragment>',`#include <aomap_fragment>
   float chain=metres-${entry}.;
   float shelter=smoothstep(-2.8,5.,min(chain,${exit}.-metres));
   float pool=pow(.5+.5*cos((chain-1.56)*1.570796),1.65);
   reflectedLight.directDiffuse*=1.-.97*shelter;
   reflectedLight.directSpecular*=1.-.99*shelter;
   reflectedLight.indirectDiffuse*=1.-.56*shelter;
   reflectedLight.indirectSpecular*=1.-.88*shelter;
   totalEmissiveRadiance+=diffuseColor.rgb*shelter*(.39+.26*pool)*vec3(.97,.88,.73);`);
 }
 };return m;
}

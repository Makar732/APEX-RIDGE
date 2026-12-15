import * as T from 'three';
import {field,fieldBox,crowns} from './irradiance.js';
import {passMap,passProject} from './alpine.js';
import {sunMap,forestProject} from './sunbreak.js';
// The player survives world swaps. Bind live uniforms, not zone-specific textures.
const skyState={value:new T.Vector4(-1,0,0,0)},transmission={value:null};
export function setDaylight(zone,quality,cover){
 skyState.value.set(zone,quality,cover,0);
 transmission.value=zone===1?sunMap.value:passMap.value;
}
export function finishBody(model,rival=false){
 const seen=new Set();
 model.traverse(o=>{
  // Cull rivals as complete assemblies. Individual damaged panels and raised
  // optics can leave their original local bounds during animation.
  if(o.isMesh)o.frustumCulled=false;
  const m=o.material;
  if(m?.name==='Headlight'){m.color.setRGB(3.65,4.02,4.41);return}
  if(m?.name==='Brakelight'){m.roughness=.26;m.metalness=.13;m.emissive.setRGB(1,.012,.003)}
  if(!m?.isMeshStandardMaterial||seen.has(m))return;seen.add(m);
  const lacquer=m.isMeshPhysicalMaterial,windowPane=!!m.transparent;
  if(windowPane){m.forceSinglePass=true;o.renderOrder=2}
  if(m.name==='Sidewall'){m.roughness=.84;m.metalness=0}
  if(lacquer){
   m.roughness=windowPane?.078:.251;m.metalness=windowPane?.045:.34;
   m.clearcoatRoughness=windowPane?.081:.126;m.ior=windowPane?1.52:1.49;
   m.envMapIntensity=windowPane?1.19:1.43;
  }
  // Damage shaders have already been installed on individual cloned panels.
  const before=m.onBeforeCompile;
  m.defines={...m.defines,COACH_LIGHT:1,LOCAL_COAT:!rival&&lacquer?1:0,COACH_WEAR:!!o.geometry.attributes.abrasion?1:0};
  m.onBeforeCompile=function(sh,r){
   before.call(this,sh,r);
   Object.assign(sh.uniforms,{skyState,transmission,skyField:field,canopyVolume:crowns,fieldBox});
   sh.vertexShader='varying vec3 coachPos;\n'+sh.vertexShader.replace('#include <project_vertex>',`coachPos=(modelMatrix*vec4(transformed,1.)).xyz;
    #include <project_vertex>`);
   sh.fragmentShader=`varying vec3 coachPos; uniform vec4 skyState,fieldBox;
    uniform sampler2D transmission,skyField,canopyVolume;
    ${passProject}
    ${forestProject}
    // Intersect a height envelope of the planted crowns, not a screen copy.
    float crownMask(vec3 origin,vec3 ray){
     float blocked=0.;float travel=1.35;
     for(int j=0;j<11;j++){
      if(j==8&&skyState.y<1.5)break;
      travel=travel*1.15+1.05;
      vec3 p=origin+ray*travel;
      vec3 b=textureLod(canopyVolume,(p.xz-fieldBox.xy)*fieldBox.zw,0.).rgb;
      vec2 span=b.rg*128.-48.;
      float hit=smoothstep(-.7,.35,min(p.y-span.x,span.y-p.y));
      blocked=max(blocked,hit*smoothstep(.05,.68,b.b)*(1.-smoothstep(22.,43.,travel)));
     }return blocked;
    }\n`+sh.fragmentShader.replace('#include <lights_physical_fragment>',`#include <lights_physical_fragment>
    #if COACH_WEAR == 1 && defined(USE_CLEARCOAT)
     float soilLevel=clamp(wear+grime*(1.-smoothstep(.16,.94,sheet.y)),0.,1.);
     material.clearcoat*=1.-.84*soilLevel;
     material.clearcoatRoughness=min(.88,material.clearcoatRoughness+.47*soilLevel);
    #endif`).replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
    if(skyState.x>=0. && skyState.x<1.5){
     bool alpineZone=skyState.x<.5;
     vec2 coords=alpineZone?passUV(coachPos):sunlightUV(coachPos);
     float sunlight=smoothstep(.032,.94,texture2D(transmission,coords,.38).r)*(1.-skyState.z);
     float skyView=texture2D(skyField,(coachPos.xz-fieldBox.xy)*fieldBox.zw).g;
     float k=.055+.945*sunlight;
     reflectedLight.directDiffuse*=k;reflectedLight.directSpecular*=k;
     vec3 wn=inverseTransformDirection(normal,viewMatrix);
     float upFacing=clamp(.5+.5*wn.y,0.,1.);
     reflectedLight.indirectDiffuse*=mix(vec3(.52,.63,.78),vec3(1.06,1.04,1.),skyView)*(.68+.32*upFacing);
     reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.136,.081,.036)*(1.-upFacing)*(.21+.79*sunlight);
     #ifdef USE_CLEARCOAT
      clearcoatSpecularDirect*=k;
      // Roll off grazing-angle peaks without desaturating the paint.
      float specY=dot(reflectedLight.directSpecular+clearcoatSpecularDirect,vec3(.25,.66,.09));
      float roll=1./(1.+.05*max(0.,specY-1.6));
      clearcoatSpecularDirect*=roll;reflectedLight.directSpecular*=roll;
      float localMask=1.-skyView;
      #if LOCAL_COAT == 1
       vec3 ray=reflect(normalize(coachPos-cameraPosition),inverseTransformDirection(clearcoatNormal,viewMatrix));
       if(skyState.y>.5){
        float cover=crownMask(coachPos,ray);
        // Break up the coarse height envelope with the same canopy transmission as the ground.
        vec3 samplePoint=coachPos+ray*clamp((alpineZone?7.:10.)/max(.14,ray.y),6.,24.);
        vec2 maskUV=alpineZone?passUV(samplePoint):sunlightUV(samplePoint);
        float gap=texture2D(transmission,maskUV,.48).r;
        localMask=mix(localMask,cover*(1.-.48*gap),.93);
        float skyRay=smoothstep(.065,.49,ray.y)*(1.-skyState.z);
        vec3 skyLobe=mix(vec3(.206,.28,.372),vec3(.71,.77,.79),gap);
        clearcoatSpecularIndirect+=skyRay*skyLobe*(1.-.86*localMask)*(.045+.078*upFacing);
       }
       localMask=max(localMask,1.-smoothstep(-.27,.045,ray.y));
      #endif
      vec3 radiance=mix(vec3(1.19,1.21,1.26),vec3(.211,.244,.241),localMask);
      radiance*=1.-.68*skyState.z;
      clearcoatSpecularIndirect*=radiance;
      reflectedLight.indirectSpecular*=mix(vec3(1.),radiance,.77);
     #endif
    }
    if(skyState.x>1.5){
      vec3 carN=inverseTransformDirection(normal,viewMatrix);
      float rim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
      reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.16,.19,.32)*(.77+.4*carN.y);
      reflectedLight.indirectSpecular+=vec3(.046,.066,.125)*rim*(.75+.25*carN.y);
    }`);
  };
 });
}

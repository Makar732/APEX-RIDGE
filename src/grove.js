import {needles,nursery} from './silva.js';
import {lightPass,passMap,passProject} from './alpine.js';
import {canopySite} from './irradiance.js';
import {dapple} from './sunbreak.js';
import * as T from 'three';
import {random,grid,TAU} from './kit.js';
import {route,clearRoad,delta,onDeck} from './routes.js';
import {road} from './world.js';
import {photo} from './surfaces.js';
// A separate random stream: quality changes never move a tree or another prop.
export function grove(root,terrain,ridge=null,sites=null){
 const pass=ridge!==null;const pool=nursery(root,pass);
 const r=random(98103),cells=new Map(),dummy=new T.Object3D();
 const {abs,sin,cos}=Math;
 function plant(kind,s,w,h,width,light){
  const key=kind+':'+Math.floor(s/48);
  if(!cells.has(key))cells.set(key,{s:Math.floor(s/48)*48+24,kind,items:[]});
  dummy.position.copy(road(s,w,terrain(s,w,pass?0:1)-(pass?.67:.52)));dummy.rotation.set(0,r()*TAU,(r()-.5)*.056);canopySite(dummy.position,width,h);dummy.scale.set(width,h,width);dummy.updateMatrix();
  cells.get(key).items.push([dummy.matrix.clone(),new T.Color(light*(1+.136*sin(s*3+w)),light*(1+.066*cos(w*6)),light*(1+.11*cos(s))),s]);
  if(sites)sites.push({s,w,h,kind});
 }
 if(pass){
  // Reuse the old accepted sites, keeping the downhill sight lines and the skyline open.
  for(const {s,w,size,sy,c,style,rot} of ridge){
   const valley=w<0,kind=(rot<.59&&s>96&&size>4.2)?2:style||rot>4.35?1:0;
   const h=(valley?2.8:4.2)+size*sy*(valley?.93:1.23);
   plant(kind,s,w,kind===2?h*.85:h,Math.min(h*.64,2.49+size*.44,Math.max(2.5,(abs(w)-4.86)*1.37)),c*(valley?.87:1.04));
  }
 }else{
 for(let j=0;j<3000;j++){
  const s=r()*route.length,side=r()<.5?-1:1,band=j%3,w=side*(8.35+band*3.6+r()*3.45);
  const gap=sin(s*.048+side*1.1)+.46*cos(s*.09);
  if(gap>1.18&&band<2||onDeck(s)||s<83&&side>0&&w<16||!clearRoad(road(s,w),.9))continue;
  const cluster=sin(.092*s+side*3)+.42*cos(.34*s),k=r();
  const kind=cluster>.79&&k<.10?2:k>.91-band*.155?1:0;
  const h=[17,8,10][kind]+r()*[10,10,7][kind];
  plant(kind,s,w,h,[6,4.9,5.6][kind]+r()*2.25,(1-band*.17)*(.67+r()*.69));
 }
 // A few solitary trees at breaks in the conifers, away from the road.
 for(const [s,w,h] of [[205,8.2,14],[288,-9.4,12],[477,9.2,13],[691,-8.4,15],[903,8.4,13]]){
  if(!onDeck(s)&&clearRoad(road(s,w),.7))plant(2,s,w,h,6.4,1.24);
 }
 }
 function stem(n,k){const base=grid(n,n>7?13:5,(u,v)=>{
  const radius=[.028,.021,.020][k]*(1-v*(pass?.965:.77)+.28*Math.exp(-v*32))*(1+.139*sin(3*TAU*u+v*7)+.081*cos(5*TAU*u-v*4));
  return [radius*cos(TAU*u)+.009*sin(v*6)*sin(v*3.14),v*[.966,.96,.87][k],radius*sin(TAU*u)+.006*sin(v*9),u+.016*sin(18*v+TAU*u),v*(k===2?5.7:8.5)];
 },true);
  return base;
 }
 for(let k=0;k<3;k++){
  const foliage=new T.MeshBasicMaterial({map:k===2?photo('yellow'):needles(k),side:T.DoubleSide,alphaTest:.21,color:[0x999898,0x818d91,0x9fa076][k]});
  foliage.onBeforeCompile=sh=>{
   sh.vertexShader='varying float growth;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   float treeKey=dot(instanceMatrix[3].xz,vec2(.391,.714));
   float whorl=sin(treeKey+position.y*17.);
   transformed.xz*=vec2(1.+.22*whorl,.98+.16*cos(treeKey+position.y*13.));
   transformed.y+=length(position.xz)*(.047*whorl+.033*sin(treeKey+position.z*8.));
   growth=(.68+.53*position.y+.31*position.z+.18*whorl)*(.81+.38*smoothstep(.06,.41,length(position.xz)));`);
   sh.fragmentShader='varying float growth;\n'+sh.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
   diffuseColor.rgb*=growth/max(.40,diffuseColor.a);
   float rimN=smoothstep(.28,.93,vMapUv.x)*(1.-.57*diffuseColor.a);
   diffuseColor.rgb*=vec3(.9,.975,1.)+rimN*vec3(.67,.52,.206);
   diffuseColor.rgb+=vec3(.008,.012,.004)*rimN;`);
  };
  const wood=new T.MeshLambertMaterial({map:photo(['pinBole','firBole','white'][k],true),side:T.DoubleSide,color:k===2?0xfff9e6:0xf3dece});
  wood.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
   totalEmissiveRadiance+=diffuseColor.rgb*vec3(.21,.25,.29);
   float vein=texture2D(map,vMapUv*vec2(1.85,1.36)).g;
   float edge=smoothstep(.47,.94,sin(6.283*vMapUv.x+.86*sin(vMapUv.y*2.6)+vein));
   totalEmissiveRadiance+=vec3(.18,.15,.092)*edge*(.36+vein)*diffuseColor.rgb;`)};
  foliage.map.anisotropy=4;foliage.alphaTest=k===2?.23:pass?.205:.245;
  wood.bumpMap=wood.map;wood.bumpScale=k===2?.022:.073;
  if(!pass){dapple(foliage,2);dapple(wood,3)}else{
   // The pass has a different sun and must never sample Forest Rally's light map.
   foliage.color.setHex([0x9e968b,0x8f917f,0x9baa75][k]);
   foliage.onBeforeCompile=sh=>{
    sh.uniforms.needleSun=passMap;
    sh.vertexShader='varying vec3 needlePos; varying vec4 alpine;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
     vec3 arm=mat3(instanceMatrix)*vec3(position.x,0.,position.z);
     float seed=dot(instanceMatrix[3].xz,vec2(.62,.44));
     float angle=.21*sin(seed+8.*position.y);
     transformed.xz=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*transformed.xz;
     transformed.xz*=1.04+.24*sin(seed+position.y*14.);
     transformed.y+=.028*sin(seed+position.y*11.)*length(transformed.xz);
     needlePos=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;vec3 eyeDir=normalize(needlePos-cameraPosition);
     float phase=pow(max(0.,dot(eyeDir,vec3(-.822,.196,.534))),4.);
     alpine=vec4(position.y,dot(arm.xz,vec2(-.838,.545))/(.28+length(arm.xz)),phase,.5+.5*sin(seed));`);
    sh.fragmentShader=passProject+'\nuniform sampler2D needleSun; varying vec3 needlePos; varying vec4 alpine;\n'+sh.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
     float opening=textureLod(needleSun,passUV(needlePos),1.45).r;
     float beam=.28+.72*smoothstep(.02,.86,opening+.36*alpine.x);
     float edge=smoothstep(-.28,.91,alpine.y)*(.39+.61*alpine.x);
     float tips=smoothstep(.13,.86,vMapUv.x)*(.38+.62*alpine.x);
     float thickness=1.-.59*smoothstep(.25,.92,diffuseColor.a);
     float through=alpine.z*(.21+1.63*edge+tips)*(.87+.37*alpine.w)*(.63+thickness);
     diffuseColor.rgb*=((.51+.67*alpine.x)*mix(vec3(.74,.87,.96),vec3(.97,.95,.78),alpine.w)+beam*(edge*vec3(4.47,2.49,.92)+through*vec3(6.38,3.28,1.08)))/max(.45,diffuseColor.a);`);
   };
   wood.color.setHex(k===2?0xefe9d8:0xc5b098);
   wood.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    float grain=texture2D(map,vMapUv*vec2(1.96,1.37)).g;
    diffuseColor.rgb*=.84+.25*smoothstep(.01,.26,grain);
    totalEmissiveRadiance+=diffuseColor.rgb*vec3(.089,.106,.124);`)};
   lightPass(wood);
  }
  // Keep wooden forks inside the same instance deformation as the needles.
  const woodHook=wood.onBeforeCompile;
  wood.onBeforeCompile=function(sh,renderer){woodHook.call(this,sh,renderer);
   sh.vertexShader=sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    ${pass?`float sk=dot(instanceMatrix[3].xz,vec2(.62,.44)),yaw=.21*sin(sk+8.*position.y);
    transformed.xz=mat2(cos(yaw),sin(yaw),-sin(yaw),cos(yaw))*transformed.xz*(1.04+.24*sin(sk+position.y*14.));
    transformed.y+=.028*sin(sk+position.y*11.)*length(transformed.xz);`:`float sk=dot(instanceMatrix[3].xz,vec2(.391,.714)),sway=sin(sk+position.y*17.);
    transformed.xz*=vec2(1.+.22*sway,.98+.16*cos(sk+position.y*13.));
    transformed.y+=length(position.xz)*(.047*sway+.033*sin(sk+position.z*8.));`}`);
   sh.fragmentShader=sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   float ridges=texture2D(map,vMapUv*vec2(3.1,2.45)).g;
   diffuseColor.rgb*=mix(vec3(.66,.56,.52),vec3(1.72,1.65,1.48),smoothstep(.012,.19,ridges));`);
  };
  pool.add(k,cells,wood,foliage,stem(5,k));
 }
 // Distant sites share a single draw. Fade in before the near cells drop out,
 // using course distance rather than camera distance across switchbacks.
 const range={value:new T.Vector3(0,186,route.length)};
 {
  const proxy=grid(1,1,(u,v)=>[u-.5,v,0]),centres=[];
  const mat=new T.MeshBasicMaterial({map:photo('fir2'),side:T.DoubleSide,alphaTest:.205});
  const trees=new T.InstancedMesh(proxy,mat,[...cells.values()].reduce((total,c)=>total+c.items.length,0));
  let i=0;
  for(const cell of cells.values())for(const [matrix,c,site] of cell.items){
   centres.push(site);trees.setMatrixAt(i,matrix);trees.setColorAt(i++,c.clone().multiplyScalar(pass?.31:.215));
  }
  proxy.setAttribute('sector',new T.InstancedBufferAttribute(new Float32Array(centres),1));
  mat.onBeforeCompile=sh=>{
   sh.uniforms.horizon=range;
   sh.vertexShader='uniform vec3 horizon; attribute float sector;\n'+sh.vertexShader.replace('#include <project_vertex>',`
    float along=abs(mod(sector-horizon.x+.5*horizon.z,horizon.z)-.5*horizon.z);
    float fade=smoothstep(horizon.y-46.,horizon.y,along);
    if(horizon.z<1200.)fade*=1.-smoothstep(258.,328.,along);
    vec4 mvPosition=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
    mvPosition.xy+=position.xy*vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz))*fade;
    gl_Position=projectionMatrix*mvPosition;`);
   sh.fragmentShader=sh.fragmentShader.replace('#include <fog_fragment>',`#ifdef USE_FOG
    gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.295,.313,.33),1.-exp(-.00179*vFogDepth));
    #endif`);
  };root.add(trees);
 }
 return (s,q)=>{
  pool?.tick(s,q);
  const reach=q===2?234:q?204:144;
  range.value.set(s,reach,route.length);
 };
}

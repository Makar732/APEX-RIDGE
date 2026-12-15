import * as T from 'three';
import {noise} from './sky.js';
import {route,height,onDeck,angle} from './routes.js';
import {grid,clamp,random,TAU} from './kit.js';
import {photo} from './surfaces.js';
const {sin,cos,abs,max,min,pow}=Math;
function relief(x,z){
 let h=0,a=.49;
 for(let j=0;j<6;j++){const f=1-abs(2*noise(x,z)-1);h+=a*f*f;[x,z]=[1.72*x-1.15*z+12.37,1.15*x+1.72*z+8.5];a*=.51}
 return h;
}
// Distant surfaces keep their own extinction instead of fading to a uniform wall.
function air(mat){mat.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <fog_fragment>',`#ifdef USE_FOG
 vec3 axis=normalize(vViewPosition);
 float relY=inverseTransformDirection(-axis,viewMatrix).y;
 float a=1.-exp(-vFogDepth*(.00208-.00072*smoothstep(.06,.31,relY)));
 float scatter=pow(max(0.,dot(inverseTransformDirection(-axis,viewMatrix),vec3(-.822,.196,.534))),5.);
 vec3 haze=mix(vec3(.337,.373,.452),vec3(1.12,.647,.349),pow(scatter,.38));
 gl_FragColor.rgb=mix(gl_FragColor.rgb,haze,a*.925);
 #endif`)};return mat}
export function mountains(root){
 const rng=random(7981),sites=[],samples=route.xy.filter((a,i)=>i%8===0);
 // Continuous valley floor, cut below the existing road corridor and the bridge.
 const tint=[];const floor=grid(132,132,(u,v)=>{
  let x=72+(u-.5)*768,z=107+(v-.5)*840,d=1e9,id=0;
  for(let i=0;i<samples.length;i++){const p=samples[i],t=(p.x-x)**2+(p.z-z)**2;if(t<d){d=t;id=i}}
  d=Math.sqrt(d);const p=samples[id],s=id*4,side=(x-p.x)*cos(angle(s))-(z-p.z)*sin(angle(s)),f=relief(x*.018,z*.018);
  const shore=side<0||onDeck(s),low=shore?-30:height(s)-5;
  const base=shore? -35+f*46+noise(.012*x,.012*z)*25 : -15+f*63+noise(x*.018,z*.018)*31;
  const a=clamp((d-17)/54),h=low+(base-low)*a*a*(3-2*a);
  const tone=.65+.62*f+.24*noise(x*.16,z*.16);tint.push(tone*.75,tone*.83,tone*.69);
  if(d>27&&d<246&&h>-19&&noise(x*.038,z*.038)+.4*rng()>.27)sites.push([x,h,z]);
  return [x,h,z,x*.084,z*.084];
 },true);
 floor.setAttribute('color',new T.Float32BufferAttribute(tint,3));
 const valley=new T.Mesh(floor,air(new T.MeshLambertMaterial({map:photo('grass',true),vertexColors:true,side:T.DoubleSide})));root.add(valley);
 const pine=new T.InstancedMesh(grid(1,1,(u,v)=>[(u-.5)*.68,v,0]),new T.MeshBasicMaterial({map:photo('fir2'),side:T.DoubleSide,alphaTest:.19}),sites.length);
 const o=new T.Object3D();sites.forEach(([x,y,z],i)=>{const h=6+8*rng();o.position.set(x+rng()*2-1,y-2.25,z+rng()*2-1);o.rotation.y=rng()*TAU;o.scale.set(h*.75,h,h*.75);o.updateMatrix();pine.setMatrixAt(i,o.matrix);pine.setColorAt(i,new T.Color(0x767562).multiplyScalar(.38+rng()*.73))});
 pine.material.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <project_vertex>',`vec4 mvPosition=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
 mvPosition.xy+=position.xy*vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz));gl_Position=projectionMatrix*mvPosition;`);sh.fragmentShader=sh.fragmentShader.replace('#include <fog_fragment>',`#ifdef USE_FOG
 gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.285,.304,.312),1.-exp(-.00194*vFogDepth));
 #endif`)};root.add(pine);
 // Broken strata in three independent rings; deep passes towards the setting sun.
 for(let layer=0;layer<4;layer++){
  const paint=[],radius=[355,511,746,984][layer],width=[87,142,201,112][layer];
  const face=air(new T.MeshLambertMaterial({map:photo('granite',true),normalMap:photo('graniteN',true,true),normalScale:new T.Vector2(.73,.73),side:T.DoubleSide,vertexColors:true}));face.color.multiplyScalar(1.88);
  // Smaller bounds let Three cull the backs of the three rings.
  for(let sector=0;sector<8;sector++){
  paint.length=0;
  const geo=grid([78,63,49,41][layer], [24,18,14,10][layer],(u,v)=>{
   u=(sector+u)/8;
   const theta=u*TAU,X=cos(theta),Z=sin(theta),offset=layer*29;
   const n=relief(2.37*X+offset,2.37*Z+68),f=relief(X*15+v*1.6+offset,Z*15+v*2.1);
   const sun=pow(max(0.,-.838*X+.545*Z),7),notch=.98-.67*sun;
   const rough=relief(X*27+offset,Z*27);
   const peak=([27,71,124,181][layer]+n*[79,133,178,231][layer]+(noise(X*10+offset,Z*10)-.5)*34+(rough-.4)*(19+3*layer))*notch;
   const y=-42+(peak+42)*v+v*(f-.39)*16;
   const r=radius+width*v+22*(n-.43)+(f-.42)*(32+7*layer)+8*sin(5*theta+offset);
   const erosion=relief(X*29+offset+v*.65,Z*29-v*1.28);
   const detail=.51+f*.68+.24*noise(X*105+v*8,Z*105+v*4)+erosion*.36;
   const c=new T.Color(0x334331).lerp(new T.Color(0x95887b),clamp((v-.23)*1.43+f-.43));
   c.lerp(new T.Color(0x353d31),clamp((1.-v)*1.35+erosion*.8-.44));c.lerp(new T.Color(0x544f47),clamp(rough*.58-.18+f*.21));c.lerp(new T.Color(0xbeb6ab),clamp((y-157)/48+f*.18));paint.push(c.r*detail,c.g*detail,c.b*detail);
   return [72+X*r,y,107+Z*r,u*Math.round(TAU*radius/43)+f*.53,y/32+r*.012+X*1.78+rough*.28+erosion*.22];
  });
  geo.setAttribute('color',new T.Float32BufferAttribute(paint,3));
  root.add(new T.Mesh(geo,face));
  }
 }
}

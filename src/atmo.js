import {balloons} from './aerial.js';
export {aerostat as balloon} from './aerial.js';
import {mountains} from './massif.js';
import {photo} from './surfaces.js';
import * as T from 'three';
import {TAU,grid,add,lit,mat,random,tex,canvas,clamp,mix,batch} from './kit.js';
import {route,point,road,angle,height,width,onDeck,inTunnel,delta,wrap} from './routes.js';
import {noise} from './sky.js';
const {sin,cos,abs,min,max,pow}=Math;
const basic=(options={})=>new T.MeshBasicMaterial({side:T.DoubleSide,...options});
function painted(g,colors){g.setAttribute('color',new T.Float32BufferAttribute(colors,3));return g}
function tint(a,color,k=1){const c=new T.Color(color);a.push(c.r*k,c.g*k,c.b*k)}
// Tone the haze towards the valley, never towards a solid white silhouette.
export function canopy(sh){
 sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
 diffuseColor.rgb/=max(.26,diffuseColor.a);
 `);
sh.fragmentShader=sh.fragmentShader.replace('#include <fog_fragment>',`#ifdef USE_FOG
 float haze=1.-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth);
 gl_FragColor.rgb=mix(gl_FragColor.rgb+vec3(.041,.053,.03)*(1.-haze),fogColor*vec3(.59,.69,.65),haze*.65);
 #endif`)}
// Permanent low-detail foundation connects separated sections even when the detailed road is outside its draw range.
function basin(root,type,r,terrain){
 const town=type===2,forest=type===1,L=route.length;
 // Keep depth in the valley instead of bleaching every distant triangle to the same solid fog colour.
 const slope=basic({vertexColors:true});
 if(!town)slope.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <fog_fragment>',`#ifdef USE_FOG
 float fD=1.-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth);
 gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,.66*fD);
 #endif`)};
 const colors=[],sides=[-20,-13,-5,5,13,20];
 const ribbon=grid(5,Math.ceil(L/3),(u,v,j)=>{const z=v*L,x=sides[j],k=abs(x),d=k-6;
 const h=k===5?-.42:terrain(z,x,type)-3.4;
 tint(colors,k===5?[0x504849,0x6e4732,0x252641][type]:[0x414429,0x2e3820,0x24203b][type],.83+r()*.24);return road(z,x,h).toArray()});add(root,painted(ribbon,colors),slope);
 for(const side of [-1,1])if(!type){const rock=photo("granite",true);rock.repeat.set(3.5,97);add(root,grid(1,Math.ceil(L/2),(u,v)=>road(L*v,side*19.9,u?-63:terrain(L*v,side*19.9,type)-.24).toArray()),basic({color:0xada189,map:rock}));}else add(root,grid(1,Math.ceil(L/2),(u,v)=>road(L*v,side*19.9,u?-63:terrain(L*v,side*19.9,type)-.24).toArray()),basic({color:[0x433936,0x343c29,0x191c32][type]}));
 if(town){add(root,new T.PlaneGeometry(1850,1850),basic({color:0x14122b}),0,-5).rotation.x=-Math.PI/2;return}
 if(!type){mountains(root);return}
 const pos=[],mid=[],hills=[],centers=route.xy.filter((p,i)=>i%8===0);
 const g=grid(84,84,(u,v)=>{const x=80+(u-.5)*830,z=75+(v-.5)*830;let d=1e8,j=0;
 for(let i=0;i<centers.length;i++){const a=centers[i],n=(x-a.x)**2+(z-a.z)**2;if(n<d){d=n;j=i}}
 d=Math.sqrt(d);const s=j*4,p=centers[j],side=(x-p.x)*cos(angle(s))-(z-p.z)*sin(angle(s)),f=noise(x*.023,z*.023)*.35+noise(x*.009,z*.009)*.65;
 const low=forest?height(s)-2.6:onDeck(s)||side<0?-29:height(s)-4;
 const h=mix(low,forest?f*41-11:(side<0||onDeck(s))?f*56-44:f*63-22,clamp((d-15)/(forest?56:84)));
 tint(hills,forest?0x373d30:0x75685c,.66+f*.84);if(d>25&&d<128&&h>(forest?-12:-6)&&r()<.76)mid.push([x,h-2,z]);return [x,h,z,x*.048,z*.048]});
 const valley=basic({vertexColors:true,map:photo('grass',true)});valley.color.multiplyScalar(5.3);valley.onBeforeCompile=slope.onBeforeCompile;add(root,painted(g,hills),valley);
 const pines=new T.InstancedMesh(grid(1,1,(u,v)=>[(u-.5)*3,v-.5,0]),basic({map:photo('fir2'),alphaTest:.16}),mid.length);
 let tmp=new T.Object3D();mid.forEach(([x,y,z],i)=>{let h=6+r()*9;tmp.position.set(x+r()*4-2,y+h*.5,z+r()*4-2);tmp.scale.set(.91+h*.074,h,1.02+h*.082);tmp.rotation.y=r()*6;tmp.updateMatrix();pines.setMatrixAt(i,tmp.matrix);pines.setColorAt(i,new T.Color(forest?0x4e604a:0x7b8469).multiplyScalar(.48+r()*.94))});pines.material.onBeforeCompile=sh=>{canopy(sh);sh.vertexShader=sh.vertexShader.replace('#include <project_vertex>',`vec4 mvPosition=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
 mvPosition.xy+=position.xy*vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz));gl_Position=projectionMatrix*mvPosition;`)};root.add(pines);
 // Two closed ridges: world-space parallax, directional face shading and a warm valley inversion.
 for(let layer=0;layer<2;layer++){
 const cols=[],ridge=grid(388,9,(u,v)=>{let a=u*TAU,X=cos(a),Z=sin(a),f=noise(X*6+layer*17,Z*6)*.67+noise(X*21,Z*21)*.33;
 const R=328+layer*148+v*92+noise(X*16+v*3,Z*16)*49;
 const y=-56+v*(57+f*(layer?92:67)+layer*11+noise(X*56,Z*56)*9+3.6*(noise(X*130,Z*130)-.5))*(1-.67*Math.max(0,-X*.84+Z*.54)**6);
 const c=new T.Color(forest?0x3e6260:layer?0x955656:0x56424e).multiplyScalar(.63+.57*noise(X*25+v,Z*21-v)+.21*v).lerp(new T.Color(forest?0xb3c8bb:0xee9b70),clamp((47-y)/143+.085*layer,.065,.59));c.multiplyScalar(.80+.32*noise(X*52+v*5,Z*52+v*5));cols.push(c.r,c.g,c.b);return [66+X*R,y,89+Z*R]});add(root,painted(ridge,cols),basic({vertexColors:true,fog:false}))}
}
function glow(beam=false){const c=canvas(128),g=beam?c.createLinearGradient(0,0,128,0):c.createRadialGradient(64,64,1,64,64,64);(beam?['#fff0','#fff2','#fffb','#fff2','#fff0']:['#fff','#fffa','#fff5','#fff1','#fff0']).forEach((x,i)=>g.addColorStop(i/4,x));c.fillStyle=g;c.fillRect(0,0,128,128);return tex(c)}
export function atmosphere(root,type,terrain){
 const r=random(842),town=type===2,forest=type===1,ticks=[];
 const horizon=new T.Group();horizon.renderOrder=3;root.add(horizon);basin(horizon,type,r,terrain);
 if(!type){
 const clock={value:0};const sea=new T.ShaderMaterial({uniforms:{clock},side:T.DoubleSide,vertexShader:`varying vec3 world;void main(){world=position;gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}`,fragmentShader:`varying vec3 world;uniform float clock;void main(){vec3 v=normalize(world-cameraPosition);float d=length(world-cameraPosition);vec2 p=world.xz;float rip=sin(p.y*5.+clock+sin(p.x*2.))+sin(dot(p,vec2(.85,3.4))-clock*1.7);float path=pow(max(0.,dot(normalize(v.xz),vec2(-.838,.546))),46.);vec3 c=mix(vec3(.065,.136,.23),vec3(.81,.4,.27),smoothstep(42.,330.,d));c+=vec3(1.,.53,.2)*path*(.34+3.2*smoothstep(.41,1.9,rip));gl_FragColor=vec4(c+rip*.037,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});add(horizon,grid(1,1,(u,v)=>[1800*u-900,-21,1800*v-900]),sea).castShadow=false;
 ticks.push((s,t)=>clock.value=t);
 }
 if(!town)balloons(root,forest,ticks);
 if(forest){
 const fog=glow(),beam=glow(true);
 for(let i=0;i<28;i++){
 let z=i*route.length/28,side=i%2?1:-1;const b=new T.Sprite(new T.SpriteMaterial({map:fog,color:0xc5d9be,transparent:true,depthWrite:false}));root.add(b);b.scale.set(28,5.5,1);
 const shaft=add(root,grid(1,1,(u,v)=>[(u-.5)*(v?1.8:6)-v*7,13*v,0]),basic({map:beam,color:0xffe7a0,blending:T.AdditiveBlending,transparent:true,depthWrite:false}));shaft.rotation.y=angle(z)+side*.32;shaft.position.copy(point(z,side*5,-1));
 ticks.push((s,t)=>{let d=abs(delta(s-z)),a=clamp((87-d)/28);b.visible=shaft.visible=a>0;if(!a)return;b.position.copy(point(z,side*(9+sin(t*.27+i)*2),1.2));b.material.opacity=a*(.008+.003*cos(i+t*.42));shaft.material.opacity=a*(.009+.004*sin(t*.7+i))})}
 const blade=grid(6,2,(u,v)=>[(u-.5)*2,(v-.5)**2+.12*Math.sin(u*6.28),(v-.5)*2*Math.sin(u*Math.PI)*(1.1-u*.32)]);
 const leaves=new T.InstancedMesh(blade,basic(),96),o=new T.Object3D();leaves.frustumCulled=false;root.add(leaves);for(let i=0;i<96;i++)leaves.setColorAt(i,new T.Color([0xc05618,0xffbd33,0x97932e][i%3]));
 ticks.push((s,t,q)=>{leaves.count=q?18:10;for(let i=0;i<leaves.count;i++){const z=s+((i*19.61-s)%63+63)%63-11;const h=9-((t*1.46+i*5.27)%10);o.position.copy(point(z,5.8*sin(i*228)+sin(t+i),h));const k=clamp((z-s+6.6)/4,.04,1);o.scale.set(.102*k,.047*k,.052*k);o.rotation.set(t*3+i,i+t,t+i);o.updateMatrix();leaves.setMatrixAt(i,o.matrix)}leaves.instanceMatrix.needsUpdate=true})
 }
 if(town){
 const a=new Float32Array(680*6),g=new T.BufferGeometry(),buf=new T.BufferAttribute(a,3);g.setAttribute('position',buf);let rain=new T.LineSegments(g,new T.LineBasicMaterial({color:0x99bfff,transparent:true,opacity:.24,depthWrite:false}));rain.frustumCulled=false;root.add(rain);
 for(const z of [-159,34,299]){
  const y=z===34?11:7;add(root,new T.BoxGeometry(490,1.2,9),basic({color:0x272040}),124,y,z);
  for(const side of [-1,1])add(root,new T.BoxGeometry(490,.18,.16),lit(0x7a4fff,2),124,y+.3,z+side*4.5);
  for(let x=-103;x<370;x+=36)if(z!==34)add(root,new T.BoxGeometry(1.5,y+5,2),basic({color:0x242335}),x,(y-5)/2,z);
 }
 const lights=new T.InstancedMesh(new T.SphereGeometry(.28,5,4),basic({fog:false}),120),o=new T.Object3D();lights.frustumCulled=false;root.add(lights);
 for(let i=0;i<120;i++)lights.setColorAt(i,new T.Color(i%4<2?0xff1b39:0xffdaa8).multiplyScalar(4));
 ticks.push((s,t,q)=>{let p=point(s);rain.visible=!inTunnel(s);let n=q?680:375;g.setDrawRange(0,n*2);if(rain.visible)for(let i=0;i<n;i++){let x=p.x+((i*25.741-p.x+t*.61)%36+36)%36-18,z=p.z+((i*3.712-p.z)%36+36)%36-18,y=p.y+((i*1.937-t*14)%14+14)%14-2;buf.setXYZ(i*2,x,y,z);buf.setXYZ(i*2+1,x+.033,y-.42,z+.036)}buf.needsUpdate=true;
 for(let i=0;i<120;i++){let dir=i%4<2?1:-1,k=i>>1,x=((k*83+t*dir*12)%400+400)%400-70,z=[-159,34,299][k%3]+dir*2+(i%2?-.8:.8);o.position.set(x,k%3===1?12.26:8.26,z);o.scale.set(1,.67,1);o.updateMatrix();lights.setMatrixAt(i,o.matrix)}lights.instanceMatrix.needsUpdate=true})
 }
 return(s,q,t)=>{for(let fn of ticks)fn(s,t,q)}
}

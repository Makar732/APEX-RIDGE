import * as T from 'three';
import {random} from './kit.js';
// One instanced, depth-tested batch. Only the active prefix crosses the bus.
export function plumes(group){
 const limit=1240,geo=new T.InstancedBufferGeometry(),tile=new T.PlaneGeometry(1,1);
 geo.index=tile.index;geo.setAttribute('position',tile.attributes.position);
 const attr=name=>{const a=new T.InstancedBufferAttribute(new Float32Array(limit*4),4).setUsage(T.DynamicDrawUsage);geo.setAttribute(name,a);return a};
 const center=attr('centerR'),axis=attr('stretch'),color=attr('tint'),shape=attr('params');
 const rng=random(812),data=new Uint8Array(128*128);for(let i=0;i<data.length;i++)data[i]=rng()*255;
 const noise=new T.DataTexture(data,128,128,T.RedFormat);noise.wrapS=noise.wrapT=T.RepeatWrapping;noise.magFilter=noise.minFilter=T.LinearFilter;noise.needsUpdate=true;
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{grain:{value:noise}},vertexShader:`
 attribute vec4 centerR,stretch,tint,params;
 varying vec2 coord;varying vec4 rgba,info;
 void main(){
  vec4 p=viewMatrix*vec4(centerR.xyz,1.);
  if(params.x>5.5){
   coord=position.xy*2.;rgba=tint;info=params;
   gl_Position=projectionMatrix*viewMatrix*vec4(centerR.xyz+vec3(position.x,0.,position.y*.79)*centerR.w,1.);return;
  }vec2 dir=(mat3(viewMatrix)*stretch.xyz).xy;
  float len=length(dir),a=stretch.w;
  vec2 along=len>.0001?dir/len:vec2(cos(a),sin(a));
  coord=position.xy*2.;rgba=tint;info=params;
  rgba.a*=smoothstep(.45,1.65,-p.z)*(1.-smoothstep(53.,79.,-p.z));
  p.xy+=along*position.x*(centerR.w*params.w+len)+vec2(-along.y,along.x)*position.y*centerR.w;
  gl_Position=projectionMatrix*p;
 }`,fragmentShader:`
 uniform sampler2D grain;varying vec2 coord;varying vec4 rgba,info;
 void main(){
  vec2 p=coord; float k=info.x,t=info.y,u=info.z;
  vec3 c=rgba.rgb;float a=rgba.a;
  float r=length(p);if(r>1.)discard;
  if(k>5.5){
   float n=texture2D(grain,p*.049+u).r;
   a*=smoothstep(.21,.81,n)*(1.-smoothstep(.015,.095,abs(r-.79-.075*n)));
  }else if(k>4.5){
   float noiseA=texture2D(grain,p*vec2(.042,.094)+u+t*.055).r;
   float noiseB=texture2D(grain,p*vec2(.088,.19)-u).r;
   a*=(1.-smoothstep(.1,1.,r))*smoothstep(.28,.73,.54*noiseA+.46*noiseB);
   c*=.7+.68*noiseA;
  }else if(k<.5||k>3.5&&k<4.5){
   vec2 q=p*.046+vec2(u,t*.029);
   float n=.55*texture2D(grain,q).r+.30*texture2D(grain,q*2.34-t*.036).r+.15*texture2D(grain,q*6.13).r;
   if(k<.5){a*=(1.-smoothstep(.03,1.,r))*(.29+1.55*n)*smoothstep(.12,.53,n+.16*(1.-r));c*=.76+.43*n-.09*p.y;}
   else{
    float fire=length(vec2(p.x,p.y*(1.06-.34*p.x)))+.53*(n-.51);
    a*=1.-smoothstep(.28,.93,fire);c=mix(vec3(6.,.51,.028),vec3(8.,4.3,.93),1.-smoothstep(.07,.58,fire));
    c=mix(c,vec3(1.6,3.3,9.),(1.-smoothstep(-.84,-.28,p.x))*.92);
   }
  }else if(k<1.5){a*=1.-smoothstep(.09,.87,r);c+=vec3(.84)*exp(-11.*dot(p-vec2(.15,.31),p-vec2(.15,.31)));}
  else if(k<2.5){float edge=.72+.12*sin(atan(p.y,p.x)*3.+u*31.)+.065*p.x;a*=1.-smoothstep(edge-.23,edge,r);c*=.72+.56*smoothstep(-.5,.6,p.y);}
  else a*=exp(-5.4*r*r)*(1.-smoothstep(.62,1.,r));
  if(a<.003)discard;gl_FragColor=vec4(c,a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`});
 const mesh=new T.Mesh(geo,mat);mesh.frustumCulled=false;mesh.renderOrder=8;mesh.visible=false;group.add(mesh);
 let n=0;
 function push(x,y,z,d,c,a,k,t,seed,rotation,aspect,vx=0,vy=0,vz=0){
  if(n>=limit||a<.004)return;
  center.setXYZW(n,x,y,z,d);color.setXYZW(n,c[0],c[1],c[2],a);axis.setXYZW(n,vx,vy,vz,rotation);shape.setXYZW(n++,k,t,seed,aspect);
 }
 function flush(){mesh.visible=n>0;geo.instanceCount=n;
  if(n)for(const a of [center,color,axis,shape]){a.clearUpdateRanges();a.addUpdateRange(0,n*4);a.needsUpdate=true}n=0;
 }
 return {push,flush,mesh};
}
// Tread ribbons use a fixed circular geometry; no connection across jumps.
export function ribbons(group){
 const N=1152,g=new T.BufferGeometry(),pos=new T.BufferAttribute(new Float32Array(N*18),3),uv=new T.BufferAttribute(new Float32Array(N*18),3);
 g.setAttribute('position',pos);g.setAttribute('track',uv);const clock={value:0};
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2,uniforms:{clock},vertexShader:`attribute vec3 track;varying vec3 mark;void main(){mark=track;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`uniform float clock;varying vec3 mark;void main(){float x=mark.x;float s=1.-smoothstep(.71,1.,abs(x));float rib=.72+.28*smoothstep(.05,.22,abs(fract(x*2.7)-.5));gl_FragColor=vec4(.009,.008,.007,s*rib*mark.z*(1.-smoothstep(5.,10.,clock-mark.y)));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});
 const mesh=new T.Mesh(g,m);mesh.frustumCulled=false;mesh.visible=false;mesh.renderOrder=2;group.add(mesh);
 let index=0,count=0,last=-100;
 function add(w,p,az,t,slip){const dx=.118*Math.cos(az),dz=-.118*Math.sin(az);
  if(w.trail&&t-w.at<.085){const d=(p.x-w.x)**2+(p.z-w.z)**2;if(d<.018)return;if(d<10){
   for(let i=0;i<6;i++){const side=i===1||i===2||i===4?1:-1,j=index*6+i;
    if(i===0||i===1||i===3)pos.setXYZ(j,w.x+w.dx*side,w.y+.013,w.z+w.dz*side);
    else pos.setXYZ(j,p.x+side*dx,p.y+.013,p.z+side*dz);
    uv.setXYZ(j,side,t,slip*.62);
   }index=(index+1)%N;count=Math.min(count+1,N);last=t;pos.needsUpdate=uv.needsUpdate=true;
  }}
  w.x=p.x;w.y=p.y;w.z=p.z;w.dx=dx;w.dz=dz;w.at=t;w.trail=true;
 }
 return {add,draw(t){clock.value=t;mesh.visible=count>0&&t-last<10;g.setDrawRange(0,count*6)},clear(){index=count=0;mesh.visible=false}};
}

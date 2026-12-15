import * as T from 'three';
import {grid,add,mat,tex,canvas,batch,random,TAU,clamp} from './kit.js';
import {photo} from './surfaces.js';
import {width,height,route,point} from './routes.js';
import {limbs} from './roadMotion.js';
import {plumes} from './plumes.js';
import {dapple} from './sunbreak.js';
import {node,shaft} from './props.js';
const {cos,sin,abs,max,min,exp,pow}=Math;
function cloud(o){const p=plumes(o);p.mesh.material.addEventListener('dispose',()=>p.mesh.material.uniforms.grain.value.dispose());return p}
// Local soft contact retained with baked forest shadows or a low quality preset.
function contactStamps(parent,count){
 const c=canvas(64),g=c.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'#110f10f8');g.addColorStop(.46,'#100e0fa8');g.addColorStop(1,'#0c0a0a00');c.fillStyle=g;c.fillRect(0,0,64,64);
 const a=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:tex(c),opacity:.91,polygonOffset:true,polygonOffsetFactor:-1}),count);
 const m=new T.Matrix4();a.frustumCulled=false;parent.add(a);
 return(i,x,z,y,w,d)=>{m.makeScale(w,1,d);m.setPosition(x,y+.019,z);a.setMatrixAt(i,m);a.instanceMatrix.needsUpdate=true};
}
function chipRock(){const g=new T.IcosahedronGeometry(1,1),p=g.attributes.position;for(let j=0;j<p.count;j++){let x=p.getX(j),y=p.getY(j),z=p.getZ(j);p.setXYZ(j,x*(.92+.28*sin(z*6)),min(.38,y)+.22*x,z+.26*x)}g.computeVertexNormals();return g}
export function slide(o){
 const shade=contactStamps(o,10),r=random(194),fog=cloud(o),granite=photo('granite',true),normal=photo('graniteN',true,true),rocks=[];
 const material=mat(0xfcf4ec,.89,.012,{map:granite,normalMap:normal,vertexColors:true});if(route.id===1)dapple(material);
 for(let j=0;j<10;j++){
  const g=new T.DodecahedronGeometry(1,3);const p=g.attributes.position,col=[],u=g.attributes.uv,c=new T.Color([0xaea391,0xffeee4,0xc8c8bd,0xe3cdc1][j%4]);
  let size=0;
  for(let i=0;i<p.count;i++){
   let x=p.getX(i),y=p.getY(i),z=p.getZ(i);
   // Intersect inclined fracture planes in local strata, before applying grain.
   let a=min(1,(.69+.129*cos(j*2))/max(.01,abs(x-.27*y+.253*sin(j)*z)),(.725+.14*sin(4*j))/max(.01,abs(y+.215*cos(j)*z)),.836/max(.01,abs(z+.27*x)),.83/max(.01,.79*x+.63*y-.45*z));
   a*=.98+.094*sin(j+4*x+z)*cos(7*y+j)+.037*sin(13*z+x*5+j)+.038*sin(19*y-7*x);
   x*=a;z*=a*(.85+.14*cos(5*j));y*=a*(.86+.2*sin(j));y+=.13*x;
   p.setXYZ(i,x,y,z);size=max(size,abs(x),abs(z));let k=.86+.12*sin(y*26+2*x+j)+.21*y;
   col.push(c.r*k,c.g*k,c.b*k);u.setXY(i,u.getX(i)*(1+.089*j),u.getY(i)+.246*j);
  }
  g.scale(1/size,1/size,1/size);g.computeVertexNormals();
  // Stone texture projected on each fracture's dominant plane, no pole stretching.
  const norm=g.attributes.normal;for(let i=0;i<p.count;i++){
   const x=abs(norm.getX(i)),y=abs(norm.getY(i)),z=abs(norm.getZ(i));u.setXY(i,(x>=max(y,z)?p.getZ(i):p.getX(i))*.67+j*.37,(y>max(x,z)?p.getZ(i):p.getY(i))*.64+j*.23);
  }g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.computeVertexNormals();let mesh=add(o,g,material);mesh.rotation.order='ZYX';
  const support=[];for(let i=0;i<p.count;i++)support.push([p.getX(i),p.getY(i),p.getZ(i)]);rocks.push({mesh,support});
 }
 const chips=new T.InstancedMesh(chipRock(),mat(0x998b7c,.93,0,{map:granite}),100),m=new T.Object3D(),q=new T.Vector3();chips.frustumCulled=false;o.add(chips);chips.castShadow=true;
 const specs=Array.from({length:100},(_,i)=>{chips.setColorAt(i,new T.Color().setScalar(.42+.82*r()));return [r()*TAU,.4+1.7*r(),.024+r()**3*.17,r()]});
 return(e,t,gap)=>{
  let n=0;const w=width(e.target);o.updateWorldMatrix(true,false);
  for(let j=0;j<10;j++){
   const {mesh,support}=rocks[j],b=e.rocks[j];mesh.scale.setScalar(b.r);mesh.rotation.set(.38*j+.2*b.angle,.49*j,b.angle);
   const a=mesh.matrix; a.makeRotationFromQuaternion(mesh.quaternion);const l=a.elements;let H=0;
   for(const v of support)H=max(H,-v[0]*l[1]-v[1]*l[5]-v[2]*l[9]);const track=route.id===1?-.033*exp(-(((abs(abs(b.x/w)-2.24)-.95)/.34)**2)):0;
   mesh.position.set(b.x,b.y+H*b.r-.042+track,b.z);
   const D=3.22*b.r*clamp(1-b.rise*.67);shade(j,b.x,b.z,b.y-b.rise+track,D,D);
   if(b.a<0||gap>70)continue;
   for(let h=0;h<10;h++){
    const [angle,ray,rad,seed]=specs[j*10+h],u=clamp(b.a/(.63+seed*.54)),d=ray*(1-(1-u)**2),x=max(.26,b.first+cos(angle)*d-.87*d),z=b.z+sin(angle)*d;
    m.position.set(x+max(0,t-4.34)*4,rad*.21+(b.y-b.rise)+abs(sin(8*u))*pow(1-u,2)*ray*.78,z);m.scale.set(rad,rad*.61,rad*(.84+seed));m.rotation.set(u*9+seed,angle,u*11);m.updateMatrix();chips.setMatrixAt(n++,m.matrix);
    const life=b.a/(1.18+.89*seed);if(life<1){q.set(x+.42*life,.19+life*ray*.83,z).applyMatrix4(o.matrixWorld);fog.push(q.x,q.y,q.z,.58+2.65*life,[.44,.335,.225],.302*(1-life)**2,0,life,seed,angle,1.28)}
   }
  }
  chips.count=n;chips.instanceMatrix.needsUpdate=true;fog.flush();
 }
}
export function windfall(o){
 const bark=mat(0xf2dac0,.97,0,{map:photo('pinBole',true)});bark.map.repeat.set(2.4,2.36);bark.bumpMap=bark.map;bark.bumpScale=.034;dapple(bark,3);
 const sap=mat(0xc59862,.91),needle=mat(0x859663,.89,0,{map:photo('pinLimb'),alphaTest:.23});dapple(needle,2);
 const stamp=contactStamps(o,12),pine=node(o),sprays=node(pine),r=random(358);
 add(pine,grid(26,34,(u,v)=>{let a=u*TAU,rad=(.289-.195*v)*(1+.056*sin(a*11+3*v)+.026*cos(a*6-v*15)+.023*cos(a*3+27*v));return [cos(a)*rad+.039*sin(v*8),5.35*v+.055*sin(17*a)*(1-v)**7,sin(a)*rad+.064*sin(10*v)]},true),bark);
 for(let end of [0,1]){
  shaft(pine,sap,[.03*end,5.35*end,-.034*end],[.03*end,5.35*end+.014,-.034*end],end?.091:.266,end?.09:.266,24);
  for(let i=0;i<22;i++){let a=r()*TAU,h=end?5.33:0,k=(end?.063:.207)*r();shaft(pine,sap,[cos(a)*k,h,sin(a)*k],[cos(a)*(k+.034),h+(end?1:-1)*(.044+.25*r()),sin(a)*(k+.021)],.018+r()*.029,.001,5)}
 }
 for(const [h,z,dy,lift] of limbs){
  shaft(pine,bark,[0,h,0],[-lift,h+dy,z],.099,.029);
  for(let j=0;j<9;j++){
   const u=.16+j*.097,b=[-lift*u,h+dy*u,z*u],tip=[b[0]-.15-r()*.37,b[1]+(j%2?1:-1)*(.185+r()*.25),b[2]+.317*Math.sign(z)];shaft(pine,bark,b,tip,.025,.004,6);
   if(h>1.7||j%3===0)for(let k=0;k<2;k++){
    const a=add(sprays,grid(4,4,(x,y)=>[(x-.5)*(.59-.24*y),.83*y,.11*sin(x*3.14)+.134*y*y]),needle,...b);
    a.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(...tip).sub(new T.Vector3(...b)).normalize());a.rotateY(k*1.38+r()*.36);
   }
  }
 }
 batch(sprays);batch(pine);const litter=node(o);
 for(let j=0;j<54;j++){let x=r()*4.71,z=r()*2.6-1.3;shaft(litter,j%3?sap:bark,[x,.014,z],[x+.22*r(),.008,z+.22*r()],.011+.014*r(),.004,5)}batch(litter);
 return(e,t)=>{let w=width(e.target);o.position.x=-5.75*w;
 for(let j=0;j<12;j++){let f=(j+.5)/12,d=clamp(sin(e.tilt)**9)*clamp(1+e.y*3);stamp(j,5.35*w*f,0,0,d*1.14,d*(1.04-.51*f))}
 pine.position.y=e.y;pine.scale.y=w;pine.rotation.z=-e.tilt;litter.scale.x=w;litter.visible=t>1.19&&e.y>-.25;litter.position.y=.25*abs(sin(19*(t-1.19)))*exp(-6*max(0,t-1.19));};
}
export function festival(o){
 const fire=cloud(o),mist=cloud(o),rng=random(921),p=new T.Vector3(),v=new T.Vector3();
 fire.mesh.material.blending=T.AdditiveBlending;fire.mesh.renderOrder=10;
 const colors=[[5.4,.23,.42],[4.7,2.6,.68],[.22,2.3,5.6],[1.54,5.12,2.8],[4.62,1.23,3.88]];
 const bursts=[[-9,12,29,.14],[7,13,31,.46],[.7,16,36,.82],[-5,11,26,1.25],[10,14,35,1.55]];
 const sparks=bursts.map((_,j)=>Array.from({length:78},(_,i)=>{
  let a=i*2.39996+j,b=j===1?.5:(i+.5)/78,y=2*b-1,rad=Math.sqrt(1-y*y),s=5.9+3.9*rng();
  return [s*rad*cos(a),s*(j===1?sin(a):y),s*(j===1?.2*sin(a):rad*sin(a)),1.07+rng()*.89,.087+rng()*.115,rng()];
 }));
 return(e,t)=>{o.updateWorldMatrix(true,false);e.flare=0;
  bursts.forEach(([x,y,z,delay],j)=>{let u=t-delay;if(u<-.36||u>2.44)return;const col=colors[j];
   if(u<0){p.set(x,y+u*31,z).applyMatrix4(o.matrixWorld);fire.push(p.x,p.y,p.z,.129,colors[1],.91,3,0,j,0,1,0,1.8,0);return}
   const energy=exp(-5.4*u);if(energy>e.flare){e.flare=energy;e.tint=col;e.origin=point(e.focus+z,x,y)}
   p.set(x,y,z).applyMatrix4(o.matrixWorld);fire.push(p.x,p.y,p.z,8,col,energy*.93,3,0,j,0,1);fire.push(p.x,p.y,p.z,2,[9,7,5],energy,3,0,j,0,1);
   for(let k=0;k<9;k++){p.set(x+u*(k%3-1.4),y+.9*u+sin(k*4)*u,z+k*.18).applyMatrix4(o.matrixWorld);mist.push(p.x,p.y,p.z,1+u*3.2,[.25,.199,.26],.084*(1-u/2.44),0,u/2.44,k*.21,k,1.19)}
   for(const [dx,dy,dz,life,size,seed] of sparks[j]){
    const f=u/life;if(f>=1)continue;const drag=1.63*exp(-1.43*u),l=(1.63-drag)/1.43,gravity=j===2?3.45:1.82;
    p.set(x+dx*l,y+dy*l-gravity*u*u,z+dz*l).applyMatrix4(o.matrixWorld);
    v.set(dx*drag,dy*drag-2*gravity*u,dz*drag).applyQuaternion(o.parent.quaternion);
    const fade=(1-f*f)*(.76+.24*cos(24*u+seed*41)),rgb=seed>.83?colors[1]:col;
    fire.push(p.x,p.y,p.z,size*1.95,rgb,fade,3,f,seed,0,1);
    for(let k=0;k<3;k++){let a=.12*(k+.5);fire.push(p.x-v.x*a,p.y-v.y*a-gravity*a*a,p.z-v.z*a,size*(1.35-.19*k),rgb,fade*(.88-.25*k),3,f,seed,0,1,v.x*.214,(v.y+gravity*a*2)*.214,v.z*.214)}
   }
  });fire.flush();mist.flush();
 }
}

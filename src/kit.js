import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
export const TAU=2*Math.PI,V=T.Vector3,vec=(...v)=>new V(...v),clamp=(x,l=0,h=1)=>Math.max(l,Math.min(h,x)),mix=(a,b,x)=>a+(b-a)*x;
export function random(seed=250){return ()=> (seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296}
export const mat=(color,r=.52,m=.02,etc={})=>new T.MeshStandardMaterial({color,side:T.DoubleSide,roughness:r,metalness:m,...etc});
export const lit=(color,power=1)=>new T.MeshBasicMaterial({color:new T.Color(color).multiplyScalar(power),side:T.DoubleSide});
export function grid(n,m,fn,flip=false){let pos=[],uv=[],idx=[];for(let y=0;y<=m;y++)for(let x=0;x<=n;x++){let p=fn(x/n,y/m,x,y);pos.push(p[0],p[1],p[2]);uv.push(p[3]??x/n,p[4]??y/m);let i=y*(n+1)+x;if(x*y)idx.push(i-n-2,i-n-1,i,i-n-2,i,i-1)}let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(flip?idx.reverse():idx);g.computeVertexNormals();return g}
export function add(parent,g,m,x=0,y=0,z=0){let o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=!m.isMeshBasicMaterial;o.receiveShadow=true;parent.add(o);return o}
export function line(parent,points,r,m,closed=false,n=5){let c=new T.CatmullRomCurve3(points.map(p=>new V(...p)),closed);return add(parent,new T.TubeGeometry(c,Math.max(points.length*2,8),r,n,closed),m)}
export function ring(parent,profile,m,x,y,z,axis='x',count=40){return add(parent,grid(count,profile.length-1,(u,v,i,j)=>{let [r,h]=profile[j],a=Math.cos(u*TAU)*r,b=Math.sin(u*TAU)*r;return axis==='x'?[h,a,b]:axis==='z'?[a,b,h]:[a,h,b]}),m,x,y,z)}
export function bevel(parent,x,y,z,w,h,d,m,b=.02){b=Math.min(b,w*.4,h*.4,d*.4);let shape=new T.Shape(),a=w/2,c=h/2;shape.moveTo(-a+b,-c+b);shape.lineTo(a-b,-c+b);shape.lineTo(a-b,c-b);shape.lineTo(-a+b,c-b);shape.closePath();let g=new T.ExtrudeGeometry(shape,{depth:d-b*2,bevelEnabled:true,bevelSegments:2,bevelSize:b,bevelThickness:b});g.center();return add(parent,g,m,x,y,z)}
export function batch(parent){let groups=new Map();for(let o of [...parent.children]){if(!o.isMesh)continue;o.updateMatrix();let g=o.geometry.clone().applyMatrix4(o.matrix);if(!g.index){g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i))}if(!groups.has(o.material))groups.set(o.material,[]);groups.get(o.material).push(g);parent.remove(o)}for(let [m,arr] of groups)add(parent,mergeGeometries(arr),m);return parent}
export function canvas(w,h=w){let el=document.createElement('canvas');el.width=w;el.height=h;return el.getContext('2d',{willReadFrequently:true})}
export function tex(ctx,repeat=false){let t=new T.CanvasTexture(ctx.canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;if(repeat)t.wrapS=t.wrapT=T.RepeatWrapping;return t}
export function dispose(root){
 const done=new Set();function drop(o){if(!o||done.has(o))return;done.add(o);o.dispose()}
 root.traverse(o=>{
  if(o.isInstancedMesh)drop(o);drop(o.geometry);o.userData.lods?.forEach(drop);
  const m=o.material;if(!m||done.has(m))return;
  for(const k of ['map','normalMap','roughnessMap','metalnessMap','bumpMap','emissiveMap','alphaMap']){
   const t=m[k];if(t&&!t.userData.fleet&&!t.userData.gridOwner)drop(t)
  }
  drop(m)
 });root.removeFromParent()
}

// Register the mouth before merging the unchanged pipe mesh into the body.
export function tailpipe(parent,profile,m,x,y,z,axis,count){
 (parent.userData.outlets??=[]).push(new T.Vector3(x,y,z+Math.min(...profile.map(row=>row[1]))-.016));
 return ring(parent,profile,m,x,y,z,axis,count);
}

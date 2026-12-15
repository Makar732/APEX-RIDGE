import {litter} from './loam.js';
import {portal} from './portal.js';
import {lightPass} from './alpine.js';
import {dapple,forestAir} from './sunbreak.js';
import {surface,rockMaterial,photo,groundContact} from './surfaces.js';
import {terrain,landscape} from "./land.js";
import * as T from "three";
const { sin, cos, abs, max, min, pow } = Math,
  V = T.Vector3,
  C = T.Color;
let seed = 381;
const rnd = () =>
  (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
import {road,angle,align,route,delta,onDeck,wrap,width,puddle} from './routes.js';
export {road,angle,align};
export const sunDir = new V(-.838,.093,.545).normalize();
export function world(scene, assets) {
  const chunks = [];
  const add = (o) => {
    scene.add(o);
    return o;
  };
  function standard(params) {
    return new T.MeshStandardMaterial({ side: T.DoubleSide, ...params });
  }
  seed=381;let type=assets;
 // Roughness follows the existing driving surface; no changes to tyre contacts.
 let moisture;
 if(type===1){
  const N=384,raw=new Uint8Array(N*N*4);
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
   const z=y*13.5/N,w=(x/N-.5)*10.24,k=puddle(z,w)?71:255;
   raw.fill(k,(y*N+x)*4,(y*N+x+1)*4);
  }
  moisture=new T.DataTexture(raw,N,N);moisture.repeat.set(1/10.24,1/13.5);moisture.offset.x=.5;
  moisture.wrapS=moisture.wrapT=T.RepeatWrapping;moisture.magFilter=T.LinearFilter;moisture.minFilter=T.LinearMipMapLinearFilter;moisture.generateMipmaps=true;moisture.needsUpdate=true;
 }
 const asphalt=surface(type,route.length,moisture),gravel=asphalt;
 if(!type)asphalt.userData.bore=true;
 const concrete=photo('concrete',true);concrete.repeat.set(.67,.48);
  function strip(start, end, step, profile, mat, paint, point = road) {
    let pos = [],
      uv = [],
      idx = [],
      col = [],
      n = profile.length,
      N = Math.ceil(abs(end - start) / step);
    for (let i = 0; i <= N; i++) {
      let s = start + ((end - start) * i) / N;
      profile.forEach(([w, h], j) => {
        let id = i * n + j,
          p = point(s, w, h);
        pos.push(p.x, p.y, p.z);
        if(mat.userData.road){
          const u=abs(w),a=s*6.2831853/route.length;
          const flank=u<7.8?u:type===2?u:7.8-1.18*(.5-.5*cos((u-7.8)*1.89));
          const warp=type!==0?0:sin(a*17)*.08+sin(a*41)*.048+min(1,u*.14)*sin(a*97)*.05;
          uv.push(Math.sign(w)*flank+warp,s+(type!==0?0:1.12*sin(a*13)+.37*sin(a*36)+.12*sin(w*1.48+a*26)));
        }else uv.push(w, s);
        if (paint) col.push(...paint(s, w, j, i));
        if (i && j) idx.push(id - n - 1, id - 1, id, id - n - 1, id, id - n);
      });
    }
    const g = new T.BufferGeometry();
    for (let [key, data, num] of [
      ["position", pos, 3],
      ["uv", uv, 2],
      ["color", col, 3],
    ])
      if (data.length)
        g.setAttribute(key, new T.Float32BufferAttribute(data, num));
    if(type===0&&mat.userData.bore){
      // Exact metrical coordinate for the light field (the asphalt UVs are warped).
      const chain=new Float32Array(pos.length/3);
      for(let i=0;i<=N;i++)chain.fill(start+(end-start)*i/N,i*n,(i+1)*n);
      g.setAttribute('station',new T.BufferAttribute(chain,1));
    }
    g.setIndex(idx);
    g.computeVertexNormals();
    let o = add(new T.Mesh(g, mat));
    if(end-start>400){const index=g.index.array,extend=new index.constructor(index.length*2);extend.set(index);extend.set(index,index.length);g.setIndex(new T.BufferAttribute(extend,1));chunks.push({g,start,step:(end-start)/N,n:(n-1)*6,N})}
    o.receiveShadow = true;
    return o;
  }
  const grey = (a) => [a * 0.86, a * 0.98, a * 1.16];
  let start=0,end=route.length;
  strip(
    start,
    end,
    end/1160,
    Array.from({ length: type===1?41:21 }, (_, j) => [(j/(type===1?40:20)-.5)*10.24,0]),
    asphalt,
    (s, w) => {
      let u = abs(w);
      let a =
        1.05 +
        0.10 * sin(s * 0.13 + w) +
        0.12 * rnd() - (type===1?.27*Math.max(0,sin(s*.29+w*.35)+.34*sin(s*.47-w*1.8)):0) -
        0.33 *
          Math.exp(
            -(((abs(u - 2.25) - 0.96 + 0.13 * sin(s * 0.2)) / 0.24) ** 2),
          );
      if(type===1)a=.62+a*.35;return [a,a,a];
    },(s,w)=>road(s,w,type===1?-.033*Math.exp(-(((abs(abs(w)-2.24)-.95)/.34)**2)):0),
  );
  const paint = standard({
    vertexColors: true,
    roughness: 0.83,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -3,
  });
  groundContact(asphalt);groundContact(paint);
  const turf=type===2?null:new T.MeshLambertMaterial({map:photo('grass',true),side:T.DoubleSide,vertexColors:true});
  if(type===0){
   turf.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    vec3 chips=texture2D(map,vMapUv*2.31+vec2(.17,.05)).rgb;
    float dry=smoothstep(.03,.17,chips.g);
    diffuseColor.rgb*=mix(vec3(.61,.85,.84),vec3(1.17,1.06,.92),dry);`)};
   paint.userData.bore=true;lightPass(asphalt,1);lightPass(paint,2);lightPass(turf)}
  if(type===1){litter(turf);asphalt.userData.scree=turf.userData.soil}
  if(turf){turf.map.repeat.set(.184,.164);asphalt.userData.marginMap=turf.map}
  for (let sign of [-1, 1]) {
    const widths = type===2?[5.12,5.45,5.9,6.4,7,8,10,13,16,18,20]:[5.12,5.45,5.83,6.16,6.57,7.03];
    if(turf)strip(start,end,end/1160,[7.03,7.75,8.6,9.6,11,12.5,14,16,18,20].map(w=>[w*sign,0]),turf,
      (s,w)=>{const k=.84+.14*sin(s*.81+w)+.15*sin(s*.23-w*.12)+.12*rnd();return type===1?[k*.89,k*.88,k*.75]:[k*1.27,k*.98,k*.91]},
      (s,w)=>road(s,w,terrain(s,w,type)));
    strip(
      start,
      end,
      end/1160,
      widths.map((w) => [w * sign, 0]),
      gravel,
      (s,w)=>{const v=(.99+.13*sin(.25*s+w)+.13*rnd())*(1-.39*Math.exp(-(((abs(w)-5.94)/.37)**2)));return type===2?[.69,.77,.91]:[v,v,v]},
      (s,w)=>road(s,w,abs(w)<=5.12?0:terrain(s,w,type)));
    if(type===2){
      strip(start,end,1.06,[[5.18*sign,.008],[5.21*sign,.154],[5.26*sign,.179],[5.52*sign,.179],[5.56*sign,.093]],
       standard({map:concrete,vertexColors:true,roughness:.71}),s=>{let n=.68+.09*sin(s*17);if(s%3.19<.15)n=.14;return [n,n*.98,n*1.08]});
    }
    if(type!==1)
    for (let [w, width, gold] of [
      [4.62, 0.16, 0],
      [0.116, 0.102, 1],
    ])
      strip(
        start,
        end,
        0.47,
        [
          [sign * (w - width / 2), 0.007],
          [sign * (w + width / 2), 0.007],
        ],
        paint,
        () => {
          let a = 0.38 + rnd() * 0.38;
          return gold ? [a, 0.52 * a, 0.09 * a] : grey(a);
        },
      );
    if(type===0)for (let i = 0; i < 20; i++) {
      let s = i * 119 + 25;
      if (s > end) break;
      let a = i % 2 ? 1 : -1;
      if (sign !== a) continue;
      strip(
        s,
        min(s + 64, end),
        0.18,
        [
          [4.91 * sign, 0.004],
          [5 * sign, 0.05],
          [5.35 * sign, 0.075],
          [5.43 * sign, 0],
        ],
        paint,
        (s) =>
          Math.floor(s / 1.65) % 2 ? [0.6, 0.048, 0.021] : [0.76, 0.74, 0.68],
      );
    }
  }
  // Rolled W beam with returns and reflective faces.
  let steel = standard({ color: type===1?0x605247:0x7a818e, metalness: type===1?.19:0.69, roughness: 0.38 });
  const rail = [
    [-5.94, 0.48],
    [-5.84, 0.51],
    [-5.78, 0.57],
    [-5.78, 0.63],
    [-5.86, 0.71],
    [-5.86, 0.74],
    [-5.78, 0.81],
    [-5.78, 0.87],
    [-5.86, 0.93],
    [-5.96, 0.95],
    [-6, 0.91],
  ];
  // Forest only: the rail is cosmetic. Leave road widths and wall contacts unchanged.
  if(type===1){
    const map=photo('rail',true);map.repeat.set(.5,1.4);
    const plank=standard({map,color:0xb09979,roughness:.97});
    for(const side of [-1,1]){
      dapple(plank);const profile=[[5.84,.34],[5.84,.47],[5.93,.47],[5.93,.34],[5.84,.34]];
      const board=strip(0,end,.8,profile.map(([x,y])=>[x*side,y]),plank);
      const uv=board.geometry.attributes.uv;
      for(let j=0;j<uv.count;j++)uv.setXY(j,uv.getY(j),[0,.13,.22,.35,.44][j%5]);
      board.castShadow=true;
    }
  }else{
  strip(0,end,.8,rail,steel).castShadow=true;strip(0,end,.8,rail.map(([x,y])=>[-x,y]),steel).castShadow=true;
  }
  function profiles(paths, material) {
    let xyz = [],
      ids = [];
    for (let path of paths) {
      let { s, w, shape, lo, hi } = path;
      let n = shape.length,
        off = xyz.length / 3;
      for (let h of [lo, hi])
        for (let [u, v] of shape) xyz.push(...road(s + v, w + u, h).toArray());
      for (let j = 0; j < n; j++) {
        let a = off + j,
          b = off + ((j + 1) % n);
        ids.push(a, a + n, b, b, a + n, b + n);
        if (j > 1) ids.push(off + n, off + j - 1 + n, a + n);
      }
    }
    let g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
    g.setIndex(ids);
    if(paths.length>50){const ix=g.index.array,ext=new ix.constructor(ix.length*2);ext.set(ix);ext.set(ix,ix.length);g.setIndex(new T.BufferAttribute(ext,1));chunks.push({g,start:0,step:route.length/paths.length,n:ids.length/paths.length,N:paths.length})}
    g.computeVertexNormals();
    let o = add(new T.Mesh(g, material));
    o.castShadow = true;
  }
  let posts = [],
    caps = [];
  for (let s = 0; s < end; s += 3) {
    posts.push({
      s,
      w: -6,
      shape: [
        [-0.08, -0.08],
        [0.08, -0.08],
        [0.08, 0.08],
        [-0.08, 0.08],
        [-0.08, 0.054],
        [0.05, 0.054],
        [0.05, -0.054],
        [-0.08, -0.054],
      ],
      lo: -0.26,
      hi: 0.93,
    });
    if (s % 9 === 0)
      caps.push({
        s,
        w: -5.765,
        shape: [
          [-0.04, -0.08],
          [0.06, 0],
          [-0.04, 0.08],
        ],
        lo: 0.71,
        hi: 0.86,
      });
  }
  if(type===1){
   const wood=standard({color:0x584533,roughness:.99});
   dapple(wood);for(const side of [-1,1])profiles(posts.filter((p,i)=>i%2===0).map(p=>({...p,w:side*5.99,hi:.57,shape:p.shape.slice(0,4)})),wood);
  }else{
  profiles(posts, steel);profiles(posts.map(p=>({...p,w:-p.w})),steel);
  profiles(caps, standard({ color: 0xff6218, emissive: 0x992000, emissiveIntensity: 0.72, roughness: 0.42, metalness: 0.25 }));

}
const [A,B]=route.tunnel;let portalTick;
 if(B>A){
 const path=Array.from({length:33},(_,i)=>{let a=i/32*Math.PI;return [-6.52*cos(a),3.42+3.62*sin(a)]});path.unshift([-6.52,-.45]);path.push([6.52,-.45]);
 if(!type)portalTick=portal(scene,path);else{
 const wall=standard({map:concrete,color:0x666980,roughness:.82});strip(A,B,1.26,path,wall).castShadow=true;
 for(let i=A;i<B+1;i+=8)strip(i,i+.52,.52,path.map(([w,h])=>[w*.975,h*.96]),steel);
 for(let j of [-1,1]){strip(A,B,.6,[[j*6.12,2.4],[j*6.12,2.55]],standard({emissive:type===2?0x873bfe:0xff873a,emissiveIntensity:2}));strip(A,B,.65,[[j*2.3,6.25],[j*2.11,6.27]],standard({emissive:0xffeca1,emissiveIntensity:2.8}))}
 for(let loc of [A,B]){
 const surround=standard({map:concrete,color:type===2?0x52526b:0x89817e,roughness:.84});
 const light=standard({emissive:type===2?0x39b5ff:0xffcd76,emissiveIntensity:1.72});
 const offset=loc===A?-.35:.35;
 strip(loc,loc+offset,.45,path,surround,undefined,(s,w,h)=>road(s,w*(1+.12*(s-loc)/offset),h*(1+.089*(s-loc)/offset)));
 strip(loc+offset,loc+offset*1.06,.5,path,light,undefined,(s,w,h)=>road(s,w*(1.12+.017*((s-loc)/offset-1)/.06),h*(1.089+.015*((s-loc)/offset-1)/.06)));
 strip(loc+1.06*offset,loc+1.28*offset,.6,path,surround,undefined,(s,w,h)=>{let t=((s-loc)/offset-1.06)/.22;return road(s,w*(1.137+.865*t),h*1.104+t*(12-h*1.104)*Math.max(0,1-(Math.abs(w)/6.52)**8))});
 }

 }
 }
 let [a,b]=route.bridge;
 if(a<b){strip(a,b,1,[[-6.3,0],[-6.3,-1.3],[6.3,-1.3],[6.3,0]],steel);for(let k of [-1,1])strip(a,b,.9,[[k*5.94,1.12],[k*5.94,1.23]],standard({emissive:type===2?0x37cfff:0xff8b37}))}
 if(type===1){
 // Preserve the ford surface and footprint. Grade the water to a broken,
 // shallow edge, rather than a straight blue rectangle across the track.
 const water=standard({map:photo('grain',true,true),color:0x494b36,roughness:.158,metalness:0,envMapIntensity:.38});
 water.onBeforeCompile=sh=>{
  sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>',`
  vec2 metres=vMapUv;
  float sediment=texture2D(map,metres*.078).r;
  float fine=texture2D(map,metres*.61).r;
  float bank=min(min(metres.y-397.,422.-metres.y),6.44-abs(metres.x));
  float edge=bank-.62+.54*sin(metres.x*2.3+metres.y*.65)+3.85*(sediment-.5)+.38*(fine-.5);
  if(edge<.03)discard;
  float deep=smoothstep(.02,1.33,edge);
  diffuseColor.rgb*=mix(1.25+sediment,.46+.42*fine,deep);
  float ripples=sin(41.*metres.y+3.*sin(metres.x*3.2)+fine*1.7)*(1.-smoothstep(.024,.105,fwidth(metres.y)));
  diffuseColor.rgb*=1.+.15*ripples;`)
  .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
   roughnessFactor+=.46*(1.-deep)+.064*fine;`)
  .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   normal=normalize(normal+vec3(fine-.5,sediment-.5+.083*ripples,.0)*.107);`)
  .replace('#include <opaque_fragment>',`#include <opaque_fragment>
   #ifndef TONE_MAPPING
   gl_FragColor.a=1.-.91*deep;
   #endif`);
 };groundContact(water);strip(397,422,.5,[[-7,.042],[-3,.05],[0,.068],[3,.05],[7,.042]],water);}
 const landscapeTick=landscape(scene,type),air=type===1?forestAir(scene):null;
 if(air){dapple(asphalt,1);dapple(turf)}
 return (s,q,time,ai,speed=0,x=0)=>{s=wrap(s);portalTick?.(s);air?.(s,q,time,ai,speed,x);for(let c of chunks){let lo=s-[95,141,180][q],hi=s+[155,216,280][q];let i=Math.floor(lo/c.step),count=Math.ceil(hi/c.step)-i;c.g.setDrawRange(c.n*((i+c.N)%c.N),c.n*count)}landscapeTick(s,q,time,ai,speed)}
}

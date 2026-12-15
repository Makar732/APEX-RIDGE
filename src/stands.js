import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {grid,TAU,random} from './kit.js';
const {cos,sin,abs,PI}=Math;
// Shared tailored silhouettes, Y-up. The additional vertex data describes
// rigid head, shoulders, elbows and fabric panels; there is no per-person rig.
function pattern(style,close){
 const pieces=[];
 function join(g,zone,pigment){
  const n=g.attributes.position.count,a=new Float32Array(n*2);for(let j=0;j<n;j++){a[j*2]=zone;a[j*2+1]=pigment}g.setAttribute('seam',new T.BufferAttribute(a,2));pieces.push(g);
 }
 function cut(rows,col,bone=0,n=close?9:6){join(grid(n,rows.length-1,(u,v,i,j)=>{let [y,x,z,w,d]=rows[j];return [x+w*cos(TAU*u),y,z+d*sin(TAU*u)]},true),bone,col)}
 function ell(x,y,z,w,h,d,col,bone=0,n=7){join(new T.SphereGeometry(1,n,close?5:3).scale(w,h,d).translate(x,y,z),bone,col)}
 const W=[.237,.208,.255,.215][style],hat=style===1||style===2,long=style===3;
 cut([[.804,0,-.013,W*.78,.123],[.882,0,-.01,W*.91,.135],[.99,.012,0,W*.82,.122],[1.04,.009,.005,W*.87,.125],[1.236,0,.019,W*.94,.143],[1.338,0,.018,W,.117],[1.396,0,.031,.104,.092],[1.421,0,.033,.079,.08]],0);
 cut([[1.33,0,.026,.071,.062],[1.499,0,.041,.052,.059]],1);
 cut([[1.403,0,.093,.039,.042],[1.445,0,.068,.079,.092],[1.519,0,.057,.091,.103],[1.612,0,.051,.088,.099],[1.663,0,.045,.055,.062]],1,3,close?12:7);
 ell(0,1.596,.021,.102,.097,.116,2,3);if(long)ell(0,1.487,-.035,.119,.177,.083,2,3);
 if(hat){ell(0,1.624,.046,.113,.082,.123,style===1?0:4,3);ell(0,1.608,.169,.105,.013,.079,4,3)}
 if(close){
  if(style===0||style===3){
   ell(0,1.638,.067,.089,.045,.095,2,3);
   for(let d of [-1,1])ell(.084*d,1.57,.052,.018,.061,.058,2,3);
  }
  ell(0,1.505,.155,.016,.027,.022,1,3,5);ell(0,1.464,.153,.028,.007,.008,6,3,5);
  if(style===2)ell(0,1.441,.097,.071,.047,.052,2,3);
  if(!long)cut([[1.348,0,.04,.127,.105],[1.42,0,.052,.107,.083]],4);
  if(style!==1)join(new T.BoxGeometry(.012,.526,.009).translate(0,1.122,.15),0,4);
  if(style===0||style===2)join(new T.BoxGeometry(.075,.037,.009).translate(.086,1.256,.151),0,5);
  if(style===3)ell(-.146,.977,.115,.092,.087,.066,4);
 }
 for(let d of [-1,1]){
  const x=d*.102,t=d*(.149-.012*style),sx=d*(W-.027);
  cut([[.063,t,-.031,.058,.062],[.422,t,.029,.075,.084],[.496,t,.034,.076,.075],[.77,x,-.015,.088,.112],[.926,x,-.014,.101,.111]],3,0,close?8:5);ell(t,.065,.026,.067,.061,.137,style===3?5:4,0,6);
  cut([[.963,d*.246,.042,.052,.053],[1.144,d*.24,.017,.064,.065],[1.285,sx,.012,.078,.085],[1.344,sx,.016,.062,.068],[1.357,sx,.015,.022,.034]],0,d);
  cut([[.704,d*.254,.103,.035,.042],[.881,d*.259,.077,.047,.056],[1.024,d*.245,.04,.055,.058]],style%2?1:0,d*2);ell(d*.254,.676,.112,.038,.068,.043,1,d*2,6);
  if(close){
   if(style===0||style===1){
    ell(d*.139,1.034,.108,.047,.031,.025,4);
    join(new T.BoxGeometry(.021,.337,.015).translate(.16*d,1.197,.128),0,4);
   }
   if(style===3)ell(d*.242,.735,.107,.047,.023,.05,4,d*2);
   ell(d*.091,1.51,.046,.016,.033,.021,1,3,5);
   ell(d*.038,1.54,.156,style===1?.042:.015,style===1?.021:.009,.008,4,3,6);
   ell(d*.037,1.558,.155,.023,.005,.006,2,3,5);
   if(style===0)ell(d*.247,1.151,.023,.071,.031,.077,5,d,6);
   if(style===2&&d===1)join(new T.BoxGeometry(.074,.16,.012).translate(.247,.63,.148),2,4);
  }
 }
 return mergeGeometries(pieces);
}
export function fans(stand,rows,time,roar,z){
 const meshes=[],rng=random(z*71),sets=Array.from({length:8},()=>[]);
 for(const [x,y,s,h,p] of rows){if(x>=3.8&&rng()>.65)continue;sets[(x>1.8?4:0)+Math.floor(4*rng())].push([x,y,s,h,p])}
 const palette=[0x252c36,0xa72a20,0xddd8cb,0x285483,0xc08a36,0x3a4d40,0x202324,0x7b2635,0x147e89,0x85847b,0x48526a,0xd95321];
 const material=new T.MeshLambertMaterial({side:T.DoubleSide});
 material.onBeforeCompile=sh=>{
  Object.assign(sh.uniforms,{cheer:roar,clockFan:time});
  sh.vertexShader=`attribute vec2 seam;attribute vec4 guest;attribute vec3 jacket;uniform float cheer,clockFan;varying vec3 wardrobe;varying vec3 foldP;
  mat2 turnFan(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
  vec3 motion(vec3 p,float weight){
   float ph=guest.x,role=guest.y,t=clockFan*(.83+.47*guest.z)+ph;
   float up=clamp(cheer*1.22+guest.w*.52-.22,0.,1.);
   if(seam.x==3.){p.xz=turnFan(.19*sin(1.81*t)+.41*cheer*sin(2.*t))*(p.xz-vec2(0.,.05))+vec2(0.,.05);}
   else if(abs(seam.x)>.5){
    float signArm=sign(seam.x),applause=1.-step(.32,role),wave=step(.32,role)*step(.71,role+signArm*.18);
    float gesture=wave*up*(1.93+.24*sin(5.*t));
    if(abs(seam.x)>1.5){vec3 elbow=vec3(signArm*.246,.991,.044);p-=elbow;
     p.xy=turnFan(-signArm*(applause*(.64+.21*sin(t*13.))+.12*wave*sin(t*6.)))*p.xy;
     p.yz=turnFan(-.4-1.23*applause-gesture*.36)*p.yz;p+=elbow;}
    p.yz=turnFan(-.08-applause*1.06-gesture-.12*sin(t*3.))*(p.yz-vec2(1.305,.017))+vec2(1.305,.017);
    p.xy=turnFan(signArm*gesture*.094)*(p.xy-vec2(signArm*.2,1.305))+vec2(signArm*.2,1.305);
   }
   p.x+=.033*sin(t*1.77)*weight;p.y+=max(0.,sin(t*5.))*.038*up*weight;p.z+=.056*weight*(sin(ph)+cheer);
   if(position.y<.81&&seam.x==0.)p.z+=sign(position.x)*(.051+.06*cos(ph))*(1.-smoothstep(.07,.81,position.y));
   return p;
  }\n`+sh.vertexShader.replace('#include <begin_vertex>',`vec3 transformed=motion(position,smoothstep(.59,1.48,position.y));
   foldP=position;vec3 skin=mix(vec3(.217,.09,.05),vec3(.855,.51,.312),guest.z);
   wardrobe=seam.y<.5?jacket:seam.y<1.5?skin:seam.y<2.5?mix(vec3(.022,.014,.012),vec3(.33,.169,.066),pow(guest.w,3.)):seam.y<3.5?mix(vec3(.017,.022,.032),vec3(.085,.118,.16),guest.w):seam.y<4.5?vec3(.013,.012,.015):seam.y<5.5?vec3(.84,.807,.744):vec3(.18,.051,.037);`);
  sh.fragmentShader='varying vec3 wardrobe;varying vec3 foldP;\n'+sh.fragmentShader.replace('#include <color_fragment>',`float pleats=sin(foldP.y*88.+sin(17.*foldP.x)+foldP.z*18.)+.5*cos(foldP.x*91.+24.*foldP.y);
  diffuseColor.rgb*=wardrobe*mix(.62,1.,smoothstep(.07,1.36,foldP.y))*(1.+.085*pleats*(1.-smoothstep(1.29,1.43,foldP.y)));
  if(foldP.y>1.4)diffuseColor.rgb*=1.-.24*exp(-abs(foldP.y-1.55)*48.);`);
 };
 sets.forEach((set,i)=>{if(!set.length)return;let g=pattern(i%4,i<4),o=new T.InstancedMesh(g,material,set.length),data=[],colors=[],m=new T.Object3D();
  set.forEach(([x,y,s,h,p],j)=>{m.position.set(x+.155*(rng()-.5),y,s+.092*sin(p));m.rotation.y=-PI/2+.4*sin(p)+s*.026;m.scale.set(.91+rng()*.14,.82+.145*h+.087*sin(p*3)-.041*x,.98);m.updateMatrix();o.setMatrixAt(j,m.matrix);data.push(p,rng(),rng(),rng());colors.push(...new T.Color(palette[Math.floor(rng()*palette.length)]).toArray())});
  g.setAttribute('guest',new T.InstancedBufferAttribute(new Float32Array(data),4));g.setAttribute('jacket',new T.InstancedBufferAttribute(new Float32Array(colors),3));o.computeBoundingSphere();o.boundingSphere.radius+=1;o.receiveShadow=true;stand.add(o);meshes.push(o);
 });return flag=>{for(let mesh of meshes)mesh.visible=flag};
}

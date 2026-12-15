import {fans} from './stands.js';
import * as T from 'three';
import {canvas,tex,random} from './kit.js';
import {delta} from './routes.js';
// Общий атлас рисуется один раз. Столбцы — разные зрители, строки — позы.
let sheet;
function atlas(){
 if(sheet)return sheet;
 const c=canvas(96*16,160*8),rnd=random(934);
 const tops=['#f64229','#07538b','#f3f4e8','#f4b825','#1c2538','#9d2526','#107769','#ceb497','#292946','#9ebee2','#cc4b84','#373733','#2e7daf','#24996c','#e97528','#654e93'];
 const dot=(x,y,w,h,col)=>{c.fillStyle=col;c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fill()};
 const line=(x,y,u,v,w,col)=>{c.lineWidth=w;c.strokeStyle=col;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()};
 const shade=(x,w,color)=>{const g=c.createLinearGradient(x-w,0,x+w,0);g.addColorStop(0,color);g.addColorStop(.38,color);g.addColorStop(1,'#191729');return g};
 for(let i=0;i<16;i++){
 const skin=['#edb48b','#d19770','#965b3f','#f4c6a1','#794631'][i%5],hair=['#201a19','#bf7947','#462e27','#d8c18d','#302428','#362922'][i%6],tee=tops[i],pants=['#202633','#374e69','#484039','#687581'][i%4],w=12+4*rnd(),profile=i%3-1;
 for(let j=0;j<8;j++){
 c.save();c.translate(i*96+48,j*160);c.lineCap='round';
 const raised=j>=4,phase=(j%4)*Math.PI/2,lean=raised?2*Math.sin(phase):.7*Math.cos(phase),hip=raised?98:101;
 for(const d of [-1,1]){
 let x=d*(8+i%4);line(d*6,hip,x,125,12,pants);line(x,125,x*1.22,151,10,shade(x,7,pants));line(x*1.22,154,x*1.22+d*5,154,6,i%3?'#d6d4c7':'#1a171a');
 }
 c.translate(lean,hip-100);
 for(const d of [-1,1]){
 const up=raised&&(i%3===0||d===(i%2?1:-1)),ex=d*(up?26:19),ey=up?42:81,hx=up?ex+10*Math.sin(phase+d):d*12,hy=up?20+5*Math.cos(phase):i%4===1?60:94+2*Math.sin(phase);
 line(d*w*.8,65,ex,ey,10,tee);line(ex,ey,hx,hy,6,i%4===3?tee:skin);dot(hx,hy,4,5,skin);
 if(i%4===1&&!up)line(hx-2,hy-3,hx+2,hy-1,8,'#242431');
 }
 c.fillStyle=shade(0,w,tee);c.beginPath();c.moveTo(-w,62);c.lineTo(0,56);c.lineTo(w,62);c.lineTo(w*.81,102);c.lineTo(-w*.84,102);c.closePath();c.fill();
 if(i%3===0){line(-w*.81,71,w*.69,71,4,'#fff7da');line(-w*.8,77,w*.69,77,2,'#262838')}
 if(i%3===1){line(-w*.6,61,7,98,3,'#20202a');dot(7,93,6,7,'#303448')}
 dot(0,57,4,6,skin);if(i%4===2)dot(-2,52,10,15,hair);
 dot(0,46,8.3,10.5,shade(0,12,skin));dot(-1,40,8.6,5,hair);
 if(i%4===0){dot(0,40,9,6,tee);line(-8,42,10,42,2.5,tee)}
 c.translate(profile*2,0);if(i%4===1)line(-5,46,5,46,4,'#171d29');else for(let d of [-1,1])dot(d*3,46,1.1,.9,'#251a1a');
 dot(0,52,2.5,raised?2:.7,'#69352d');if(i%5===1)dot(0,54,5,2,hair);c.restore();
 }}
 sheet=tex(c);sheet.anisotropy=1;return sheet;
}
export function audience(stand,z,rows){
 const geometry=new T.PlaneGeometry(1.23,2.04),material=new T.MeshBasicMaterial({map:atlas(),alphaTest:.4,toneMapped:false});
 const spectators=new T.InstancedMesh(geometry,material,rows.length);stand.add(spectators);spectators.frustumCulled=false;
 const ids=new Float32Array(rows.length*3),m=new T.Matrix4();
 rows.forEach(([x,y,s,h,p],i)=>{spectators.setMatrixAt(i,m.makeTranslation(x,y,s));ids.set([Math.floor(p*81)%16,p,.87+(h-.82)*.43],3*i)});
 geometry.setAttribute('viewer',new T.InstancedBufferAttribute(ids,3));
 const time={value:0},roar={value:0};
 material.onBeforeCompile=shader=>{
  shader.uniforms.fanTime=time;shader.uniforms.cheer=roar;
  shader.vertexShader='attribute vec3 viewer; uniform float fanTime,cheer;\n'+shader.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
    float phase=viewer.y*11.+fanTime*(4.+mod(viewer.x,4.));
    float up=step(.83,cheer+sin(phase*.33)*.31+fract(viewer.y*4.)*.68);
    float frame=mod(floor(phase),4.)+4.*up;
    vMapUv=(vec2(viewer.x,7.-frame)+uv)/vec2(16.,8.);
  `).replace('#include <project_vertex>',`
    vec4 mvPosition=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
    mvPosition.xy+=vec2(position.x+.025*sin(phase),position.y+1.02+up*.106*max(0.,sin(phase)))*viewer.z;
    gl_Position=projectionMatrix*mvPosition;
  `);
 };
 const detailed=fans(stand,rows,time,roar,z);let close=false,last=0;
 return (s,q,t,ai,speed)=>{
 stand.visible=Math.abs(delta(s-z))<[74,115,160][q];if(!stand.visible)return;
 const pulse=(pos,v)=>Math.min(1,Math.abs(v)/12)*Math.max(0,1-Math.abs(delta(pos-z))/34);
 let strength=pulse(s,speed);if(ai)for(const a of ai)if(!a.finish)strength=Math.max(strength,pulse(a.z,a.v));
 roar.value=Math.max(strength,roar.value-Math.max(0,t-last)*.58);last=t;time.value=t;
 close=Math.abs(delta(s-z))<[19,33,46][q]+(close?3:0);detailed(close);spectators.visible=!close;
 spectators.count=q?rows.length:Math.floor(rows.length*.59);
 };
}

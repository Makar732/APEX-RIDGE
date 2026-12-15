// Local cutouts drawn at load time. The leading edge of each spray starts at u=0.
import {canvas,tex,random,TAU} from './kit.js';
const {cos,sin}=Math;
export function spray(kind){
 const c=canvas(1024,768),r=random(69281+kind),fir=kind===1;
 function stroke(x,y,X,Y,w,color){c.lineWidth=w;c.strokeStyle=color;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke()}
 const tints=fir?['#345039','#496237','#58723e','#79924c','#869e59','#a5ad60']:['#39462f','#4e6539','#647644','#839752','#98a352','#b7bd6c'];
 function shoot(x,y,a,len,tone){
  const dx=cos(a),dy=sin(a),bend=(r()-.5)*.44;
  stroke(x,y,x+dx*len,y+dy*len,3.8,'#655037');
  for(let i=0;i<62;i++){
   const f=r(),b=a+bend*f+(i%2?1:-1)*(.24+r()*1.23),l=(fir?13:18)*(1.1+r()*1.65)*(1-.42*f),X=x+dx*len*f,Y=y+dy*len*f;
   stroke(X,Y,X+cos(b)*l,Y+sin(b)*l,.89+r()*2.2,tints[Math.max(0,Math.min(5,Math.floor(tone+r()*2.9+f*1.4)))]);
  }
 }
 const axis=u=>385+26*sin(u*5)-39*u;
 for(let j=0;j<17;j++){
  const f=j/17;stroke(f*892,axis(f),(j+1)*892/17+2,axis(f+1/17),18-15*f,'#503d2d');
  stroke(f*892,axis(f)-5,(j+1)*892/17+2,axis(f+1/17)-5,5-4*f,'#95785a');
 }
 for(let j=0;j<(fir?27:21);j++){
  const u=.105+j/(fir?29:23),side=j%2?1:-1,a=side*(.52+.74*r()),x=u*864,y=axis(u),L=Math.min(920-x,(105+r()*175)*(1-.57*u));
  stroke(x,y,x+L*cos(a),y+L*sin(a),8-4*u,'#634a30');
  const n=3+Math.floor(r()*4);for(let k=0;k<n;k++){
   const f=.23+.76*k/n,A=a+(k%2?.68:-.72)*r(),X=x+f*L*cos(a),Y=y+f*L*sin(a),l=Math.min(950-X,317-Math.abs(Y-384),44+64*r());
   if(l>9)shoot(X,Y,A,l,f*.76+.62*r()+u*.89-.56);
  }
 }
 for(let j=0;j<9;j++)shoot(780+r()*116,axis(.94),r()*1.6-.8,84,1.4);
 return tex(c)
}
export function shrub(dry){
 const c=canvas(768,640),r=random(dry?73:703);
 function twig(x,y,a,L,w,level){
  const X=x+L*cos(a),Y=y+L*sin(a);c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+L*cos(a+.14)*.57,y+L*sin(a+.14)*.57,X,Y);c.lineWidth=w;c.strokeStyle=level>1?'#614734':'#867046';c.stroke();
  if(level>0){for(let k=0;k<3;k++)twig(X,Y,a+(k-1)*(.42+.41*r())+(r()-.5)*.36,L*(.52+.23*r()),w*.56,level-1)}
  if(level>1)return;
  for(let i=0;i<9;i++){
   const f=r(),h=(dry?7:10)+r()*(dry?16:29),b=(i%2?1:-1)*(.31+1.18*r()),v=24+14*r()+10*(1-Y/640)-level*7,hue=(dry?44:68)+r()*21;
   c.save();c.translate(x+(X-x)*f,y+(Y-y)*f);c.rotate(a+b);c.scale(h,h*(.12+.32*r()));
   for(let d of [-1,1]){c.fillStyle=`hsl(${hue} ${dry?31:42}% ${v+d*5}%)`;c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(.46,d,1,.06);c.fill()}c.restore();
  }
 }
 for(let j=0;j<9;j++)twig(372+r()*45,639,-1.57+(r()-.5)*1.99,134+r()*81,9+r()*6,3);
 return tex(c)
}
// A curved sward with fine secondary blades, dark dead litter and flowering tips.
export function meadow(dry){
 const c=canvas(640,384),r=random(790);c.lineCap='round';
 for(let g=0;g<12;g++){
  const x=71+g*44+r()*35,H=64+265*r()**1.45,lean=98*(r()-.5),hue=(dry?39:66)+r()*19;
  for(let i=0;i<53;i++){
   const a=2*r()-1,X=x+23*a,h=H*(.41+.61*r())*(1-.48*a*a),w=.8+r()*2.4,k=X+lean+Math.min(96,h*.54)*a,top=382-h,l=32+r()*38;
   const G=c.createLinearGradient(0,380,0,top);G.addColorStop(0,'#69512c');G.addColorStop(.56,`hsl(${hue} 42% ${l*.78}%)`);G.addColorStop(1,`hsl(${hue-5} 42% ${l}%)`);
   c.fillStyle=G;c.beginPath();c.moveTo(X-w*.7,384);c.quadraticCurveTo(X+a*18,top-h*.26,k,top+h*.34*a*a);c.quadraticCurveTo(X+a*18+w,top-h*.23,X+w,384);c.fill();
   if(i%23===1){c.strokeStyle='#baa66d';c.lineWidth=1.4;c.beginPath();c.moveTo(k,top+h*.34*a*a);c.lineTo(k+8*a,top-14+h*.34*a*a);c.stroke()}
  }
 }return tex(c)
}

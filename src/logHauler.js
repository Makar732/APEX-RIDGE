import * as T from 'three';
import {add,mat,lit,ring,bevel,grid,batch,canvas,tex,random,line,TAU} from './kit.js';
import {shaft,node,shell} from './props.js';
import {photo} from './surfaces.js';
import {route} from './routes.js';
const {sin,cos}=Math;
export function hauler(o){
 const body=node(o),fittings=node(o),rubber=mat(0x17181a,.86),black=mat(0x212529,.57,.31),chrome=mat(0xb3bcc3,.234,.86),red=mat(0xaa251b,.29,.38),steel=mat(0x56606a,.39,.78),white=lit(0xf8f6db,3.3),brake=lit(0xff1c08,3.5),amber=lit(0xff8513,2.8),glass=new T.MeshPhysicalMaterial({color:0x163444,clearcoat:1,roughness:.12,metalness:.37,envMapIntensity:1.63,side:T.DoubleSide});
 const part=(m,x,y,z,w,h,l,r=.014,p=body)=>bevel(p,x,y,z,w,h,l,m,r);
 // Short-nose forestry rigid, stepped bonnet, wraparound windscreen and sleeper.
 shell(body,red,[[.934,.949,.76,2.67],[1.06,1.067,.68,2.98],[1.73,1.074,.683,2.95],[2.13,1.038,.78,2.87],[2.41,1.02,.79,1.91],[2.52,.76,.85,1.77],[3.07,.683,.83,1.66],[3.16,.57,.885,1.54]],.22,44);
 part(red,0,2.991,1.58,2.14,.143,1.239,.069);part(black,0,2.398,2.298,2.057,1.012,.093,.035).rotation.x=-.278;
 part(red,0,2.87,2.278,2.184,.078,.357,.03).rotation.x=-.14;
 part(black,0,.73,-.51,1.63,.34,5.3);part(steel,0,1.03,-1.112,2.34,.152,4.13);
 part(chrome,0,1.163,3.159,1.319,1.032,.102,.047);part(black,0,1.172,3.216,1.215,.924,.037,.016);
 for(let j=-9;j<=9;j++)part(chrome,j*.061,1.175,3.24,.023,.893,.029,.006,fittings);
 for(let j=0;j<4;j++)part(steel,0,.85+.222*j,3.26,1.19,.03,.025,.006);
 part(chrome,0,1.27,3.289,.154,.154,.052,.013).rotation.z=Math.PI/4;
 part(chrome,0,.505,3.16,2.226,.309,.194,.045);part(black,0,.32,3.15,2.1,.087,.2);
 part(black,0,.551,-3.101,2.321,.294,.16);part(steel,0,.294,-3.084,2.27,.111,.13);
 const wheels=[];
 for(let d of [-1,1]){
  part(glass,d*.496,2.4,2.36,.937,.9,.041,.018).rotation.x=-.28;
  part(glass,d*1.068,2.373,1.733,.052,.86,.979,.024).rotation.z=d*.064;
  part(red,d*1.056,2.376,1.373,.072,.874,.052);
  shaft(fittings,black,[d*.71,2.02,2.514],[d*.157,2.166,2.472],.014);
  part(chrome,d*1.08,1.797,1.386,.044,.045,.204);
  for(let h of [2.07,2.66])shaft(body,steel,[d, h,2.075],[1.27*d,h,2.04],.022);
  part(black,d*1.27,2.347,2.04,.182,.482,.141,.055);part(chrome,d*1.27,2.347,1.964,.15,.42,.016);
  part(red,d*.873,.942,2.68,.471,.608,.963,.096);part(chrome,d*.873,.91,3.15,.432,.265,.079,.032);
  part(black,d*.873,.91,3.196,.385,.211,.031);part(white,d*.861,.925,3.222,.308,.124,.017);part(amber,d*1.042,.912,3.225,.036,.172,.023);
  for(let y of [.48,.716,.926])part(steel,d*1.022,y,1.297,.282,.063,.687);
  shaft(body,chrome,[d*.953,.72,.673],[d*.953,3.265,.673],.089,.089,16);shaft(body,black,[d*.953,3.261,.673],[d*.953,3.27,.673],.067);
  shaft(body,chrome,[d*.883,.637,-.72],[d*.883,.637,.617],.241,.241,22);
  for(let z of [-.53,.404])shaft(body,steel,[d*.883,.637,z],[d*.883,.637,z+.067],.25,.25,18);
  part(steel,d*1.11,.97,-1.123,.1,.206,4.132);
  for(let z of [-2.96,-1.185,.718]){part(steel,d*1.134,1.997,z,.101,2.084,.129);part(amber,d*1.191,.99,z,.021,.049,.119)}
  for(let i=0;i<3;i++)shaft(body,i<2?brake:amber,[d*(.97-.181*i),.557,-3.18],[d*(.97-.181*i),.557,-3.22],.071,.071,16);
  part(rubber,d*.932,.383,-3.02,.406,.552,.064);
  for(let z of [-2.45,-1.382,2.137]){
   const a=node(o,.935*d,.486,z);wheels.push(a);
   const rim=(array,m)=>ring(a,array.map(([r,x])=>[r,x*d]),m,0,0,0,'x',32);
   rim([[.257,-.184],[.434,-.187],[.488,-.13],[.488,.121],[.445,.189],[.296,.198],[.268,.156],[.274,-.178]],rubber);
   rim([[0,.113],[.195,.136],[.234,.131],[.272,.188],[.296,.187],[.295,.147]],chrome);rim([[0,.228],[.108,.221],[.122,.134]],steel);
   for(let i=0;i<10;i++){let t=i*TAU/10;shaft(a,black,[d*.135,.208*cos(t),.208*sin(t)],[d*.15,.208*cos(t),.208*sin(t)],.026,.026,8);shaft(a,chrome,[d*.164,.123*cos(t),.123*sin(t)],[d*.21,.123*cos(t),.123*sin(t)],.014,.014,6)}batch(a);
  }
 }
 for(let i=-2;i<=2;i++)part(amber,.382*i,3.071,2.04,.145,.069,.2,.032);
 const bark=mat(0xa1856b,.98,0,{map:photo('pinBole',true)}),r=random(199);bark.map.repeat.set(1,3);
 let c=canvas(256);c.fillStyle='#c69a69';c.fillRect(0,0,256,256);for(let n=0;n<85;n++){c.strokeStyle=n>75?'#513427':'#83452087';c.beginPath();c.ellipse(122,132,1+n*1.56,1+n*1.48,.06*sin(n),0,TAU);c.stroke()}
 for(let i=0;i<6;i++){let a=i*3;c.beginPath();c.moveTo(128+cos(a)*124,128+sin(a)*124);c.lineTo(128+cos(a+.17)*66,128+sin(a+.17)*66);c.stroke()}
 const end=mat(0xffedde,.96,0,{map:tex(c)});
 for(let j=0;j<5;j++)for(let k=0;k<(j%2?4:5);k++){
  let x=(k-(j%2?1.5:2))*.415,y=1.325+.367*j,rad=.177+.029*r(),z=-3.026-.141*r();
  shaft(body,bark,[x,y,z],[x+.045*r(),y,.83],rad,rad*.92,14);
  for(let f of [z-.008,.839]){const cap=add(body,new T.CircleGeometry(rad*(f<0?.965:.905),16),end,x,y,f);cap.rotation.z=r()*TAU;cap.scale.y=.92+.08*r()}
 }
 for(let z of [-2.46,.213])line(body,[[-1.11,1,z],[-1.043,2.51,z],[-.87,2.942,z],[.87,2.942,z],[1.043,2.51,z],[1.11,1,z]],.027,black);
 batch(body);batch(fittings);if(route.id===2){const light=new T.SpotLight(0xffebc5,124,25,.36,.74,1.5);light.position.set(0,1,3.42);light.target.position.set(0,-.47,14);o.add(light,light.target)}
 return(e,t,gap)=>{o.position.x=e.x;o.rotation.y=e.turn;body.position.y=.016*sin(8*t);fittings.visible=gap<48;for(const w of wheels)w.rotation.x=e.travel/.486};
}

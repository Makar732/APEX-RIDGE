import {seam as line,mirror,handle,detailKit,steering,projector,bezel,squircle as sq,grille} from './coachTrim.js';
import {wrapEnds,fascia} from './nose.js';
import {fittings} from './panels.js';
import * as T from 'three';
import {TAU,grid,mat,lit,add,ring,tailpipe,batch,bevel,canvas,tex,clamp,mix} from './kit.js';
const {sin,cos,abs,min,max,sqrt,exp,PI}=Math;
const bell=(d,k)=>exp(-((d/k)**2));
const sample=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n));
// Longitudinal stations: distance, half width, spine, outer wing height.
const designs=[
 {body:[[-2.14,1.035,.912,.89],[-1.87,1.123,.94,.938],[-1.32,1.14,.919,.929],[-.76,1.095,.901,.91],[.33,1.013,.826,.849],[1.45,1.09,.683,.86],[1.82,1.05,.59,.701],[2.36,.946,.473,.481]],
 cabin:[[-1.84,.954,.864],[-.94,1.174,.71],[-.17,1.175,.685],[.04,1.16,.696],[1.39,.722,.855]],cuts:[-.944,-.045]},
 {body:[[-2.17,.792,.706,.63],[-1.93,.991,.809,.801],[-1.39,1.099,.854,.946],[-.75,.965,.831,.834],[.12,.929,.839,.801],[.81,1.004,.843,.878],[1.48,1.098,.833,.975],[2.07,.992,.757,.817],[2.4,.759,.593,.561]],
 cabin:[[-1.815,.849,.641],[-1.32,1.201,.647],[-.95,1.363,.611],[-.51,1.415,.597],[-.1,1.368,.608],[.235,1.228,.642],[.712,.843,.764]],cuts:[-1.174,.085]},
 {body:[[-1.916,.939,1.021,.979],[-1.72,1.003,1.027,1.02],[-1.314,1.064,1.015,1.029],[-.841,.998,.985,.971],[.52,.984,.956,.934],[1.49,1.063,.944,.971],[1.941,1,.89,.876],[2.14,.92,.831,.796]],
 cabin:[[-1.872,1.015,.896],[-1.614,1.611,.799],[-1.36,1.671,.768],[.155,1.644,.741],[.441,1.55,.76],[1.142,.968,.894]],cuts:[-1.61,.387]},
 {body:[[-2.122,.804,.901,.806],[-1.927,1.011,.984,.955],[-1.412,1.11,1.044,1.013],[-.66,1.018,1.016,.964],[.704,.993,.939,.881],[1.472,1.1,.854,.945],[1.975,1.035,.748,.799],[2.313,.841,.603,.59]],
 cabin:[[-1.915,1.008,.827],[-1.324,1.242,.767],[-.611,1.445,.701],[-.068,1.478,.691],[.44,1.408,.703],[.992,1.18,.755],[1.623,.86,.858]],cuts:[-1.019,.489]}
];
export function coach(type,profile,kit){
 const {model,paint,dark,black,metal,glass,red,redHot,led,seat,rim,lens}=kit;
 const wedge=type===3,classic=type===4,rally=type===5,ev=type===6;
 const {body,cabin,cuts}=designs[type-3],back=body[0][0],nose=body.at(-1)[0],rear=cabin[0][0],front=cabin.at(-1)[0];
 const part=(...a)=>bevel(model,...a),curve=(pts,r,m)=>line(model,pts,r,m,false,6),skin=(n,k,f,m,flip=false)=>add(model,grid(n,k,f,flip),m);
 const pearl=mat(0xf5f3e8,.275,.23),amber=lit(0xff771b,2.1),ice=lit(0x80faff,3.7),bronze=mat(0xf8a326,.36,.43),rubber=mat(0x151820,.73),stripe=mat(0xd51938,.33,.21),chrome=mat(0xe0e3de,.195,.94,{envMapIntensity:1.67});
 const W=z=>profile(body,z,1),H=z=>profile(body,z,2),F=z=>profile(body,z,3)+(wedge?.084*bell(z-1.49,.379):0);
 // A curved spine and independent fender crests, rolled down into the belt line.
 const top=(z,u,dy=0)=>{let a=abs(u),t=a**(classic?2.3:3.4),rise=classic?.115:ev?.079:wedge?.057:.045;
 return [u*W(z),mix(H(z),F(z),t)+(wedge?.141*bell(a-.787,.157)*bell(z-1.475,.355)*(1-a**16):0)+rise*(bell(a-.812,.192)-a*bell(.188,.192))+(classic?.049*bell(a,.25)*bell(z-1.44,.82):0)-.022*(a**14-a**4)+dy,z]};
 skin(50,90,(u,v)=>top(mix(back,nose,v),u*2-1),paint,true);
 const y0=rally?.235:classic?.218:.15;
 const dist=z=>min(abs(z+1.314),abs(z-1.485)),radius=rally?.474:.444;
 const sill=z=>{let d=dist(z);return d>radius?y0:.379+sqrt(max(0,radius*radius-d*d))};
 const side=(s,z,v,out=0)=>{const hump=sin(PI*v),waist=bell(z,.72);
 let x=W(z)+(classic?.072:ev?.051:.029)*hump-(classic?.107:ev?.071:.039)*v**4-(ev?.118:wedge?.037:.012)*waist*bell(v-.685,.232)+.018*bell(v-.236,.115)*hump+.017*v*(1-v)+.034*bell(dist(z),.518)*v**2;
 return [s*(x+out),mix(F(z),sill(z),v),z]};
 const zs=sample(100,u=>mix(back,nose,u));
 for(let c of [-1.314,1.485]){zs.push(c-radius-.001,c+radius+.001,...sample(44,u=>c-radius*cos(u*PI)))}zs.sort((a,b)=>a-b);
 const roof=(z,t,dy=0)=>[t*profile(cabin,z,2),profile(cabin,z,1)-(classic?.123:ev?.094:.046)*t*t+dy,z];
 const windowPt=(s,z,v)=>{const a=top(z,s*(classic?.866:rally?.921:.87),.003),b=roof(z,s);return [mix(a[0],b[0],v)+s*.026*sin(v*PI),mix(a[1],b[1],v),z]};
 const limits=[rear,...cuts,front];
 for(let i=0;i<3;i++)skin(30,27,(u,v)=>roof(mix(limits[i],limits[i+1],v),u*2-1),i===1?ev?dark:paint:glass,true);
 for(let z of limits)curve(sample(30,u=>roof(z,u*2-1)),.012,classic?chrome:black);
 for(let s of [-1,1]){
  skin(zs.length-1,13,(u,v,i)=>side(s,zs[i],v),paint,s<0);
  for(let center of [-1.314,1.485]){
   const arc=sample(54,u=>{let a=PI*u,z=center-radius*cos(a);return [s*(max(W(z),1.008)+.025),.379+radius*sin(a),z]});
   arc.unshift([arc[0][0],y0,arc[0][2]]);arc.push([arc.at(-1)[0],y0,arc.at(-1)[2]]);
   skin(56,1,(u,v,i)=>[s*.706,mix(arc[i][1],y0,v),arc[i][2]],black);
   skin(56,6,(u,v,i)=>{let [x,y,z]=arc[i];return [x+s*(.019*sin(v*PI)-.029*v),y+.046*v*sin(u*PI),z-.046*v*cos(u*PI)]},paint);
   skin(56,3,(u,v,i)=>[arc[i][0]-s*v*.33,arc[i][1]-(wedge?.113:.025)*v*sin(PI*u),arc[i][2]],rubber);
   curve(classic?arc.slice(1,-1):arc,rally?.048:classic?.018:.022,classic?chrome:rally||ev?dark:paint);
   if(rally){curve(arc.map(([x,y,z])=>[x+s*.022,y+.018,z]),.024,paint);let z=center-.495;skin(8,7,(u,v)=>[s*(.795+.301*u),.407-.337*v,z-.074*v*v+.023*cos(u*PI)],stripe);part(s*.945,.358,z,.3,.037,.052,dark)}
  }
  skin(68,10,(u,v)=>windowPt(s,mix(rear,front,u),v),glass,s>0);
  for(let v of [0,1])curve(sample(50,u=>windowPt(s,mix(rear,front,u),v)),classic?.019:.015,classic?chrome:dark);
  for(let j of [0,2])curve(sample(30,u=>roof(mix(limits[j],limits[j+1],u),s)),ev?.019:j===0?.051:.034,ev?black:paint);
  if(!ev)for(let z of rally?[-1.238,-.526]:classic?[-.807]:[-.798])curve(sample(10,u=>windowPt(s,z+.055*u,u)),rally?.05:.024,classic?chrome:dark);
  if(wedge||rally){let limit=wedge?-.852:-1.365;skin(32,7,(u,v)=>{let p=windowPt(s,mix(rear,limit+.115*v,u),v);p[0]+=s*.012;return p},paint)}
  const start=classic?-.723:-.65,end=classic?.58:.849;
  const seam=[...sample(12,u=>side(s,start+.103*u,u*.935,.005)),...sample(15,u=>side(s,mix(start+.127,end-.046,u),.95,.005)),...sample(12,u=>side(s,end-.021*(1-u),.93*(1-u),.005))];curve(seam,.005,black);
  handle(kit,s,side(s,start+.172,.158,.006),classic);
  curve(sample(28,u=>side(s,mix(-.832,.994,u),.964,.027)),classic?.019:.042,classic?chrome:dark);
  const mz=classic?.501:.717,my=F(mz)+.089;
  curve([[s*.866,my-.078,mz],[s*1.048,my-.029,mz-.033],[s*1.116,my,mz-.065]],.024,classic?chrome:black);
  skin(24,10,(u,v)=>{let a=u*TAU,b=(v-.5)*PI;return [s*(1.13+.132*cos(a)*cos(b)),my+.064*sin(b),mz-.076+.081*sin(a)*cos(b)]},classic?chrome:ev?dark:paint);
  mirror(kit,s,1.13,my,mz-.148,classic?chrome:dark);
  const sy=wedge?.91:rally?1.199:1.048;
  part(s*.44,sy-.211,-.29,.422,.561,.17,seat,.068).rotation.x=-.21;part(s*.44,sy,-.341,.291,.219,.183,seat,.066);
 }
 part(0,.788,.64,1.523,.165,.278,seat,.045);
 for(let sign of [-1,1]){
  const z=sign>0?nose:back;
  skin(50,13,(u,v)=>{let t=2*u-1,[x,y]=top(z,t);return [t*side(1,z,1-v)[0],mix(y0,y,v),z+sign*(classic?.118:.055)*(1-t**4)*sin(PI*v)]},paint,sign<0);
  curve(sample(44,u=>{let t=2*u-1;return [t*W(z)*.986,classic?.37:y0,z+sign*(classic?.158:.067)*(1-t**6)]}),classic?.054:.035,classic?chrome:dark);
 }
 part(0,y0+.005,.115,1.713,.069,3.982,black);
 const circles=(x,y,z,r,dir,m,edge=chrome)=>{
  let disk=(p,material)=>ring(model,p.map(([a,b])=>[a*r,b*r*dir]),material,x,y,z,'z',40);
  disk([[0,-.91],[.68,-.842],[.947,-.614],[1,-.323],[1,.079],[.947,.178],[.861,.164]],edge);
  disk([[.909,.136],[.86,.18],[.784,.148],[.778,.096]],black);
  disk([[.781,.11],[.704,.023],[.532,-.084],[0,-.102]],dir>0?chrome:rim);
  disk([[.781,.136],[.764,.162],[.711,.145]],chrome);
  if(dir>0){
   disk([[.69,.031],[.614,.018],[.571,.15],[.413,.118],[.209,.109]],rim);
   disk([[.584,.144],[.56,.16],[.49,.156]],m);disk([[.28,.12],[.203,.208],[0,.242]],m);
   for(let j=-4;j<=4;j++){let t=j*.155;skin(1,6,(u,v)=>{let q=(v*2-1)*sqrt(.56-t*t);return [x+(t+.017*u)*r,y+r*q,z+r*(.331-.254*(t*t+q*q))]},chrome)}
   disk([[0,.376],[.35,.354],[.61,.282],[.842,.183]],lens)
  }else{disk([[.687,.08],[.568,.211],[.424,.229],[.328,.152]],m);disk([[.334,.154],[0,.169]],red);disk([[.803,.169],[.48,.257],[0,.299]],lens)}
 };
 function badge(text,z,y,w,h,bg,fg){let ctx=canvas(384,100);ctx.fillStyle=bg;ctx.fillRect(0,0,384,100);ctx.font='italic 900 63px Arial';ctx.fillStyle=fg;ctx.textAlign='center';ctx.fillText(text,192,73);let m=mat(0xffffff,.38,.14,{map:tex(ctx)});part(0,y,z+.015,w+.043,h+.035,.028,dark,.009);skin(1,1,(u,v)=>[(.5-u)*w,y+(v-.5)*h,z-.004],m)}
 if(wedge){
  part(0,.652,back-.064,2.052,.306,.098,black,.047);
  for(let i=0;i<8;i++)part(0,.97+i*.028,-1.82+i*.108,1.687-i*.051,.031,.111,dark,.009).rotation.x=-.126;
  for(let i=-12;i<=12;i++)part(i*.03,.67,back-.118,.009,.2,.018,rim,.002);
  part(0,.295,nose+.072,1.819,.134,.046,black);part(0,.167,nose+.055,2.016,.075,.171,dark);
  for(let s of [-1,1]){
   part(s*.666,.66,back-.118,.517,.181,.038,red,.014);part(s*.931,.66,back-.119,.112,.181,.037,amber);
   for(let j=0;j<3;j++)part(s*.689,.598+.059*j,back-.146,.616,.018,.012,dark,.004);
   part(s*.739,.321,nose+.093,.271,.064,.026,amber);
   skin(16,4,(u,v)=>[s*(.399+.577*u),.565+.19*v,back-.159-.018*sin(PI*v)],lens);
   skin(15,3,(u,v)=>[s*(.564+.352*u),.262+.118*v,nose+.121+.013*sin(PI*v)],lens);
   for(let j=0;j<4;j++)part(s*(.64+j*.059),.32,nose+.111,.008,.068,.012,black,.002);
   skin(20,6,(u,v)=>[s*(.465+.532*u),.156+v*(.091+.152*u**4),nose+.147-.214*u**4+.011*sin(PI*v)],paint);
   for(let i=0;i<5;i++)curve(sample(20,u=>side(s,mix(-.805,.02-.101*i,u),.37+i*.094,.018)),.019,black);
   for(let j=0;j<2;j++)tailpipe(model,[[.069,.08],[.073,-.132],[.059,-.142],[.056,.003]],metal,s*(.634+j*.166),.282,back,'z',22);
  }
  badge('V E T R A',back-.097,.391,.529,.132,'#0a1019','white');
 }
 if(classic){
  for(let s of [-1,1]){
   for(let [a,b,fn] of [[back,rear,top],[cuts[0],cuts[1],roof],[front,nose,top]])skin(10,55,(u,v)=>{let z=mix(a,b,v),width=fn===top?W(z):profile(cabin,z,2);return fn(z,s*(.025+.166*u)/width,.007)},pearl);
   for(let z of [back,nose])skin(6,16,(u,v)=>{let x=s*(.025+.166*u),t=x/W(z);return [x,mix(y0,top(z,t)[1],v),z+Math.sign(z)*(.118*(1-t**4)*sin(v*PI)+.006)]},pearl);
   let pod=(a,b,h)=>[s*(.738+.169*b*cos(a)),.767+.163*b*sin(a),nose+.031+h];
   bezel(model,pod,[[1.18,-.37],[1.16,-.181],[1.052,-.047],[1,.002]],paint,40);
   circles(s*.738,.767,nose+.031,.16,1,led);circles(s*.663,.572,back-.056,.102,-1,red);circles(s*.43,.593,back-.103,.075,-1,redHot);
   circles(s*.546,.433,nose+.103,.056,1,amber);curve(sample(48,u=>side(s,mix(-2.06,2.286,u),.211,.014)),.011,chrome);
   tailpipe(model,[[.082,.123],[.084,-.183],[.071,-.193],[.07,.01]],chrome,s*.551,.24,back,'z',32);
  }
  const oval=(a,k)=>[.542*cos(a)*k,.531+.143*sin(a)*k,nose+.145-.032*cos(a)**2];
  skin(56,4,(u,v)=>oval(u*TAU,v),black);line(model,sample(56,u=>oval(u*TAU,1)).slice(0,-1),.024,chrome,true);
  for(let j=-8;j<=8;j++)part(.059*j,.532,nose+.154-.025*(j/8)**2,.009,.224*sqrt(1-(j/9)**2),.012,chrome,.003);
  badge('L U M E',back-.163,.546,.411,.124,'#19222a','#f5f2dc');
 }
 if(rally){
  const c=canvas(512,346);c.fillStyle='#fff9ee';c.fillRect(0,0,512,346);c.fillStyle='#161628';c.fillRect(0,0,512,67);c.font='bold italic 44px Arial';c.fillStyle='white';c.textAlign='center';c.fillText('RIDGE  /  RALLY',256,49);c.fillStyle='#10101e';c.font='italic 900 288px Arial';c.fillText('27',245,302);const decal=mat(0xffffff,.4,0,{map:tex(c)});
  part(0,1.63,-1.764,1.814,.077,.424,dark,.031).rotation.x=.085;part(0,1.661,-1.78,1.894,.058,.344,paint,.027);
  part(0,1.691,-.05,.57,.135,.52,paint,.056);part(0,1.692,.208,.479,.065,.025,black,.012);
  part(0,.56,nose+.053,1.767,.411,.119,black,.047);
  skin(24,3,(u,v)=>[1.658*(u-.5),.371+.336*v,nose+.115,u*5,v*2],grille());
  part(0,.479,nose+.151,1.061,.048,.089,dark,.014);part(0,.339,back-.053,1.816,.173,.155,dark,.052);
  for(let j=0;j<4;j++)part(0,.396+.078*j,nose+.121,1.649,.014,.023,rim,.005);
  for(let s of [-1,1]){
   skin(22,14,(u,v)=>side(s,mix(-.435,.282,s===1?1-u:u),.784-.613*v,.016),decal);
   for(let i=0;i<3;i++)skin(8,16,(u,v)=>side(s,.032+.149*i+.126*u+.405*v,.951-.893*v,.009),[stripe,pearl,bronze][i]);
   for(let i=0;i<3;i++)skin(8,25,(u,v)=>top(mix(1.129,2.13,v),s*(.189+.079*i+.063*u+.199*v),.007),[stripe,pearl,bronze][i]);
   for(let [a,y] of [[.355,.658],[.117,.626]]){
    part(s*a,y-.127,nose+.163,.053,.133,.079,rim,.012);
    ring(model,[[.026,.015],[.021,.028],[0,.029]],metal,s*a,.479,nose+.196,'z',8);
    curve([[s*a,.496,nose+.134],[s*(a+.066),.511,nose+.061],[s*(a+.087),.571,nose+.029]],.013,black)
   }
   skin(7,9,(u,v)=>[s*(.739+.175*u),.639+.338*v,back-.166-.012*sin(PI*u)],lens);
   circles(s*.721,.731,nose+.159,.157,1,led);circles(s*.355,.658,nose+.177,.153,1,led,dark);circles(s*.117,.626,nose+.167,.103,1,amber,dark);
   part(.826*s,.812,back-.061,.19,.364,.122,dark,.054);for(let k=0;k<3;k++)part(.826*s,.703+k*.105,back-.126,.142,.074,.045,k===1?amber:red,.016);
   part(s*.81,1.573,-1.717,.069,.172,.372,paint,.029);tailpipe(model,[[.076,.1],[.079,-.191],[.066,-.2],[.065,0]],metal,s*.614,.322,back,'z',20);
   for(let i=0;i<3;i++)skin(6,8,(u,v)=>windowPt(s,-1.32+.103*i+.078*u+.173*v,.174+.49*v).map((a,k)=>k===0?a+.018*s:a),[stripe,pearl,bronze][i]);
  }
  badge('RALLY 27',back-.103,.627,.591,.157,'#ffe755','#090914');
 }
 if(ev){
  for(let d of [-1,1]){
   let z=d>0?nose:back,h=d>0?.506:.776;
   let pts=sample(80,u=>{let a=2*u-1,t=abs(a);return [a*.973,h+.091*t**4-.107*t**16,z+d*((d>0?.147:.114)-.232*t**10)]});
   curve(pts,.077,black);curve(pts.map(([x,y,z])=>[x,y,z+d*.058]),.028,d>0?ice:red);curve(pts.map(([x,y,z])=>[x,y,z+d*.082]),.01,d>0?led:redHot);
  }
  for(let s of [-1,1]){
   const sweep=(u,v)=>side(s,mix(-.842,.987,u),mix(.968,.84-.402*(1-u)**5-.078*u,v),.013);
   skin(48,8,sweep,dark);curve(sample(40,u=>sweep(u,.96)),.012,ice);
   curve(sample(68,u=>windowPt(s,mix(rear,front,u),.037)),.009,chrome);
   for(let i=0;i<4;i++)curve([[s*(.441+i*.11),.184,back-.022],[s*(.507+i*.11),.333,back-.076],[s*(.553+i*.099),.402,back-.068]],.024,dark);
  }
  badge('A E R I S',back-.101,.51,.547,.113,'#07121d','#91efff');
 }
 fittings(type,kit,nose,back,top,roof,front);batch(model);
 if(wedge){const pods=[];for(let s of [-1,1]){
  let pivot=new T.Group();model.add(pivot);pivot.position.set(.631*s,.681,1.736);pods.push(pivot);
  bevel(pivot,0,-.099,.165,.403,.163,.356,black,.022);
  bevel(pivot,0,-.011,.153,.429,.043,.398,paint,.014);
  for(let i of [-1,1]){let x=.093*i;bevel(pivot,x,-.09,.345,.164,.101,.037,rim,.012);bevel(pivot,x,-.09,.362,.149,.092,.016,black,.005);
   projector(pivot,kit,[x,-.092,.373],.041,led,1,24);
   for(let u of [-1,1])bevel(pivot,x+u*.056,-.089,.376,.009,.063,.009,metal,.002);
   bevel(pivot,x,-.138,.389,.133,.007,.006,led,.002)}
  add(pivot,grid(16,5,(u,v)=>[(u-.5)*.371,-.147+.114*v,.393+.006*sin(PI*v)]),lens);
  batch(pivot);
 }
 model.userData.open=()=>{model.userData.openTime=null;model.userData.raise=t=>pods.forEach(p=>p.rotation.x=.25-.666*t*t*(3-2*t))};model.userData.open()}
}

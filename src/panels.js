import {seam as line,mirror,handle,detailKit,steering,projector,bezel,squircle as sq,grille} from './coachTrim.js';
import {wrapEnds,fascia} from './nose.js';
import {TAU,mat,grid,ring,add,bevel,mix} from './kit.js';
const {sin,cos,PI,abs,exp,sqrt}=Math;
const sample=(n,f)=>Array.from({length:n+1},(_,j)=>f(j/n));
// Smooth spline through the original styling stations with monotonic slopes.
export function loft(table,z,k){let i=0;while(i<table.length-2&&table[i+1][0]<z)i++;
 const slope=j=>(table[j+1][k]-table[j][k])/(table[j+1][0]-table[j][0]);
 function grad(j){if(!j)return slope(0);if(j===table.length-1)return slope(j-1);let a=slope(j-1),b=slope(j);return a*b>0?2*a*b/(a+b):0}
 let a=table[i],b=table[i+1],h=b[0]-a[0],t=Math.min(1,Math.max(0,(z-a[0])/h));return mix(a[k],b[k],t*t*(3-2*t))+h*t*(1-t)*((1-t)*grad(i)-t*grad(i+1))}
export function fittings(id,kit,nose,back,cap,roof,front){
 const {model,paint,black,dark,rim,metal,glass,led,red,redHot,seat}=kit;
 const gt=id===0,rs=id===1,x=id===2,w=id===3,c=id===4,r=id===5,e=id===6;
 const part=(...a)=>bevel(model,...a),strip=(a,t,m)=>line(model,a,t,m,false,6),skin=(n,m,f,k)=>add(model,grid(n,m,f),k);
 const ellipse=(x,y,z,R,s,M,a=1)=>ring(model,[[R,.0],[R*.84,.011*s],[R*.68,.015*s],[0,.02*s]].map(([q,h])=>[q,h*a]),M,x,y,z,'z',24);
 // Instrument binnacle, hub, inset spokes and edge piping, kept below the glass.
 const X=id<3?.47:.44,Y=id<3?.918:.884,Z=id<3?.465:.368;
 part(X,Y+.01,Z+.23,.402,.154,.202,dark,.052);
 for(let k of [-1,1]){ellipse(X+k*.079,Y+.024,Z+.126,.064,-1,metal);ellipse(X+k*.079,Y+.024,Z+.119,.054,-1,black);strip([[X+k*.079,Y+.025,Z+.094],[X+k*.095,Y+.064,Z+.094]],.004,red)}
 part(0,Y+.028,Z+.218,.274,.125,.029,black,.009);
 if(!c)for(let j=-1;j<=1;j++)part(.015,Y+j*.021+.026,Z+.199,.157+j*.025,.006,.006,j?rim:metal);
 for(let s of [-1,1]){
 const sy=[1.12,1.064,1.16,.91,1.048,1.199,1.048][id];for(let b of [-1,1]){let a=s*X+.142*b;strip([[a,sy-.18,-.364],[a,sy+.039,-.433],[a-b*.051,sy+.088,-.418]],.008,c?metal:rim)}
 // Lower edge of windscreen: sprung blade and arm.
 const blade=sample(14,u=>{let p=roof(front-.104-.052*u,s*(.055+.711*u));p[1]+=.023;return p});strip(blade,.007,black);strip([roof(front-.044,.66*s),blade[6]],.006,dark);
 const start=[1.15,1.25,1.22,1.44,.75,1.18,1.63][id];let panel=(u,t,h)=>{let p=cap(mix(start,nose-.049,u),s*t);p[1]+=h;return p};
 let B=u=>[.56,.58,.67,.518,.589,.716,.48][id]-(c?.28:.147)*u;
 strip(sample(31,u=>panel(u,B(u),.004)),.004,black);
 if(!r)skin(28,7,(u,v)=>panel(u,B(u)+.009+.082*v,.002+sin(PI*u)*sin(PI*v)*[.024,.035,.032,.013,.015,0,.022][id]),paint);
 if(c||r){for(let j of [.19,.83]){let p=panel(j,B(j)-.071,.011);ring(model,[[.028,0],[.023,.006],[.009,.01],[0,.007]],metal,...p,'y',20);strip([[p[0],p[1]+.015,p[2]-.039],[p[0],p[1]+.013,p[2]+.04]],.005,black)}}
 if(x){let path=sample(22,t=>{let p=roof(mix(-1.54,.38,t),.887*s);p[1]+=.058*sin(PI*t)**.34;return p});strip(path,.038,dark);strip(path.map(([a,b,d])=>[a,b+.031,d]),.014,metal)}
 }
 // Deep exhaust liner instead of a see-through sleeve. Original VFX anchors stay intact.
 for(let o of model.userData.outlets||[]){let R=[.069,.069,.069,.058,.07,.065,0][id];ring(model,[[R,.021],[R*.88,.035],[R*.86,.086],[0,.086]],black,o.x,o.y,o.z,'z',32);ring(model,[[R,.022],[R+.006,.014],[R+.01,.016],[R+.012,.031]],metal,o.x,o.y,o.z,'z',32)}
 if(id<3){
 fascia(id,kit,nose,back,cap);
 let wing=rs?1.145:x?1.594:.878;
 skin(52,9,(u,v)=>{let t=2*u-1;return [t*(rs?1.011:.968),wing+.018+.054*t**4+.026*(1-v)**2+.023*sin(PI*v),back+.119+(v-.5)*(rs?.386:.235)+.055*t*t]},rs?dark:paint);
 skin(32,5,(u,v)=>[(u-.5)*(1.042-.155*v),.109+.119*v+.053*(u*2-1)**6,back-.193+.049*v],dark);
 for(let j=-3;j<=3;j++)skin(5,3,(u,v)=>[j*(.133+.022*u)+.011*sin(PI*v),.083+.134*v+.026*u*u,back+.177-.401*u],dark);
 if(x){skin(24,4,(u,v)=>[(u-.5)*(1.04-.112*v),.128+.085*v+.044*(2*u-1)**4,nose+.178-.058*(2*u-1)**4-.095*(1-v)],rim);
 for(let i=-2;i<=2;i++)part(.148*i,.204,nose+.171,.084,.014,.018,black,.004)}
 }else if(w){
 skin(18,2,(u,v)=>[(u-.5)*1.104,.23+.129*v,nose+.097],black);
 for(let k=-11;k<=11;k++)part(k*.045,.292,nose+.105,.009,.1,.012,rim,.004);
 for(let s of [-1,1]){strip([[s*.957,.216,nose-.073],[s*.912,.218,nose+.111],[s*.494,.199,nose+.142],[0,.193,nose+.142]],.023,paint);
 for(let j=0;j<6;j++)part(s*(.466+.081*j),.661,back-.143,.012,.167,.01,black,.003);
 for(let z of [back,nose])strip([[s*.972,.435,z],[s*.81,.421,z+Math.sign(z)*.084],[0,.414,z+Math.sign(z)*.097]],.012,dark)}
 }else if(c){
 for(let s of [-1,1]){strip(sample(24,u=>[s*(.228+.664*u),.354+.099*u**3,back-.18+.152*u**4]),.036,metal);
 for(let z of [nose+.149,back-.174])part(s*.376,.348,z,.045,.203,.054,metal,.019);
 for(let j=0;j<5;j++){let z=.913+.097*j;strip(sample(7,u=>{let p=cap(z-.045*u,s*(.3+.19*u));p[1]+=.012;return p}),.014,dark)}}
 }else if(r){
 for(let s of [-1,1]){strip([[s*.861,.384,nose+.131],[s*.58,.244,nose+.18],[0,.205,nose+.201]],.029,metal);
 for(let j=0;j<3;j++)part(s*(.138+.123*j),.346,nose+.156,.084,.025,.016,black,.006);
 for(let j=0;j<3;j++)for(let k=0;k<4;k++)part(s*(.773+k*.035),.702+.105*j,back-.151,.007,.064,.009,dark,.003);
 strip([[s*.639,.905,back-.082],[s*.347,.93,back-.101],[0,.933,back-.101]],.018,black)}
 part(0,.249,nose+.147,1.14,.112,.08,rim,.029);part(0,.31,back-.147,.909,.122,.048,rim,.021);
 }else if(e){
 for(let s of [-1,1])for(let d of [-1,1]){let z=d>0?nose:back,h=d>0?.506:.776;
 for(let i=0;i<17;i++){let a=.288+i*.041;part(s*a,h-.049+.091*a**4-.107*a**16,z+d*((d>0?.217:.184)-.232*(a/.973)**10),.021,.04,.012,d>0?led:red,.003).rotation.z=s*.29}
 const opening=(a,b,h)=>{let t=sq(sin(a),.58),u=sq(cos(a),.52),width=d>0?.137:.192;
  return [s*((d>0?.69:.621)+b*u*width+.063*t*b),.194+(d>0?.133:.135)*(1+b*t)+.025*u*b,z+d*(.117+h-.042*(u*b)**4-.013*t*b)]};
 bezel(model,opening,[[1.39,-.072],[1.29,.006],[1.12,.053],[1,.068]],paint,34);
 bezel(model,opening,[[1,.069],[.94,.064],[.79,.008],[0,.006]],black,34);
 bezel(model,opening,[[.974,.068],[.93,.069]],rim,34);
 for(let i=-1;i<=1;i++)skin(7,3,(u,v)=>[s*((d>0?.69:.621)+i*.057+.113*(u-.5)+.018*v),.23+u*(d>0?.189:.204)+.012*i,z+d*(.154+.017*sin(v*PI)-.018*u)],dark);
 const blade=(u,v)=>{let a=u;return [s*.973*a,h+.091*a**4-.107*a**16+.143*(v-.5),z+d*((d>0?.25:.213)-.232*a**10+.013*sin(v*PI))]};skin(46,5,blade,kit.lens);
 strip(sample(36,u=>blade(u,.018)),.012,paint);
 if(d>0)skin(30,5,(u,v)=>[s*.932*u,.149+.029*v+.044*u**6,z+.159-.174*u**5+.032*sin(v*PI)],dark)}
 }
}

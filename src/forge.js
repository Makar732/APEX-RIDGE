import * as T from 'three';
import {TAU,mat,grid,ring,add,batch,bevel,mix} from './kit.js';
import {compound,rotor} from './compound.js';
const {sin,cos,PI}=Math;
// Cross sections of a forged spoke. t runs hub to bead, q over face and return.
function forge(id,simple){
 const w=new T.Group(),hub=new T.Group(),n=[5,7,6,5,24,12,5][id],R=[.29,.302,.248,.281,.235,.247,.302][id],trail=id===2||id===5;
 const tire=mat(simple?0x16171b:0xf0f0fa,.86,0,{name:'Sidewall',...simple?{}:compound(trail)}),alloy=mat([0x53535d,0x987453,0x424851,0xacb5bc,0xc4cad2,0xeee9de,0x243447][id],.274,id===5?.36:.74),cut=simple?null:mat(0xd5dce2,.235,.86),disc=simple?null:mat(0xffffff,.42,.53,simple?{}:{map:rotor()}),cal=simple?null:mat([0xffbd15,0xff2d0d,0xcc451a,0x90141b,0x63382b,0xff4f0a,0x22bccd][id],.32,.28);
 let p=simple?[[R,.14,0],[.35,.14,0],[.384,.1,0],[.384,-.105,0],[R,-.124,0],[R,.14,0]]:[[R-.008,.124,0],[R,.143,6],[R+.011,.148,12],[mix(R,.37,.46),.15,30],[.361,.138,49],[.378,.119,61],[.384,.097,72],[.384,.068,87],[.384,-.086,181],[.378,-.113,195],[.36,-.128,206],[R,-.134,242],[R-.01,-.119,248],[R-.008,.124,256]];
 const seg=simple?28:72;
 add(w,grid(seg,p.length-1,(u,v,i,j)=>{let [r,x,y]=p[j];return [x,r*cos(u*TAU),r*sin(u*TAU),1-u,(196+y)/256]}),tire);
 const turn=(points,m,steps=seg)=>ring(w,points,m,0,0,0,'x',steps);
 turn([[R,-.125],[R-.02,-.109],[R-.022,.129],[R-.012,.15],[R,.146]],alloy);
 if(!simple){turn([[R-.018,.144],[R-.014,.152],[R-.002,.154],[R+.003,.147]],cut);turn([[R-.03,.134],[R-.024,.143]],cut);if(id===4)turn([[.25,.149],[.282,.154],[.312,.154],[.323,.152]],mat(0xe5dbbc,.62));}
 const D=R*.775;add(w,grid(seg,2,(u,v)=>{let a=u*TAU,y=cos(a)*D*v,z=sin(a)*D*v;return [.049,y,z,.5+y/(2*D),.5+z/(2*D)]}),simple?alloy:disc);
 let branches=[0,1,4].includes(id)?[-1,1]:[1];
 for(let i=0;i<n;i++)for(let d of branches){let a=TAU*i/n;
 const blade=(t,h,l)=>{let r=mix(.042,R-.013,t),delta=[.226*d*t*t,.118*d*(.37+t),.059*t,.157*(t-.5),d*.57*(1-t),-.037*t,.55*t][id],b=a+delta;
 let half=[.018+.013*(1-t),.012+.006*t,.033+.018*t,.034+.063*t,.003,.014+.012*(1-t),.015+.099*t][id],x=.116+.033*(2*t-1)**2+.013*t-.013*t**6;
 if(id===3)x+=.008*sin(PI*t)-.013*h*h;
 if(id===4)x=.101+.04*(1-t)*d+.039*t;
 return [x+l,r*cos(b)-h*half*sin(b),r*sin(b)+h*half*cos(b)]};
 const prof=[[-.72,0],[.72,0],[1,-.006],[.88,-.029],[-.88,-.029],[-1,-.006],[-.72,0]];
 if(simple)add(w,grid(3,1,(u,v)=>blade(u,2*v-1,0)),alloy);
 else {add(w,grid(id===4?4:8,6,(u,v,k,j)=>blade(u,...prof[j])),alloy);
 if(id!==4&&id!==5)add(w,grid(8,2,(u,v)=>blade(u,.73-v*(id===6?.36:id===3?.19:.25),.0009)),cut);
 if(id===3)add(w,grid(7,2,(u,v)=>blade(.23+.64*u,-.34+.68*v,.0018)),cut);
 if(id===2||id===3||id===6)add(w,grid(6,1,(u,v)=>blade(.28+u*.58,-.69+v*.12,.001)),cut)}
 }
 turn([[.082,.104],[.076,.139],[.047,.158],[.033,.159],[0,.165]],alloy,36);
 if(!simple){turn([[.034,.159],[.032,.166],[.026,.166],[.025,.16]],cut,32);
 for(let i=0;i<5;i++){let a=TAU*i/5;ring(w,[[.014,.148],[.012,.156],[.008,.16],[.007,.15]],cut,0,.055*cos(a),.055*sin(a),'x',6)}
 if(id===4)turn([[.078,.149],[.059,.176],[.051,.181],[0,.181]],cut,8);
 bevel(w,.168,.004,0,.004,.007,.032,cut).rotation.x=.41;bevel(w,.168,-.006,0,.004,.006,.022,cut).rotation.x=-.41;
 // Curved bridge and piston shoulders, fixed to upright, not spinning with rotor.
 add(hub,grid(16,8,(u,v,i,j)=>{let a=1.57+(u-.5)*1.27,edge=sin(PI*u)**.4,[x,s]=[[.017,.81],[.074,.81],[.085,.84],[.091,.923],[.084,1.035],[.067,1.082],[.006,1.082],[0,.89],[.017,.81]][j],r=D*(.94+(s-.94)*edge);return [x,r*cos(a),-r*sin(a)]}),cal);
 for(let k of [-1,1])bevel(hub,.081,k*.051,-.9*D,.024,.063,.051,cal,.011).rotation.x=k*.24;
 for(let i=0;i<3;i++)bevel(hub,.094,.013-i*.013,-.937*D,.003,.006,.026,cut,.001).rotation.x=.31;
 batch(hub)}
 batch(w);return {w,hub}
}
export function rolling(model,wheels,id,rival){let high=forge(id,false),low=rival?forge(id,true):null;
 let sets=[];
 for(let j=0;j<4;j++){
  let side=j%2?-1:1,mount=new T.Group(),w=new T.Group();mount.position.set(side*.965,.384,j<2?1.485:-1.314);model.add(mount);mount.add(w);mount.scale.x=side;w.userData.front=j<2;wheels.push({mount,w,base:0,front:j<2});
  let fine=high.w.clone(),cal=high.hub.clone();if(side<0){for(let o of fine.children)if(o.material.name==='Sidewall'){
   if(!high.reverse){let orig=o.geometry,g=high.reverse=new T.BufferGeometry(),uv=orig.attributes.uv.clone();
    // Both sides are owned and retired by the same vehicle. Only the UVs differ.
    g.setIndex(orig.index);g.setAttribute('position',orig.attributes.position);g.setAttribute('normal',orig.attributes.normal);g.setAttribute('uv',uv);for(let i=0;i<uv.count;i++)uv.setX(i,1-uv.getX(i))}o.geometry=high.reverse}}
  w.add(fine);mount.add(cal);
  if(low){let far=low.w.clone();far.visible=false;w.add(far);sets.push({fine,cal,far})}
 }
 let distant=false;model.userData.range=d=>{let next=d>(distant?23:28);if(next===distant)return;distant=next;for(let a of sets){a.fine.visible=a.cal.visible=!next;a.far.visible=next}};
}

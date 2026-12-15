import * as T from 'three';
import {add,batch,canvas,tex,clamp,random,TAU} from './kit.js';
import {route,width,height} from './routes.js';
import {lightPass} from './alpine.js';
import {dapple} from './sunbreak.js';
import detail from './stagCoat.js';
const {sin,cos,abs,max,min,PI}=Math,V=T.Vector3;
const chest=0x624333,flank=0x9a6949,umber=0x48352a,leg=0x49332a,cream=0xe3c7a2,ink=0x201b1b;
function group(o,x=0,y=0,z=0){let a=new T.Group();o.add(a);a.position.set(x,y,z);return a}
function coat(){
 const map=new T.Texture(),ctx=canvas(256,192),normal=new T.CanvasTexture(ctx.canvas);
 for(const t of [map,normal]){t.wrapS=t.wrapT=T.MirroredRepeatWrapping;t.anisotropy=4}
 // Same grain for albedo and normals. Mirror rather than stretch at seams.
 const pixels=ctx.createImageData(256,192),out=pixels.data;
 out.fill(255);for(let i=0;i<out.length;i+=4)out[i]=out[i+1]=128;ctx.putImageData(pixels,0,0);
 const image=new Image();image.onload=()=>{map.image=image;map.needsUpdate=true;ctx.drawImage(image,0,0);let a=ctx.getImageData(0,0,256,192).data;
 for(let i=1028;i<a.length-1028;i+=4){let x=(a[i-4]-a[i+4])*.004,y=(a[i+1024]-a[i-1024])*.004,k=127/Math.hypot(1,x,y);out[i]=128+x*k;out[i+1]=128+y*k;out[i+2]=128+k}
 ctx.putImageData(pixels,0,0);normal.needsUpdate=true};image.src=detail;
 return new T.MeshStandardMaterial({vertexColors:true,map,normalMap:normal,roughness:.94});
}
// Cross sections: centre xyz, transverse and sagittal radius, pigment. Transport
// the frame along each beam; interpolate the soft anatomy between landmarks.
function sweep(o,m,rows,n=12,steps=2,tint=null,repeat=2){
 const coords=[],uv=[],colors=[],index=[];let last,axis=new V(1,0,0),length=0;
 const centers=rows.map(r=>new V(...r.slice(0,3))),curve=new T.CatmullRomCurve3(centers),N=(rows.length-1)*steps;
 for(let j=0;j<=N;j++){
  const i=min(rows.length-2,Math.floor(j/steps)),u=j/steps-i,r=rows[i],s=rows[i+1],a=r[3]+(s[3]-r[3])*u,b=r[4]+(s[4]-r[4])*u;
  const C=new T.Color(r[5]).lerp(new T.Color(s[5]),u),p=curve.getPoint(j/N),dir=curve.getTangent(j/N);
  if(last)length+=p.distanceTo(last);last=p;
  if(abs(axis.dot(dir))>.99)axis.set(0,0,1);
  axis.addScaledVector(dir,-axis.dot(dir)).normalize();const up=new V().crossVectors(dir,axis);
  for(let h=0;h<=n;h++){
   let f=h/n*TAU,x=cos(f),y=sin(f),v=p.clone().addScaledVector(axis,a*x).addScaledVector(up,b*y),c=C.clone();
   if(tint)tint(c,x,y,v,j/N);
   coords.push(v.x,v.y,v.z);colors.push(c.r,c.g,c.b);uv.push(h/n*repeat,length*3.5);
   let k=j*(n+1)+h;if(j&&h)index.push(k-n-2,k-n-1,k,k-n-2,k,k-1);
  }
 }
 const g=new T.BufferGeometry();for(const [name,arr,size] of [['position',coords,3],['color',colors,3],['uv',uv,2]])g.setAttribute(name,new T.Float32BufferAttribute(arr,size));g.setIndex(index);g.computeVertexNormals();
 const norm=g.attributes.normal;for(let j=0;j<=N;j++){let a=j*(n+1),v=new V().fromBufferAttribute(norm,a).add(new V().fromBufferAttribute(norm,a+n)).normalize();for(let k of [a,a+n])norm.setXYZ(k,v.x,v.y,v.z)}
 return add(o,g,m);
}
function detailHead(h,fur,hard,wet,near){
 const grain=(c,x,y,p,t)=>{c.multiplyScalar(.78+.28*y);if(y<-.52&&t>.56)c.lerp(new T.Color(cream),.56);if(y>.42&&t<.6)c.lerp(new T.Color(0xb1937b),.18);c.multiplyScalar(.83+.25*abs(x)+.13*sin(17*x+5*t)+.12*cos(t*15))};
 sweep(h,fur,[[0,.01,-.155,.005,.004,chest],[0,0,-.115,.098,.107,umber],[0,0,-.04,.125,.152,chest],[0,-.01,.03,.127,.157,0x735642],[0,-.013,.092,.11,.139,0x957659],[0,-.018,.145,.086,.11,0x805c44],[0,-.027,.22,.07,.086,0x765440],[0,-.031,.286,.077,.075,0x917758],[0,-.033,.317,.073,.064,cream],[0,-.04,.348,.02,.03,umber]],near?24:10,2,grain,2);
 const blob=(o,m,color,x,y,z,a,b,c,angle=0)=>{let g=new T.SphereGeometry(1,near?14:7,near?10:5);const col=new T.Color(color);let v=[];for(let i=0;i<g.attributes.position.count;i++)v.push(col.r,col.g,col.b);g.setAttribute('color',new T.Float32BufferAttribute(v,3));let obj=add(o,g,m,x,y,z);obj.scale.set(a,b,c);obj.rotation.z=angle;return obj};
 blob(h,wet,0x443b38,0,-.012,.326,.072,.043,.04);blob(h,fur,0xbb9e7e,0,-.084,.28,.06,.023,.06);
 const ears=[];
 for(const d of [-1,1]){
  const ear=group(h,d*.087,.06,-.055);ears.push(ear);
  // Cupped, pointed pinnae, dark rim and pale inner hair.
  sweep(ear,fur,[[0,0,0,.024,.021,umber],[d*.065,.045,-.032,.055,.029,chest],[d*.119,.081,-.057,.057,.028,chest],[d*.173,.114,-.081,.036,.018,umber],[d*.213,.142,-.088,.002,.002,ink]],near?16:8,2,(c,x,y,p,t)=>{if(p.z>-.09*t-.01&&abs(x)<.88)c.lerp(new T.Color(cream),.79*(1-abs(x)))},1);
  blob(h,fur,umber,d*.102,.022,.09,.022,.032,.044,d*.27);blob(h,wet,0x301a10,d*.108,.021,.102,.016,.017,.024);
  if(near){
   blob(h,wet,0x0a0808,d*.119,.02,.11,.006,.009,.014);blob(h,wet,0xeeeae4,d*.12,.027,.115,.003,.003,.004);
   blob(h,wet,0x0f0c0b,d*.042,-.009,.359,.018,.009,.008,d*.62);
   sweep(h,fur,[[d*.081,.029,.151,.002,.002,0xb59a7f],[d*.108,.046,.098,.009,.009,0xb79a76],[d*.112,.057,.053,.013,.013,0x856345],[d*.105,.055,.008,.006,.007,chest]],9,2);
   sweep(h,hard,[[d*.072,-.062,.222,.001,.001,umber],[d*.075,-.064,.273,.004,.004,ink],[d*.057,-.066,.321,.004,.004,ink],[0,-.068,.34,.003,.003,ink]],7,2);
  }
  const beam=(points,tip=true)=>sweep(h,hard,points.map(([x,y,z,r],j)=>[d*x,y*(d===1?1:.958),z+(d===1?0:.035*y),r,r*.94,j===points.length-1&&tip?0xe3c9a0:j===points.length-2&&tip?0x997758:0x513c2f]),near?10:6,near?3:1,(c,x,y,p,t)=>c.multiplyScalar(.85+.17*sin(31*x+8*t)+.15*y),1);
  beam([[.068,.106,-.013,.04],[.079,.153,-.021,.043],[.14,.199,-.06,.029],[.226,.258,-.131,.026],[.304,.329,-.227,.024],[.366,.415,-.321,.021],[.398,.511,-.418,.017],[.389,.608,-.478,.011],[.349,.684,-.501,.001]]);
  beam([[.118,.18,-.05,.024],[.128,.201,.046,.019],[.125,.26,.136,.013],[.108,.346,.201,.001]]);
  beam([[.212,.247,-.12,.021],[.237,.288,-.035,.015],[.244,.372,.047,.01],[.227,.438,.084,.001]]);
  beam([[.3,.321,-.218,.021],[.318,.405,-.176,.018],[.314,.522,-.126,.012],[.289,.61,-.096,.001]]);
  beam([[.36,.41,-.318,.018],[.42,.472,-.284,.015],[.465,.561,-.285,.01],[.473,.638,-.316,.001]]);
  beam([[.392,.489,-.404,.016],[.425,.528,-.489,.012],[.423,.569,-.59,.001]]);
  if(near){beam([[.32,.407,-.175,.013],[.355,.46,-.122,.009],[.38,.49,-.056,.001]]);blob(h,hard,0x73503a,d*.08,.15,-.021,.049,.018,.051,d*.44)}
 }
 batch(h);return ears;
}
function build(o,near,fur,hard,wet){
 const rack=group(o),torso=group(rack),head=group(torso,0,1.613,.687),ears=detailHead(head,fur,hard,wet,near);
 const n=near?24:12;
 sweep(torso,fur,[[0,1.05,-.71,.004,.01,cream],[0,1.056,-.673,.116,.166,0xab8761],[0,1.071,-.596,.185,.252,0x83583c],[0,1.086,-.463,.22,.292,0x986748],[0,1.061,-.29,.206,.268,0x946040],[0,1.025,-.102,.228,.288,flank],[0,1.018,.094,.248,.312,flank],[0,1.032,.273,.234,.333,0x805137],[0,1.06,.421,.215,.32,0x694732],[0,1.078,.523,.166,.25,umber],[0,1.125,.621,.08,.16,umber],[0,1.16,.65,.006,.01,umber]],n,2,(c,x,y,p,t)=>{if(y<-.54)c.lerp(new T.Color(0xc4a07a),(-y-.54)*1.38);c.multiplyScalar(.91+.17*y-.31*max(0,1-abs(x)*4));if(p.z<-.58&&y<.61)c.lerp(new T.Color(cream),clamp((-p.z-.58)*11))},5);
 sweep(torso,fur,[[0,1.039,.326,.178,.211,chest],[0,1.157,.403,.221,.273,0x644331],[0,1.252,.47,.206,.247,0x543e30],[0,1.356,.526,.176,.203,0x503b2f],[0,1.473,.584,.142,.155,0x594437],[0,1.557,.646,.119,.123,0x644936],[0,1.61,.678,.087,.071,umber]],n,2,(c,x,y,p,t)=>c.lerp(new T.Color(0x835736),clamp((.45-p.z)*3.3)).multiplyScalar(.99+.12*y+.07*sin(12*x+t)),4);
 sweep(torso,fur,[[0,1.298,-.56,.012,.018,chest],[0,1.26,-.65,.054,.054,0x916241],[0,1.17,-.712,.05,.04,chest],[0,1.095,-.73,.005,.004,cream]],10,2);
 if(near){const rng=random(812);for(let i=0;i<218;i++){
  const a=(rng()-.5)*2.46,t=rng(),x=sin(a)*(.202-.085*t),y=1.114+t*.39,z=.657+.085*t-.142*(1-cos(a)),l=.033+rng()*.071;
  sweep(torso,fur,[[x*.85,y+.07,z-.065,.012,.012,chest],[x,y,z,.004,.005,i%3?0x4f3a31:0x60483a],[x*1.05,y-l,z+.014,.0005,.0005,0x624738]],5,1);
 }}batch(torso);
 // Continuous deforming leg sections. Each has a high shoulder/haunch, knee,
 // cannon, fetlock and two asymmetric hoof halves, no rotating rigid rods.
 const legs=group(rack),joints=[];
 for(let side of [-1,1])for(let fore of [-1,1]){
  let x=side*.137,z=fore*.403;
  let rows=fore>0?[[1.287,-.051,.021,.02,chest],[1.16,-.046,.079,.141,0x805437],[1.01,0,.092,.144,chest],[.873,.015,.077,.1,chest],[.758,-.007,.059,.074,leg],[.61,.028,.04,.05,leg],[.478,.052,.034,.038,leg],[.43,.057,.042,.043,umber],[.37,.044,.029,.032,leg],[.205,.019,.022,.025,leg],[.135,.009,.03,.034,ink],[.072,.04,.027,.034,ink]]:
 [[1.332,-.046,.017,.022,flank],[1.23,-.062,.068,.145,flank],[1.079,-.024,.1,.189,0x855638],[.94,-.011,.098,.174,0x805235],[.789,.058,.081,.123,chest],[.71,.046,.059,.086,chest],[.566,-.069,.047,.075,leg],[.464,-.148,.038,.05,leg],[.401,-.156,.04,.05,leg],[.34,-.126,.027,.032,leg],[.143,-.047,.025,.032,leg],[.114,-.034,.034,.039,ink],[.067,-.005,.03,.028,ink]];
  let first=legs.children.length;
  sweep(legs,fur,rows.map(([y,d,a,b,c])=>[x,y,z+d,a,b,c]),near?12:7,near?2:1,null,1);
  for(let toe of [-1,1]){let a=x+toe*.019,b=z+(fore>0?.053:.012);sweep(legs,fur,[[a,.095,b-.014,.012,.022,ink],[a,.061,b,.02,.047,0x3a3029],[a,.014,b+.01,.021,.061,ink],[a,.002,b+.01,.02,.058,ink],[a,.002,b+.011,.001,.001,ink]],near?8:5,1)}
  let count=legs.children.slice(first).reduce((s,m)=>s+m.geometry.attributes.position.count,0);joints.push({count,side,fore});
 }
 batch(legs);let g=legs.children[0].geometry,p=g.attributes.position,rest=p.array.slice();g.boundingSphere=new T.Sphere(new V(0,.65,0),1.65);
 return {rack,animate(e,t,gap,pads,stamp){
  const stride=e.travel*TAU/2.82,run=e.gait*(1-e.down),jump=e.jump,tilt=e.down,alert=e.alert,look=clamp(1-gap/45),breath=.006*sin(5*t),rise=breath+run*(.032*sin(stride)+.018)-.13*jump;
  torso.position.y=rise;torso.rotation.x=.042*run*cos(stride)-.04*tilt;
  head.rotation.set(.49+.060*sin(t*3.7)-.185*alert+.07*run*sin(stride),-(.56+.33*look)*alert+.08*sin(t*4.6),.06*sin(5*t),'YXZ');
  ears.forEach((a,j)=>a.rotation.y=(j?1:-1)*(.16*sin(t*6+j)+.45*run+.31*Math.pow(max(0,sin(10*t+j)),8)));
  let k=0,id=0;for(const {count,side,fore} of joints){
   let phase=stride+(fore===1?0:PI)+side*.63,reach=.434*cos(phase)*run+.052*side+.18*tilt,lift=.28*max(0,-sin(phase))*run+.23*jump+.31*tilt;
   const px=side*.154,pz=fore*.403+reach+(fore>0?.053:.012),dx=px*cos(e.turn)+pz*sin(e.turn),dz=pz*cos(e.turn)-px*sin(e.turn);
   const wx=e.x+dx,wz=e.focus+dz,bank=height(e.focus,1)-height(e.focus),slope=(height(e.focus+1)-height(e.focus-1))*.5;
   const rut=route.id===1?-.033*Math.exp(-(((abs(abs(wx/width(wz))-2.24)-.95)/.34)**2)):0;
   const floor=clamp(height(wz,wx)+rut-height(e.focus)-wx*bank-dz*slope,-.07,.07);
   const weight=clamp(1-(lift+jump+tilt)*4);stamp.makeScale(weight,1,weight);stamp.setPosition(px,floor+.014,pz);pads.setMatrixAt(id++,stamp);
   for(let end=k+count;k<end;k++){
    let y=rest[k*3+1],u=clamp((1.04-y)/.91),ankle=u*u*(3-2*u),bend=4*u*(1-u),knee=(fore===1?1:-1)*bend;
    p.setXYZ(k,rest[k*3]+side*(.017*ankle+.075*tilt),y+(lift+floor-.006)*ankle+rise*(1-ankle),rest[k*3+2]+reach*(.22*u+.78*ankle)+knee*(lift*.61+.03*run)-jump*.106*ankle);
   }
  }pads.instanceMatrix.needsUpdate=true;p.needsUpdate=true;g.computeVertexNormals();
 }};
}
export function stag(o){
 const fur=coat(),hard=new T.MeshStandardMaterial({vertexColors:true,roughness:.69}),wet=new T.MeshStandardMaterial({vertexColors:true,roughness:.23});
 for(const m of [fur,hard,wet]){if(route.id===1)dapple(m);else if(route.id===0)lightPass(m)}
 // Grazing hair scatter and soft skylight on the coat, after the map-specific occlusion.
 const paint=fur.onBeforeCompile;fur.customProgramCacheKey=()=>`stag-fibre-${route.id}`;
 fur.onBeforeCompile=function(sh,r){paint.call(this,sh,r);sh.fragmentShader=sh.fragmentShader.replace('#include <opaque_fragment>',`
   float fuzz=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
   vec3 ns=inverseTransformDirection(normal,viewMatrix);
   outgoingLight+=diffuseColor.rgb*(vec3(.125,.137,.156)*(.88+.55*ns.y)+vec3(.59,.53,.45)*fuzz);
   #include <opaque_fragment>`)};
 const pivot=group(o),far=build(pivot,false,fur,hard,wet),near=build(pivot,true,fur,hard,wet);
 let ctx=canvas(64),a=ctx.createRadialGradient(32,32,0,32,32,32);a.addColorStop(0,'#160f0be0');a.addColorStop(.54,'#110f0b65');a.addColorStop(1,'#100e0900');ctx.fillStyle=a;ctx.fillRect(0,0,64,64);
 let shade=add(o,new T.PlaneGeometry(1.24,2.38),new T.MeshBasicMaterial({map:tex(ctx),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),0,.027,0);shade.rotation.x=-PI/2;
 // One instanced contact decal for all four feet, tracking swing and road ruts.
 const pads=new T.InstancedMesh(new T.PlaneGeometry(.34,.41).rotateX(-PI/2),shade.material.clone(),4);pads.material.opacity=.84;pads.frustumCulled=false;o.add(pads);
 const stamp=new T.Matrix4();let high=false;return(e,t,gap)=>{
  o.visible=e.x<15&&gap<125&&gap> -14;if(!o.visible)return;
  high=gap<(high?34:29);near.rack.visible=high;far.rack.visible=!high;
  o.position.x=e.x;o.rotation.y=e.turn;shade.material.opacity=.69/(1+5*e.jump);
  pivot.rotation.z=-1.22*e.down;pivot.position.set(-.83*e.down,e.jump-.158*e.down,0);
  (high?near:far).animate(e,t,gap,pads,stamp);
 };
}

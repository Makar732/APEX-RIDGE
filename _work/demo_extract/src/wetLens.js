// Seeded once per crossing; droplets never follow ordinary road spray.
export function wetLens(c,t,power,seed,quality){
 const W=c.canvas.width,H=c.canvas.height,S=Math.min(W,H),scale=Math.max(.65,S/670);
 let s=seed;const rnd=()=>((s=Math.imul(1664525,s)+1013904223>>>0)/4294967296);
 c.save();
 for(let i=0;i<(quality?68:32)+power*24;i++){
  const x=rnd(),y=rnd(),z=rnd(),rot=(rnd()-.5)*.8,soil=rnd()<.21,drift=rnd(),birth=rnd()*.094;
  const u=(t-birth)/(1.04+z*.84);if(u<0||u>=1)continue;
  const large=i<10,rad=scale*(large?6.5+z*10:1.05+z*z*4.1)*(.55+.59*power);
  const X=W*((i%2?1-x*.46:x*.46)+rot*.018*u+.003*Math.sin(u*7+z*9)),slide=Math.max(0,u-.13-.18*drift);
  const Y=H*(y*.92+.018+slide*slide*(soil?.09:.18+z*.36));
  const alpha=Math.min(1,u*15)*(1-u*u*u)*(.52+.4*power)*(Math.abs(X/W-.5)<.16?.45:1);
  c.save();c.translate(X,Y);c.rotate(rot*.21);c.scale(rad,rad*(.91+drift*.43+slide*.67));
  if(large&&slide>.08){c.globalAlpha=.19*alpha;c.strokeStyle=soil?'#705538':'#d9edfa';c.lineWidth=.23;c.lineCap='round';c.beginPath();c.moveTo(0,-.45);c.quadraticCurveTo(.15,-1.4,-.11,-1-slide*3.1);c.stroke()}
  c.globalAlpha=alpha;c.beginPath();c.moveTo(0,-1-.6*slide);c.bezierCurveTo(.86+rot,-.85,1.48,.81,.18,1);c.bezierCurveTo(-1.05,1.08,-1.39,-.76,0,-1-.6*slide);
  const g=c.createRadialGradient(.13,.24,.03,0,0,1.06);
  if(soil){g.addColorStop(0,'#61401ece');g.addColorStop(.77,'#724b2db8');g.addColorStop(1,'#54372348')}
  else{g.addColorStop(0,'#ddf4ff0a');g.addColorStop(.57,'#cbe9fc24');g.addColorStop(.8,'#0e1b3388');g.addColorStop(1,'#daeaff62')}
  c.fillStyle=g;c.fill();c.strokeStyle=soil?'#a07852':'#f4fcff';c.lineWidth=large?.095:.21;c.lineCap='round';c.beginPath();c.arc(-.06,-.1,.66,3.58,4.57+rot);c.stroke();
  if(!soil&&large){c.globalAlpha=alpha*.59;c.beginPath();c.ellipse(.24,.59,.35,.12,-.35,0,6.29);c.fillStyle='#f7feff';c.fill()}
  c.restore();
 }c.restore();
}

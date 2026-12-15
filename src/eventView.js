import {hauler} from './logHauler.js';
import {slide,windfall,festival} from './roadShow.js';
import {stag} from './stag.js';
import * as T from 'three';
import {dispose} from './kit.js';
import {align} from './routes.js';
import {balloon} from './atmo.js';
import {titles,eventPay} from './events.js';
function create(root,k){
 const o=new T.Group();root.add(o);
 if(k===1){const a=balloon(o,3.45);return(e,t)=>{a.position.set(e.x,e.y,0);a.rotation.set(.036*Math.sin(t*1.38),.084*t,.042*Math.sin(t*2.4))}}
 return [slide,null,stag,windfall,festival,hauler][k](o);
}
export function eventView(scene){let root,active,move;const hud=document.querySelector('#warning');
 function clear(){if(root)dispose(root);root=active=move=null;hud.hidden=true}
 return {clear,draw(e,v,en,scale){if(!e||e.end!=null&&v.time-e.end>1.9){if(active)clear();return}
 if(active!==e){clear();root=new T.Group();scene.add(root);active=e;move=create(root,e.k)}
 // Prepare once under the race countdown, not at the approach to the hazard.
 if(e.start==null){root.visible=false;hud.hidden=true;return}
 if(e.active==null)root.visible=false;
 else {const gap=e.focus-v.z;align(root,e.focus);move(e,e.age,gap);root.visible=gap> -14&&gap<220}
 const n=eventPay(e,scale),message=e.passed?(e.clean?(e.test?'✓ TEST':(en?'Clean pass':'Чистый проезд')+' +'+n):(en?'No bonus':'Без премии')):('⚠ '+titles[e.k][+en]+(e.k===4?'':e.side===-1?(en?' · Keep left':' · Левее'):(en?' · Keep right':' · Правее'))+(e.wait>0?'  '+Math.ceil(e.wait):''));
 hud.hidden=false;if(hud.textContent!==message)hud.textContent=message;hud.classList.toggle('safe',!!n)
 }}
}

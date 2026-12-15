// Display only. Never writes to Heat, Vehicle, the award chain or player data.
const themes={
 pass:['Обгон','Overtake','#71ecfb','M4 20v-9h5l6-6m-6 0h6v6M16 15h4v5h-4z'],
 clean:['Чистый обгон','Clean pass','#84f6be','M13 2 4 14h7l-1 8 10-13h-7z'],
 near:['Впритирку','Close pass','#ffbb65','M2 5h5v14H2zM17 5h5v14h-5zM12 5v8m0 5v.3'],
 streak:['Серия обгонов','Pass streak','#ff8c4f','M3 6l6 6-6 6m7-12 6 6-6 6m7-12 5 6-5 6'],
 speed:['На скорости','High speed','#69dfff','M3 18a10 10 0 1 1 18 0M12 14l6-6M5 13h1m6-8v1M8 19h8'],
 draft:['Слипстрим','Slipstream','#60d6ff','M2 8h12a3 3 0 1 0-3-3M5 12h14a2 2 0 1 0-2-2M3 16h10a3 3 0 1 1-3 3'],
 drift:['Занос','Drift','#c6a2ff','M6 6l10-3 3 6-10 3zM7 13c-7 5 7 3 0 8m8-8c-6 5 8 3 1 8'],
 broken:['Комбо сбито','Combo lost','#ff896b','M12 3a9 9 0 1 0 .01 0M8 8l8 8m0-8-8 8'],
 finish:['Финиш','Finish','#ffda72','M7 4h10v6c0 7-10 7-10 0zM7 6H3q0 6 5 6m9-6h4q0 6-5 6m-4 3v5m-4 0h8'],
 gain:['Новая позиция','Position gained','#ffe071','M5 12l7-7 7 7m-14 7 7-7 7 7'],
 news:['','','#b9d9ed','M12 3 2 20h20zM12 9v4m0 3v.3']
};
export function raceFeed(){
 let previous=0,clean=0,place=0,last=-10,series=0,fast=0,armed=true,clock=0,pending=null,active=null,ended=false,gainAt=0,seenCall=0;
 return function(t,h,v,event,finish,call,until){
  const dt=Math.max(0,Math.min(.25,t-clock));clock=t;
  function offer(k,tail='',priority=1){if(!pending||priority>=pending.priority||pending.expire<t)pending={k,tail,priority,expire:t+1.4}}
  const rank=h.race?h.position(v.z):0;
  if(h.passes>previous){const amount=h.passes-previous;series=t-last<4.5?series+amount:amount;last=t;
   offer(series>=2?'streak':event?.k==='near'?'near':h.clean>clean?'clean':'pass',series>=2?'×'+series:rank?'P'+rank:'',5);gainAt=0;
  }else if(place&&rank<place)gainAt=t+.32;
  if(rank>place)gainAt=0;
  if(gainAt&&t>=gainAt){if(t-last>1.5)offer('gain','P'+rank,2);gainAt=0}
  place=rank;previous=h.passes;clean=h.clean;
  if(event&&event.k!=='pass'&&event.k!=='near'){
   if(event.k==='broken'){series=0;last=-10;pending=null}
   offer(event.k,event.x>1?'×'+event.x:'',event.k==='broken'?8:2);
  }
  const ratio=v.speed/(v.setup?.limit||65);
  fast=ratio>=.67?fast+dt:0;if(ratio<.53)armed=true;
  if(armed&&fast>=2.6){offer('speed',Math.round(v.speed*3.6)+'',3);armed=false}
  if(call&&until>t&&until!==seenCall){seenCall=until;offer('news',call)}
  if(finish&&!ended){ended=true;pending=null;offer('finish',rank?'P'+rank:'',10)}
  if(ended&&active?.k==='finish')return active;
  if(pending&&pending.expire<t)pending=null;
  if(pending&&(!active||t>=active.end||pending.priority>=8||pending.priority>active.priority&&t>=active.start+.48)){
   active={...pending,start:t,end:t+1.28};pending=null;
  }
  if(active&&t>=active.end&&!ended)active=null;
  return active;
 };
}
export function createRibbon(node){
 let read=raceFeed(),last=null,alternate=false;
 const badge=node.querySelector('path'),label=node.querySelector('strong'),tail=node.querySelector('b');
 return {reset(){read=raceFeed();last=null;node.hidden=true},show(t,h,v,event,finish,call,until,en,enabled){
 const item=read(t,h,v,event,finish,call,until);
 if(!enabled||!item||item.k==='news'&&!item.tail){node.hidden=true;last=null;return}
 if(last===item)return;last=item;
 const [ru,eng,color,path]=themes[item.k]||themes.news;
 node.style.setProperty('--tone',color);badge.setAttribute('d',path);
 label.textContent=item.k==='news'?item.tail:en?eng:ru;
 tail.textContent=item.k==='news'?'':item.tail+(item.k==='speed'?(en?' km/h':' км/ч'):'');
 node.dataset.kind=item.k;node.hidden=false;alternate=!alternate;node.dataset.flip=+alternate;
 }};
}
// Pack labels nearest first. Test a small number of rows above the roof;
// a displaced label has a thin leader. No layout reads in the projection loop.
export function placeNames(labels,W,H,obstacles){
 const small=H<550||W<700,w=small?49:62,h=small?16:19,used=[];
 for(const a of labels.sort((a,b)=>a.d-b.d)){
  let found=false;
  for(let row=0;row<5&&!found;row++)for(const slide of [0,-1,1]){
   let x=Math.round(a.x+slide*w*.68),y=Math.round(a.y-5-row*(h+3));
   if(x<w/2+3||x>W-w/2-3||y<h+5||y>H-10)continue;
   if(obstacles.some(b=>x+w/2>b.left-3&&x-w/2<b.right+3&&y>b.top-3&&y-h<b.bottom+3))continue;
   if(used.some(b=>Math.abs(b.x-x)<w+3&&Math.abs(b.y-y)<h+3))continue;
   used.push({x,y});const tag=a.tag,dx=a.x-x,dy=a.y-y;
   tag.hidden=false;tag.style.left=x+'px';tag.style.top=y+'px';tag.style.width=w+'px';tag.style.height=h+'px';
   tag.style.opacity=String(Math.min(1,Math.max(.28,1.12-a.d/105))*Math.min(1,(106-a.d)/16));
   tag.style.setProperty('--len',Math.max(0,Math.hypot(dx,dy)-2)+'px');tag.style.setProperty('--tilt',Math.atan2(-dx,dy)+'rad');found=true;break;
  }
 }
 return used;
}

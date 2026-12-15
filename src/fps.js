// Keep active frame time only. Calculate percentiles four times per second, never on pause.
export function frameMeter(node){
 let history=[],last=null,clock=0,next=0;
 function reset(){history=[];last=null;clock=next=0;node.textContent='FPS …'}
 function pause(){last=null}
 function sample(t,enabled,paused,render){node.hidden=!enabled;if(!enabled||paused)return pause();const dt=t-last,first=last===null;last=t;if(first||dt<=0)return;clock+=dt;history.push({t:clock,dt});while(history[0].t<clock-10000)history.shift();if(clock<next)return;next=clock+250;
 const current=history.filter(r=>r.t>clock-1000),low=history.map(r=>r.dt).sort((a,b)=>b-a).slice(0,Math.ceil(history.length*.01));
 const fps=a=>(a.length*1000/a.reduce((s,x)=>s+x,0)).toFixed(1);
 node.textContent=`${fps(current.map(r=>r.dt))} FPS · 1% ${fps(low)} · max ${low[0].toFixed(1)} ms\n${render.objects??"–"} obj · ${render.calls} draw · ${render.triangles.toLocaleString('ru-RU')} △`}
 return {sample,pause,reset}
}

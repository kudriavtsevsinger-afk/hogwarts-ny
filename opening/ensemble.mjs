// The neighbour is the navigator. A solo rehearsal displays both roles on the same handset.
const signs=['Сова','Месяц','Ель','Колокол','Снежинка','Звезда'];
function route(){
 const a=[0,1,2,3,4,5];
 for(let i=5;i;i--){const j=crypto.getRandomValues(new Uint32Array(1))[0]%(i+1);[a[i],a[j]]=[a[j],a[i]];}
 return a.slice(0,4);
}
export function newNode(){
 return {signal:route()[0],order:route(),path:[],done:[],lights:[],attempt:0,until:0};
}
function fail(text){throw Object.assign(Error(text),{status:409});}
export function nodeMove(r,id,input,t){
 const f=r.station.rift,ids=r.lineup;
 if(f.ready){
  if(input.op!=='close'||input.attempt!==f.attempt)fail('Дождись общего сигнала.');
  if(!f.lights.includes(id))f.lights.push(id);
  if(!f.until)f.until=t+12000;
  return f.lights.length===ids.length;
 }
 if(id!==ids[f.done.length]||input.op!=='trace'||input.step!==f.path.length)fail('Посмотри, чей сейчас ход.');
 if(input.value!==f.order[f.path.length])fail('Знак не откликнулся. Повторите следующий знак вслух.');
 f.path.push(input.value);
 if(f.path.length===f.order.length){
  f.done.push(id);f.path=[];f.order=route();
  f.ready=f.done.length===ids.length;
 }
 return false;
}
export function nodeView(r,id,host,cast){
 const f=r.station.rift,ids=r.lineup,i=f.done.length;
 const v={node:0,solo:ids.length===1,ready:!!f.ready,lights:f.lights,attempt:f.attempt,lit:f.lights.includes(id),done:f.done,path:f.path};
 if(v.ready){v.signal=f.signal;v.call=signs[f.signal];}
 if(!v.ready){
  const navigator=ids[(i+1)%ids.length];
  v.turn=cast[ids[i]];v.guide=cast[navigator];
  if(!host){
   v.play=id===ids[i];v.labels=signs;
   if(id===navigator)v.route=f.order.map(j=>signs[j]);
  }
 }
 return v;
}

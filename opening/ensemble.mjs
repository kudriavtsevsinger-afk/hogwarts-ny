// Each node has a distinct cooperative verb. A missed countdown never erases a solved node.
const labels=['Часовая башня','Зимняя теплица','Запретный раздел'];
const notes=['Луна','Звезда','Пламя','Лист','Кристалл','Солнце'];
const marks=['Месяц','Ключ','Звезда','Перо','Лист','Волна'];
const shuffle=()=>{
 const order=[0,1,2,3,4,5];
 for(let i=5;i;i--){const j=crypto.getRandomValues(new Uint32Array(1))[0]%(i+1);[order[i],order[j]]=[order[j],order[i]];}
 return order;
};
const fail=text=>{throw Object.assign(Error(text),{status:409})};
export function newNode(node){
 return {node,order:shuffle(),done:[],lights:[],attempt:0,heat:{},until:0};
}
const heaters=ids=>ids.slice(0,ids.length>4?2:1);
const warm=(f,ids,t)=>heaters(ids).every(x=>f.heat[x]>t);
export function nodeMove(r,id,input,t){
 const f=r.station.rift,ids=r.lineup,i=ids.indexOf(id);
 if(input.node!==f.node||i<0)fail('Узел уже сменился.');
 if(f.ready){
  if(input.op!=='close'||input.attempt!==f.attempt)fail('Зажгите огни вместе по новому сигналу.');
  if(!f.lights.includes(id))f.lights.push(id);
  if(!f.until)f.until=t+12000;
  if(f.lights.length===ids.length){
   if(f.node===2)return true;
   r.station.rift=newNode(f.node+1);
  }
  return false;
 }
 if(f.node===0){
  if(input.op!=='note'||input.index!==f.done.length||id!==ids[f.done.length%ids.length])fail('Послушай, чья очередь.');
  if(input.value!==f.order[f.done.length])fail('Попроси напарника повторить знак.');
  f.done.push(id);f.ready=f.done.length===Math.max(4,ids.length);
 }else if(f.node===1){
  const keepers=heaters(ids);
  if(input.op==='heat'&&keepers.includes(id)){
   f.heat[id]=input.on===true?t+(ids.length===1?15000:2100):0;
  }else if(input.op==='thaw'&&(!keepers.includes(id)||ids.length===1)){
   if(!warm(f,ids,t))fail('Попроси друзей удержать тепло.');
   if(!f.done.includes(id))f.done.push(id);
   f.ready=f.done.length===Math.max(1,ids.length-keepers.length);
  }else fail('Проверь свою роль.');
 }else{
  if(input.op!=='join'||input.value!==f.order[i])fail('Уточни у друзей знак своей части.');
  if(!f.done.includes(id))f.done.push(id);
  f.ready=f.done.length===ids.length;
 }
 return false;
}
export function nodeView(r,id,host,cast,t){
 const f=r.station.rift,ids=r.lineup,i=ids.indexOf(id),n=ids.length;
 const v={node:f.node,name:labels[f.node],ready:!!f.ready,lights:f.lights,attempt:f.attempt,lit:f.lights.includes(id),done:f.done};
 if(f.ready)return v;
 if(!f.node){
  const j=f.done.length;v.total=Math.max(4,n);v.turn=cast[ids[j%n]];
  if(j)v.tone=f.order[j-1];
  if(!host){v.play=i===j%n;v.labels=notes;if(i===(j+1)%n)v.clue=notes[f.order[j]];}
 }else if(f.node===1){
  const keepers=heaters(ids);
  v.heat=keepers.filter(x=>f.heat[x]>t);v.keepers=keepers;v.warm=warm(f,ids,t);
  v.hold=keepers.includes(id);v.solo=n===1;
 }else if(!host){
  const j=(i+1)%n;v.forName=cast[ids[j]];v.clue=marks[f.order[j]];v.labels=marks;
 }
 return v;
}

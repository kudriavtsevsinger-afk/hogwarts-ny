// Server-authoritative party games. Only the addressed player receives a clue.
export const COOP_KINDS = ['relay', 'luggage', 'patronus', 'unison'];
const controls = ['Паровой клапан', 'Ночной фонарь', 'Звонок вагона', 'Звёздный компас', 'Лунный тормоз', 'Снежный маяк'];
const parcelNames = ['Алый саквояж с луной', 'Синий сундук со звездой', 'Зелёный чемодан с ключом', 'Белая шляпная коробка', 'Фиолетовый тубус с пером', 'Золотой кофр с солнцем'];
export const RUNES = ['Искра', 'Волна', 'Ветер'];
const random = n => crypto.getRandomValues(new Uint32Array(1))[0] % n;
const error = text => { throw Object.assign(Error(text), {status:409}); };
function shuffle(a) { a = [...a]; for(let i=a.length-1;i>0;i--){const j=random(i+1);[a[i],a[j]]=[a[j],a[i]];}return a; }
export function newCoop(kind, variant='') {
 return {kind,variant,mode:'brief',wave:0,waves:kind==='unison'?1:kind==='patronus'&&variant==='barrier'?2:3,
  epoch:0,ready:[],until:0,cooldowns:{},failures:0,mistakes:0,done:[],stats:{},boost:0};
}
function wave(c, ids, now) {
 c.epoch++;c.mode='countdown';c.until=now+3000;c.ready=[];c.done=[];c.cooldowns={};c.notices={};c.help=false;
 const offset=ids.length===1?0:1+random(ids.length-1);
 const targets=ids.map((_,i)=>ids[(i+offset)%ids.length]);
 c.orders=Object.fromEntries(ids.map((id,i)=>[id,{target:targets[i],control:controls[ids.indexOf(targets[i])],value:1+random(5)}]));
 c.assignments=Object.fromEntries(ids.map((id,i)=>[id,{target:targets[i],rune:random(3)}]));
 c.energy=Object.fromEntries(ids.map(id=>[id,2]));c.shields={};
 const names=shuffle(parcelNames).slice(0,ids.length);
 c.parcels=ids.map((id,i)=>({id:i,name:names[i],holder:id,owner:targets[i],passed:ids.length===1,loaded:false}));
 c.limit=c.kind==='unison'?30000:c.kind==='luggage'?35000-c.wave*3000:c.kind==='relay'?30000-c.wave*3000:26000-c.wave*3000;
 c.limit+=Math.min(c.failures*5000,15000)+c.boost;c.boost=0;
}
function wonWave(c, now) {c.mode='cleared';c.until=now+4000;}
export function tickCoop(c,ids,now) {
 if(c.mode==='countdown'&&now>=c.until){c.mode='active';c.until+=c.limit;}
 if(c.mode==='active'&&now>=c.until){c.mode='retry';c.failures++;c.ready=[];c.until=0;c.epoch++;}
 if(c.mode==='cleared'&&now>=c.until){if(++c.wave===c.waves){c.mode='won';return true;}wave(c,ids,now);}
 return c.mode==='won';
}
export function actCoop(c,ids,id,input,now) {
 if(input.epoch!==c.epoch)error('Раунд уже сменился');
 if(input.op==='ready') {
  if(!['brief','retry'].includes(c.mode))error('Раунд уже начался');
  if(!c.ready.includes(id))c.ready.push(id);
  if(c.ready.length===ids.length)wave(c,ids,now);
  return;
 }
 if(c.mode!=='active')error('Дождитесь начала раунда');
 if((c.cooldowns[id]||0)>now)error('Заклинание восстанавливается');
 const progress=()=>{c.stats[id]=(c.stats[id]||0)+1;};
 const miss=()=>{c.notices||={};c.notices[id]={text:'Не совпало. Минус две секунды — уточни у товарищей.',until:now+3000};c.mistakes++;c.until=Math.max(now+1000,c.until-2000);c.cooldowns[id]=now+1500;};
 if(c.kind==='relay'&&input.op==='control') {
  if(!Number.isInteger(input.value)||input.value<1||input.value>5||c.done.includes(id))error('Выберите положение своего прибора');
  const task=Object.values(c.orders).find(o=>o.target===id);
  if(input.value!==task.value){miss();return;}
  c.done.push(id);progress();
 } else if(c.kind==='luggage'&&['pass','load'].includes(input.op)) {
  const p=c.parcels.find(p=>p.id===input.parcel);
  if(!p||p.holder!==id||p.loaded)error('Багаж уже у другого участника');
  if(input.op==='pass') {
   if(!ids.includes(input.target)||input.target===id)error('Выберите другого участника');
   p.holder=input.target;p.passed=true;c.cooldowns[id]=now+450;progress();return;
  }
  if(p.owner!==id||!p.passed){miss();return;}
  p.loaded=true;c.done.push(id);progress();
 } else if(c.kind==='patronus'&&['charge','shield','cast'].includes(input.op)) {
  if(input.op==='charge') {
   if(c.energy[id]>=4)error('Свет уже накоплен');
   c.energy[id]++;c.cooldowns[id]=now+1600;return;
  }
  if(input.op==='shield') {
   const target=input.target;
   if(!ids.includes(target)||(target===id&&ids.length>1)||c.done.includes(target)||c.shields[target])error('Выберите товарища без защиты');
   if(c.energy[id]<1)error('Сначала накопите свет');
   c.energy[id]--;c.shields[target]=true;c.cooldowns[id]=now+700;progress();return;
  }
  if(c.done.includes(id)||!Number.isInteger(input.rune)||input.rune<0||input.rune>2)error('Тень уже исчезла');
  if(c.energy[id]<3||!c.shields[id])error('Нужны три искры света и щит товарища');
  const target=Object.values(c.assignments).find(o=>o.target===id);
  if(input.rune!==target.rune){c.energy[id]--;miss();return;}
  c.energy[id]-=3;c.shields[id]=false;c.done.push(id);progress();c.cooldowns[id]=now+700;
 } else if(c.kind==='unison'&&input.op==='unite') {
  if(c.done.includes(id))error('Ваш свет уже в круге');
  if(!c.done.length)c.until=now+6000;
  c.done.push(id);progress();
 } else error('Сейчас другое действие');
 if(c.done.length===ids.length)wonWave(c,now);
}
export function coopView(c,ids,id,host,now) {
 const v={kind:c.kind,variant:c.variant,mode:c.mode,wave:Math.min(c.wave+1,c.waves),waves:c.waves,epoch:c.epoch,
  remaining:Math.max(0,c.until-now),limit:c.limit||30000,ready:c.ready.length,isReady:c.ready.includes(id),completed:c.done.length,total:ids.length,
  self:host?undefined:id,notice:!host&&c.notices?.[id]?.until>now?c.notices[id].text:null,failures:c.failures,mistakes:c.mistakes,done:c.done,help:c.help,
  players:ids.map(id=>({id,done:c.done.includes(id),shield:!!c.shields?.[id],energy:c.energy?.[id]||0}))};
 if(!host) {
  v.cooldown=Math.max(0,(c.cooldowns[id]||0)-now);
  if(c.orders&&c.kind==='relay') {v.order=c.orders[id];v.control=controls[ids.indexOf(id)];v.orderDone=c.done.includes(v.order.target);if(c.help)v.answer=Object.values(c.orders).find(o=>o.target===id).value;}
  if(c.parcels&&c.kind==='luggage') {v.manifest=c.parcels.find(p=>p.owner===id)?.name;v.parcels=c.parcels.filter(p=>p.holder===id&&!p.loaded).map(p=>({id:p.id,name:p.name,...(c.help?{owner:p.owner}:{})}));}
  if(c.assignments&&c.kind==='patronus') {v.clue=c.assignments[id];v.clueDone=c.done.includes(v.clue.target);v.energy=c.energy[id];v.shield=!!c.shields[id];v.finished=c.done.includes(id);if(c.help)v.answer=Object.values(c.assignments).find(o=>o.target===id).rune;}
 }
 return v;
}
export function coopItem(c,item,ids,now) {
 if(!['active','retry'].includes(c.mode))error('Используйте предмет во время раунда');
 if(item==='shard'||item==='ticket') {if(c.mode!=='active')error('Сначала начните раунд');c.help=true;}
 else if(item==='lantern') {if(c.mode!=='active')error('Сначала начните раунд');c.until+=10000;if(c.kind==='patronus')for(const id of ids)if(!c.done.includes(id))c.shields[id]=true;}
 else if(item==='coin') {if(c.mode==='retry'){c.boost=15000;wave(c,ids,now);}else c.until+=15000;}
}
export function resumeCoop(c,delta) {if(c.until)c.until+=delta;for(const id of Object.keys(c.cooldowns))c.cooldowns[id]+=delta;for(const n of Object.values(c.notices||{}))n.until+=delta;}

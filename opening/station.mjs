import {chapters,places,witnesses,evidence,boy,instruments,moves} from './station-story.mjs';
import {LOCATIONS} from './endgame-rules.mjs';

const deny=text=>{throw Object.assign(Error(text),{status:409});};
const scene=r=>chapters[r.phase][r.station.index];
const key=r=>r.run+':station:'+r.phase+':'+r.station.index;
const lead=r=>r.lineup.includes('oleg')?'oleg':r.lineup[0];
const clean=s=>String(s??'').toUpperCase().replace(/[^А-ЯЁ]/g,'');
const normAngle=()=>crypto.getRandomValues(new Uint8Array(1))[0]%3;
const nodes=['Часовая башня','Теплица','Библиотека'];
const signs=['Полумесяц','Ключ','Звезда'];
const pressure=(e,t)=>e.latch||e.until>t;
const participant=(r,i)=>r.lineup[i%r.lineup.length];
function riftRole(r,id,node,offset){
 const seats=Math.min(3,r.lineup.length);
 return r.lineup.indexOf(id)%seats===(node+offset)%seats;
}
function enter(r,i,t){
 const a=r.station;a.index=i;a.at=t;a.open=false;a.reply=null;a.acks=[];a.receipts=[];a.token=0;
 const s=scene(r);
 if(s.id==='interview')a.witness=witnesses.map(()=>({asked:[],shown:false,done:false}));
 if(s.id==='ninth')r.flags.strikes=9;
 if(s.id==='custody')a.votes={};
 if(s.id==='hunt'){a.found=[];a.collected=[];}
 if(s.id==='reconstruction'){a.events=0;r.flags.strikes=10;}
 if(s.id==='engine')a.engine={stage:0,turn:0,until:0,latch:false,whistles:0};
 if(s.id==='boy'){a.asked=[];a.questions=[];r.flags.strikes=11;}
 if(s.id==='rift')a.rift={node:0,rhythm:normAngle(),sign:normAngle(),tuned:false,aligned:false};
 if(s.id==='ball')r.flags.strikes=12;
}
export function startStation(r,phase,t=Date.now()){
 r.flags||={};r.phase=phase;r.station={};enter(r,0,t);
}
function advance(r,t){
 const a=r.station;let i=a.index+1;
 if(['signature-recognized','promise'].includes(chapters[r.phase][i]?.id)&&!r.flags.pageProfessor)i++;
 if(i<chapters[r.phase].length)enter(r,i,t);
 else startStation(r,r.phase==='act3'?'act4':'finale',t);
}
export function tickStation(r,t=Date.now()){
 if(!r.station||r.pausedAt!=null)return false;
 const a=r.station,s=scene(r);
 if(s.id==='rift'&&a.rift.until&&t>=a.rift.until){
  a.rift.lights=[];
  a.rift.until=0;
  a.rift.attempt=(a.rift.attempt||0)+1;
  return true;
 }
 if(a.reply&&t>=a.reply.until){
  const next=a.reply.advance;a.reply=null;a.token++;if(next)advance(r,t);return true;
 }
 if(s.ms&&t>=a.at+s.ms){advance(r,t);return true;}
 return false;
}
export function shiftStation(r,d){const a=r.station;if(!a)return;a.at+=d;if(a.reply)a.reply.until+=d;if(a.driveAt)a.driveAt+=d;if(a.engine?.until)a.engine.until+=d;if(a.rift?.until)a.rift.until+=d;}
function say(a,speaker,text,t,advance=false,art=null){
 a.reply={speaker,text,art,until:t+Math.max(4800,text.length*78),advance};
}
export function stationAction(r,p,type,input,t=Date.now()){
 if(!p||!r.lineup.includes(p.id)||r.pausedAt!=null)deny('Игра сейчас на паузе или телефон не участвует.');
 tickStation(r,t);
 const a=r.station,s=scene(r),id=p.id;
 if(typeof input.nonce!=='string'||input.nonce.length>100||input.key!==key(r))deny('Сцена уже сменилась.');
 if(a.receipts.includes(input.nonce))return;
 if(a.reply)deny('Дослушайте ответ.');
 if(type==='begin'&&s.rules&&!a.open&&id===lead(r)){a.open=true;if(s.id==='engine')a.driveAt=t;}
 else if(!a.open||!s.rules)deny('Дождитесь начала сцены.');
 else if(s.id==='interview'&&type==='witness'){
  const w=witnesses[input.w],state=a.witness[input.w];if(!Number.isInteger(input.w)||!w||state.done)deny('Свидетель уже дал показания.');
  if(input.op==='ask'){
   const q=input.q;if(!Number.isInteger(q)||!w.questions[q]||state.asked.includes(q))deny('Этот вопрос уже прозвучал.');
   if(state.asked.length){if(input.pay==='magnifier'&&r.act3.inventory.magnifier&&!r.act3.used.magnifier)r.act3.used.magnifier=true;
    else if(input.pay==='coin'&&r.bank.balance>=1){r.bank.balance--;r.bank.spent++;r.bank.ledger.push({key:key(r)+':ask:'+input.w+':'+q,amount:-1,balance:r.bank.balance});}
    else deny('Для дополнительного вопроса нужна монета или лупа.');}
   state.asked.push(q);say(a,w.name,w.answers[q],t,false,w.art);
  }else if(input.op==='show'&&state.asked.length&&!state.shown){state.shown=true;say(a,w.name,['Журнал? Дайте взглянуть… Кто поставил здесь это время?','Его собственная подпись. Значит, билет он проверил лично.','Да. Это тот самый отчёт. Я хорошо помню дату.'][input.w],t,false,w.art);}
  else if(input.op==='press'&&state.shown){state.done=true;say(a,w.name,w.truth,t,a.witness.every(x=>x.done),w.art);}
  else deny('Сначала задайте вопрос и покажите улику.');
 }else if(['envelope','promise','spell'].includes(s.id)&&type==='confirm'&&id===lead(r)){advance(r,t);}
 else if(s.id==='custody'&&type==='vote'&&['professor','grey'].includes(input.value)&&!a.votes[id]){
  a.votes[id]=input.value;
  if(Object.keys(a.votes).length===r.lineup.length){const yes=Object.values(a.votes).filter(v=>v==='professor').length;r.flags.pageProfessor=yes*2===r.lineup.length?a.votes[lead(r)]==='professor':yes*2>r.lineup.length;advance(r,t);}
 }else if(s.id==='hunt'&&type==='found'){
  const i=input.part;if(!Number.isInteger(i)||i<0||i>4||participant(r,i)!==id||a.found.includes(i))deny('Этот фрагмент уже найден или назначен другому игроку.');
  a.found.push(i);
 }else if(s.id==='hunt'&&type==='collect'){
  const i=input.item;
  if(!Number.isInteger(i)||i<1||i>=evidence.length||participant(r,i)!==id)deny('Проверь свою улику.');
  a.collected??=[];
  if(!a.collected.includes(i))a.collected.push(i);
 }else if(s.id==='hunt'&&type==='identify'&&a.found.length===5&&(a.collected?.length??0)===5){
  if(!['ТОБИАСМАРШ','МАРШТОБИАС','ТМАРШ','МАРШТ'].includes(clean(input.name)))deny('Сверьте фамилию и имя или инициал на билете.');
  advance(r,t);
 }else if(s.id==='reconstruction'&&type==='evidence'){
  if(input.slot!==a.events)deny('Табло уже обновилось.');
  if(input.item!==a.events)deny('Эта улика относится к другому моменту. Сверьте её с расписанием.');
  const i=a.events++;say(a,'31 декабря 1986',evidence[i][2],t,a.events===6,evidence[i][3]);a.reply.until=Math.max(a.reply.until,t+7600);
 }else if(s.id==='engine'&&type==='drive'){
  const e=a.engine,n=input.instrument;if(!Number.isInteger(n)||participant(r,n)!==id||input.stage!==e.stage)deny('Дождитесь своей команды.');
  if(n===0&&e.stage===0){if(!['hold','release'].includes(input.move))deny('Возьмите клапан.');if(r.lineup.length===1)e.latch=input.move==='hold';else e.until=input.move==='hold'?t+2400:0;}
  else if(n===1&&e.stage===0&&input.move==='quarter'&&pressure(e,t)){if(input.quarter!==e.turn)deny('Маховик уже продвинулся.');if(++e.turn===4){e.stage++;a.driveAt=t;}}
  else if(e.stage>=1&&e.stage<=4&&n===e.stage+1&&input.move==='finish'){if(n===5&&input.count!==e.whistles)deny('Сигнал уже принят.');a.driveAt=t;if(n!==5||++e.whistles===2)e.stage++;if(e.stage===5)advance(r,t);}
  else deny('Нужен пар или другой прибор.');
 }else if(s.id==='boy'&&type==='askBoy'&&!a.asked.includes(id)&&Number.isInteger(input.q)&&boy[input.q]){
  a.questions??=[];
  if(a.questions.includes(input.q))deny('Тобиас уже отвечал на этот вопрос. Выбери другой.');
  a.questions.push(input.q);a.asked.push(id);say(a,'Тобиас',boy[input.q][1],t,a.asked.length===r.lineup.length);
 }else if(s.id==='wishes'&&type==='return'&&!a.acks.includes(id)){a.acks.push(id);if(a.acks.length===r.lineup.length)advance(r,t);}
 else if(s.id==='proposal'&&type==='offerTerms'&&!a.acks.includes(id)){a.acks.push(id);if(a.acks.length===r.lineup.length){r.flags.vaneSupervised=true;advance(r,t);}}
 else if(s.id==='rift'&&type==='rift'){
  const f=a.rift,i=f.node;if(input.node!==i)deny('Узел уже восстановлен.');
  if(input.op==='tune'&&riftRole(r,id,i,1)&&input.value===f.rhythm)f.tuned=true;
  else if(input.op==='align'&&riftRole(r,id,i,2)&&input.value===f.sign)f.aligned=true;
  else if(input.op==='close'&&f.tuned&&f.aligned){
   if(input.attempt!==(f.attempt||0))deny('Свет погас. Подайте новый сигнал вместе.');
   f.lights??=[];
   if(!f.lights.includes(id))f.lights.push(id);
   if(!f.until)f.until=t+12000;
   if(f.lights.length===r.lineup.length){
    if(i===2)advance(r,t);
    else a.rift={node:i+1,rhythm:normAngle(),sign:normAngle(),tuned:false,aligned:false};
   }
  }
  else deny('Сверьтесь с напарником: механизм ещё не совпал.');
 }else deny('Это действие сейчас недоступно.');
 if(a===r.station){a.receipts.push(input.nonce);a.receipts=a.receipts.slice(-80);}
}
export function stationView(r,id,host,cast,t=Date.now()){
 const a=r.station,s=scene(r),leadPlayer=id===lead(r),engine=a.engine,reply=a.reply;
 const v={id:s.id,key:key(r),phase:r.phase,title:s.title,speaker:s.speaker,text:s.text,place:s.place,
  rules:s.rules,open:a.open,canLead:leadPlayer,background:places[s.place],cast:r.lineup.map(i=>({id:i,name:cast[i]}))};
 v.doorOpen=!r.flags.pageProfessor||s.id==='enter-door';
 if(s.id==='proposal')v.answered=a.acks.includes(id);
 if(s.id==='encounter'){v.text=r.flags.pageProfessor?'Минерва… Вы принесли протокол? Если школа его заберёт, мальчик исчезнет. Я не открою дверь.':'Вы вернули мне страницу. Да, я помог Вейну. Я думал, что возвращаю ребёнка домой. Пойдёмте, я сам открою проход.';}
 if(s.id==='interview')v.witnesses=witnesses.map((w,i)=>({name:w.name,art:w.art,truth:a.witness[i].done?w.truth:null,...(!host?{...a.witness[i],questions:w.questions,evidence:w.evidence,retort:w.retort}:{})}));
 if(s.id==='interview'&&!host)v.lens=!!r.act3?.inventory.magnifier&&!r.act3.used.magnifier;
 if(s.id==='custody')v.voted=!!a.votes[id];
 if(s.id==='hunt'){v.count=a.found.length;v.collected=a.collected?.length??0;
  if(!host)v.objects=evidence.flatMap(([name],i)=>i&&participant(r,i)===id?[{name,i,found:!!a.collected?.includes(i)}]:[]);
  if(!host)v.spots=LOCATIONS.flatMap((name,i)=>participant(r,i)===id?[{name,i,found:a.found.includes(i)}]:[]);}
 if(s.id==='reconstruction'){v.events=a.events;v.timeline=evidence.map((e,i)=>i<a.events?e[1]:'');v.options=[3,0,5,2,1,4].filter(i=>i>=a.events).map(i=>({i,name:evidence[i][0]}));}
 if(s.id==='engine'){v.engine={stage:engine.stage,turn:engine.turn,whistles:engine.whistles,steam:pressure(engine,r.pausedAt??t),command:moves[engine.stage],tools:instruments.flatMap((name,i)=>participant(r,i)===id?[{name,i}]:[]),solo:r.lineup.length===1};}
 if(s.id==='boy'){v.asked=a.asked.includes(id);v.count=a.asked.length;if(!host)v.questions=boy.map((q,i)=>a.questions?.includes(i)?null:q[0]);}
 if(s.id==='wishes'&&!host){v.wish=r.players.get(id)?.flags?.wish_text||r.wishes?.[id]||'';v.answered=a.acks.includes(id);}
 if(s.id==='rift'){
  const f=a.rift,i=f.node;
  v.seconds=f.until?Math.ceil(Math.max(0,f.until-(r.pausedAt??t))/1000):0;
  const role=k=>riftRole(r,id,i,k);v.rift={node:i,lights:f.lights||[],lit:!!f.lights?.includes(id),attempt:f.attempt||0,name:nodes[i],tuned:f.tuned,aligned:f.aligned,signs,...(!host?{beat:role(0)?f.rhythm+1:null,sign:role(1)?signs[f.sign]:null,tune:role(1),align:role(2)}:{})};}
 if(['approach','boy','choice-boy','crossing'].includes(s.id))v.background='/art/station/gate.webp';
 if(s.id==='toast')v.background='/art/station/thaw.webp';
 if(reply){v.reply={speaker:reply.speaker,text:reply.text,art:reply.art};if(s.id==='reconstruction')v.background='/art/station/'+evidence[a.events-1][3]+'.webp';}
 return v;
}

import {objects,tags,evidence,timeClaims} from './bureau.mjs';
import {bogView} from './boggart.mjs';
import {archive,archiveView,archiveAction} from './platform-evidence.mjs';
import {COOP_KINDS,newCoop,tickCoop,actCoop,coopView,coopItem,resumeCoop} from './cooperative.mjs';
import {ACT4,FINALE} from './endgame-script.mjs';
import {FRAGMENTS,norm,whisperCorrect,SYMBOLS,BARRIER_ORDER,ARCHIVE,TRACE_OPTIONS,TRACE_ANSWER,TRACE_FACTS,QUESTIONS,PERSONAL,LOCATIONS,assignedDocs,ownsBurner} from './endgame-rules.mjs';
import {findings} from './act3-rules.mjs';
import {score} from './quiz.mjs';
import {expireAbility} from './act2-rules.mjs';
const fail=m=>{throw Object.assign(Error(m),{status:409});};
const rnd=n=>crypto.getRandomValues(new Uint32Array(1))[0]%n;
const shuffled=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=rnd(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;};
export const ITEMS=[
 {id:'lantern',name:'Фонарь с обожжённой ручкой',cost:3,description:'Добавляет 10 секунд к раунду. В битве патронусов также защищает всех участников.'},
 {id:'shard',name:'Осколок зеркала',cost:4,description:'Раскрывает личные команды текущего раунда или выводы архива. Исчезает после применения.'},
 {id:'ticket',name:'Старый билет без номера',cost:2,description:'Показывает получателей всего багажа в текущем раунде Камеры хранения.'},
 {id:'coin',name:'Монета с дыркой',cost:1,description:'Добавляет 15 секунд. После неудачи перезапускает только текущий раунд с запасом времени.'}
].map(x=>({...x,image:'/art/endgame/'+(x.id==='shard'?'mirror-shard':x.id)+'.webp'}));
export const steps=r=>r.phase==='act4'?ACT4:FINALE;
export const step=r=>steps(r)[r.endgame.index];
const key=r=>r.run+':'+r.phase+':'+r.endgame.serial;
function message(r,text,now){r.endgame.event={text,at:now};}
function spend(r,cost,id){if(r.bank.ledger.some(e=>e.key===id))return;if(r.bank.balance<cost)fail('Недостаточно монет');r.bank.balance-=cost;r.bank.spent+=cost;r.bank.ledger.push({key:id,amount:-cost,balance:r.bank.balance});}
function flag(r,id){r.flags[id]=true;r.flags.cluesFound=[...new Set([...(r.flags.cluesFound||[]),id])];}
function enter(r,i,t){const a=r.endgame,list=steps(r);while(list[i]?.branch&&list[i].branch!==r.flags.ending)i++;if(!list[i])return;const s=list[i];a.index=i;a.serial++;a.at=t;a.deadline=s.duration?t+s.duration:0;a.ready=[];a.vote=null;a.event=null;
 if(s.strikes)r.flags.strikes=s.strikes;
 if(s.clue)flag(r,s.clue);
 if(COOP_KINDS.includes(s.kind))a.coop=newCoop(s.kind,s.id);
 if(s.kind==='whisper')a.fragments=shuffled(FRAGMENTS);
 if(s.kind==='lockers'){a.lockers={sequence:shuffled([1,2,3,4,5,6,7,8,9]),hidden:1,mode:'show',at:t,until:t+9000,position:0,errors:0,failures:0,version:0,revealed:false,ready:[]};}
 if(s.kind==='barrier'){a.barrier={off:[],protected:{},rekindle:t+20000,hold:0,errors:0,last:0};}
 if(s.kind==='voices'){a.voices={round:0,failures:0,near:0,progress:{},lastFailure:null};voiceRound(r,t);}
 if(s.kind==='boggart')a.bog={round:0,mode:'brief'};
 if(s.kind==='ticket'){delete a.archive;a.found=[];a.ticketStage='hunt';}
 if(s.kind==='bureau'){a.bureau={turn:0,correct:0};}
 if(s.kind==='decision')a.choices={};
 if(s.kind==='personal'){a.personal=0;a.deadline=t+10000;}
 if(s.kind==='seal'){a.sealAt=t;a.sealErrors=0;}
}
const next=(r,t)=>enter(r,r.endgame.index+1,t);
export function beginEndgame(r,phase='act4',t=Date.now()){
 r.phase=phase;r.flags||={};r.flags.strikes=phase==='act4'?9:11;
 const old=r.endgame;r.endgame={index:0,serial:(old?.serial||0)+1,at:t,deadline:0,receipts:[],ready:[],inventory:old?.inventory||{},used:old?.used||{},hints:[],event:null,lockUntil:0};
 for(const id of r.lineup)expireAbility(r.players.get(id));enter(r,0,t);
}
function lockerFail(r,t){const a=r.endgame,h=a.lockers;h.lastFailure={position:h.position,errors:h.errors,failures:h.failures};h.errors++;if(h.errors%3===0)h.failures++;h.mode='failed';h.until=t+3500;a.serial++;a.vote=null;message(r,'Очередь сбилась. Обсудите порядок и попробуйте снова.',t);}
function lockerShow(r,t){const h=r.endgame.lockers;h.position=0;h.mode='show';h.at=t;h.until=t+9*(h.failures>=2?1500:1000);h.ready=[];h.version++;r.endgame.serial++;r.endgame.vote=null;}
function voiceRound(r,t){const a=r.endgame,h=a.voices;h.round++;h.progress={};h.lock={};h.reveal={};h.near=0;h.retryAt=0;h.at=t;h.readyAt={};const ids=shuffled(QUESTIONS.map(q=>q.id));h.questions=Object.fromEntries(r.lineup.map((id,i)=>[id,ids.slice(i*2,i*2+2)]));for(const id of r.lineup){h.progress[id]=0;h.readyAt[id]=t+1000;}a.serial++;a.vote=null;}
function finishDecision(r,t){const a=r.endgame,enterVotes=Object.values(a.choices).filter(v=>v==='enter').length,stopVotes=Object.values(a.choices).filter(v=>v==='stop').length;r.flags.ending=enterVotes>r.lineup.length/2?'enter':'stop';r.flags.finalDecisionByDumbledore=enterVotes<=r.lineup.length/2&&stopVotes<=r.lineup.length/2;next(r,t);}
export function tickEndgame(r,now=Date.now()){
 if(!['act4','finale'].includes(r.phase)||r.pausedAt!=null)return false;const a=r.endgame;if(a.vote&&now>=a.vote.until)a.vote=null;
 for(let n=0;n<80;n++){const s=step(r);
  if(s.kind==='boggart'){a.bog||={round:0,mode:'brief'};if(a.bog.mode==='result'&&now>=a.deadline){if(a.bog.round===1){flag(r,'whisperSolved');next(r,now);}else{a.bog={round:1,mode:'play'};a.serial++;a.deadline=0;}continue;}}
  if(COOP_KINDS.includes(s.kind)){if(!a.coop||a.coop.kind!==s.kind||a.coop.variant!==s.id)a.coop=newCoop(s.kind,s.id);if(tickCoop(a.coop,r.lineup,now)){const f={whisper:'whisperSolved',lockers:'suitcaseFound',barrier:'barrierBroken',voices:'voicesWon',seal:'ritualStopped'}[s.id];if(f)flag(r,f);r.flags.coopResults||={};r.flags.coopResults[s.id]={mistakes:a.coop.mistakes,retries:a.coop.failures,contributions:{...a.coop.stats}};next(r,now);continue;}}
  if(s.kind==='lockers'){const h=a.lockers;if(h.mode==='show'&&now>=h.until){h.mode='plan';h.ready=[];a.serial++;continue;}if(h.mode==='input'&&now>h.until){lockerFail(r,h.until);continue;}if(h.mode==='failed'&&now>=h.until){lockerShow(r,h.until);continue;}}
  if(s.kind==='barrier'){const h=a.barrier;if(h.hold&&now>=h.hold&&h.hold<=h.rekindle){flag(r,'barrierBroken');next(r,h.hold);continue;}if(now>=h.rekindle){const eligible=h.off.filter(b=>(h.protected[b]||0)<=h.rekindle);if(eligible.length){const b=eligible[rnd(eligible.length)];h.off=h.off.filter(x=>x!==b);h.hold=0;message(r,'Вейн: «Вы торопитесь. Это первая ошибка людей, которым не хватает времени».',h.rekindle);}h.rekindle+=20000;continue;}}
  if(s.kind==='voices'){const h=a.voices;if(h.retryAt&&now>=h.retryAt){voiceRound(r,now);continue;}if(r.lineup.every(id=>h.progress[id]===2)){flag(r,'voicesWon');next(r,now);continue;}}
  if(s.kind==='decision'&&(now>=a.deadline||r.lineup.every(id=>id in a.choices))){finishDecision(r,now);continue;}
  if(s.kind==='personal'&&now>=a.deadline){if(++a.personal<r.lineup.length){a.at=a.deadline;a.deadline+=10000;a.serial++;}else next(r,a.deadline);continue;}
  if(s.id==='act4-end'&&now>=a.deadline){beginEndgame(r,'finale',now);return true;}
  if(s.duration&&s.kind!=='decision'&&now>=a.deadline){next(r,a.deadline);continue;}
  break;
 }
 // The last Act IV cut owns the handoff, so reload cannot return to its title.
 if(r.phase==='act4'&&step(r).id==='act4-end'&&now>=r.endgame.deadline)beginEndgame(r,'finale',now);
 return true;
}
function usable(r,item,p){const a=r.endgame,s=step(r);if(!a.inventory[item]||a.used[item])return false;
 if(COOP_KINDS.includes(s.kind)){const c=a.coop;if(!c||s.kind==='unison')return false;return item==='coin'?['active','retry'].includes(c.mode):c.mode==='active'&&(item==='lantern'||item==='shard'&&!c.help&&s.kind!=='unison'||item==='ticket'&&s.kind==='luggage'&&!c.help);}
 if(item==='shard')return ['whisper','trace'].includes(s.kind)||s.kind==='voices'&&a.voices.progress[p?.id]<2&&!a.voices.retryAt;
 if(item==='ticket')return s.kind==='lockers'&&!a.lockers.revealed;
 if(item==='lantern')return s.kind==='barrier'&&a.barrier.off.some(b=>ownsBurner(r.lineup.indexOf(p?.id),r.lineup.length,b));
 if(item==='coin')return s.kind==='lockers'&&a.lockers.mode==='failed'||s.kind==='voices'&&!!a.voices.retryAt;return false;
}
function hintTarget(r,target){const a=r.endgame,s=step(r);if(target==='archiveStamp')return s.kind==='trace'&&!r.flags.extraStamp?7:null;const definitions={whisper1:[1,'whisper'],whisper2:[2,'whisper'],locker:[1,'lockers'],traceName:[1,'trace'],tracePlace:[2,'trace']};const d=definitions[target];if(!d||s.kind!==d[1]||a.hints.includes(target))return null;return d[0];}
function purchase(r,t){const a=r.endgame,v=a.vote;if(!v)return;if(v.key!==key(r)||r.bank.balance<v.cost){a.vote=null;return;}spend(r,v.cost,r.phase+':buy:'+v.id);if(v.target==='archiveStamp')r.flags.extraStamp=true;else if(ITEMS.some(i=>i.id===v.target))a.inventory[v.target]=true;else{a.hints.push(v.target);if(v.target==='locker')a.lockers.revealed=true;}a.vote=null;}
export function endgameAction(r,p,type,input,now=Date.now()){
 if(!['act4','finale'].includes(r.phase)||!p||!r.lineup.includes(p.id))fail('Нет доступа');if(r.pausedAt!=null)fail('Игра на паузе');tickEndgame(r,now);const a=r.endgame,s=step(r),id=p.id,pi=r.lineup.indexOf(id);
 if(typeof input.nonce!=='string'||input.nonce.length>100)fail('Обновите страницу');if(a.receipts.includes(input.nonce))return;if(input.key!==key(r))fail('Этот момент уже изменился');
 if(type==='boggart'){const b=a.bog;if(s.kind!=='boggart'||!b)fail('Сейчас другое действие');if(b.mode==='brief'){if(!a.ready.includes(id))a.ready.push(id);if(a.ready.length===r.lineup.length){b.mode='play';a.serial++;}}else if(b.mode==='play'&&id===r.lineup[(b.round+1)%r.lineup.length]&&Number.isInteger(input.pick)&&input.pick>=0&&input.pick<3){b.pick=input.pick;b.mode='result';a.deadline=now+8000;a.serial++;}else fail('Сейчас слово у другого участника');
 }else if(type==='tag'){
  if(s.kind!=='bureau')fail('Бюро закрыто');
  const b=a.bureau||={turn:0,correct:0},object=objects[b.turn];
  if(Number(input.turn)!==b.turn||!/^[012]$/.test(String(input.tag))||!/^[012]$/.test(String(input.clue))||!tags[Number(input.tag)]||!evidence[Number(input.clue)])fail('Уточните бирку и улику');
  if(object.tag===Number(input.tag)&&object.clue===Number(input.clue))b.correct++;
  b.turn++;a.serial++;
  if(b.turn===objects.length){r.flags.bureauCorrect=b.correct;if(b.correct===3&&!r.bank.ledger.some(e=>e.key==='bureau:award')){r.flags.extraStamp=true;r.bank.earned+=4;r.bank.balance+=4;r.bank.ledger.push({key:'bureau:award',amount:4,balance:r.bank.balance});}flag(r,'suitcaseFound');next(r,now);}
 }else if(type==='checkTime'){
  const index=input.claim,checks=a.checks||=[];
  if(s.kind!=='trace'||!Number.isInteger(index)||!timeClaims[index]||checks.includes(index)||checks.length>=(r.lineup.length===1?1:2)+Number(!!r.flags.extraStamp))fail('Проверка недоступна');
  checks.push(index);
 }else if(type==='found'){
  const i=input.part;
  if(s.kind!=='ticket'||a.ticketStage!=='hunt'||!Number.isInteger(i)||i<0||i>=5||i%r.lineup.length!==pi||a.found.includes(i))fail('Часть уже отмечена или назначена другому игроку');
  a.found.push(i);
  if(a.found.length===5){a.archive=archive();a.ticketStage='archive';a.serial++;}
 }else if(type==='coop'){if(!COOP_KINDS.includes(s.kind))fail('Раунд уже завершён');actCoop(a.coop,r.lineup,id,input,now);
 }else if(type==='ready'){if(['ready','shop'].includes(s.kind)){if(a.vote)fail('Дождитесь голосования');if(!a.ready.includes(id))a.ready.push(id);if(a.ready.length===r.lineup.length)next(r,now);}
  else if(s.kind==='lockers'&&a.lockers.mode==='plan'){const h=a.lockers;if(!h.ready.includes(id))h.ready.push(id);if(h.ready.length===r.lineup.length){h.mode='input';h.until=now+4000;a.serial++;a.vote=null;}}else fail('Сейчас другое действие');
 }else if(type==='whisper'){if(s.kind!=='whisper'||typeof input.answer!=='string'||input.answer.length>160)fail('Введите две фразы');if(whisperCorrect(input.answer)){flag(r,'whisperSolved');next(r,now);}else message(r,'Проверьте, все ли семь фрагментов вошли в две фразы.',now);
 }else if(type==='locker'){const h=a.lockers,b=input.number;if(s.kind!=='lockers'||h.mode!=='input'||input.version!==h.version||!Number.isInteger(b)||b<1||b>9||(b-1)%r.lineup.length!==pi)fail('Это не ваш шкафчик');if(b!==h.sequence[h.position])lockerFail(r,now);else{h.position++;h.until=now+4000;if(h.position===9){flag(r,'suitcaseFound');next(r,now);}}
 }else if(type==='archive'){if(s.kind!=='ticket'||!a.archive)fail('Сейчас другое действие');if(archiveAction(a.archive,id,r.lineup,input)){if(a.ticketStage==='archive'){a.ticketStage='flip';delete a.archive;a.serial++;}else{flag(r,'ticketFound');next(r,now);}}
 }else if(type==='ticketAnswer'){if(s.kind!=='ticket'||a.archive||(a.ticketStage&&a.ticketStage!=='flip')||typeof input.front!=='string'||typeof input.back!=='string'||input.front.length>80||input.back.length>80)fail('Прочитайте обе стороны билета');if(['МАРШТ','ТМАРШ'].includes(norm(input.front))&&norm(input.back)==='НЕОТПУСКАЙ'){if(a.ticketStage==='flip'){flag(r,'ticketFound');next(r,now);}else{a.archive=archive();a.serial++;}}else message(r,'Проверьте фамилию с инициалом и надпись на обороте.',now);
 }else if(type==='trace'){if(s.kind!=='trace'||now<a.lockUntil)fail('Дайте архиву несколько секунд');if(Object.keys(TRACE_ANSWER).some(k=>!TRACE_OPTIONS[k].some(o=>o[0]===input[k])))fail('Укажите выводы и время доступа к шкафу');if(Object.entries(TRACE_ANSWER).every(([k,v])=>input[k]===v)){flag(r,'traceSolved');next(r,now);}else{a.lockUntil=now+4000;message(r,'Не все выводы подтверждены. Сопоставьте документы.',now);}
 }else if(type==='burner'){const h=a.barrier,b=input.burner;if(s.kind!=='barrier'||!Number.isInteger(b)||!ownsBurner(pi,r.lineup.length,b)||b<0||b>3||h.off.includes(b))fail('Выберите свою горелку');if(now-h.last<400)fail('Дождитесь отклика огня');h.last=now;const expected=BARRIER_ORDER.find(x=>!h.off.includes(x));if(b!==expected){h.errors++;h.off=[];h.hold=0;message(r,'Вейн: «Нет, нет. Порядок важен. В этой работе порядок — это всё».',now);}else{h.off.push(b);if(h.off.length===4)h.hold=now+3000;else if(h.off.length===3)message(r,'Вейн: «Интересно. Вы работаете слаженно. Редкость».',now);}
 }else if(type==='answerVoice'){const h=a.voices,pos=h.progress[id];if(s.kind!=='voices'||pos>=2||h.retryAt||now<(h.readyAt[id]||0)||now<(h.lock[id]||0)||input.round!==h.round||input.position!==pos||!Number.isInteger(input.answer)||input.answer<0||input.answer>2)fail('Вопрос уже изменился');const q=QUESTIONS[h.questions[id][pos]];if(input.answer===q.answer){h.progress[id]++;h.readyAt[id]=now+1000;message(r,'Вейн: «Хорошая память. Идём дальше».',now);}else{h.near++;h.lock[id]=now+3000;message(r,h.near===2?'Вейн: «Два шага. Ещё один — и мне хватит времени».':'Вейн: «Нет. Ты помнишь хуже, чем думаешь. Или не хочешь помнить».',now);if(h.near>=3){h.lastFailure={progress:{...h.progress},questions:structuredClone(h.questions)};h.failures++;h.retryAt=now+6000;a.serial++;a.vote=null;}}
 }else if(type==='decision'){if(s.kind!=='decision'||id in a.choices||!['stop','enter'].includes(input.choice))fail('Выбор недоступен');a.choices[id]=input.choice;p.flags||={};p.flags.final_choice=input.choice;
 }else if(type==='seal'){if(s.kind!=='seal')fail('Ритуал уже завершён');const symbol=Math.floor((now-a.sealAt)/1600)%4;if(symbol===3){flag(r,'ritualStopped');next(r,now);}else{a.sealErrors++;message(r,'Дождитесь символа инея на общем экране.',now);}
 }else if(type==='propose'){if(a.vote)fail('Уже идёт голосование');const item=ITEMS.find(x=>x.id===input.target);const cost=item&&item.id!=='ticket'&&s.kind==='shop'&&!a.inventory[item.id]?item.cost:hintTarget(r,input.target);if(cost==null)fail('Покупка недоступна');if(r.bank.balance<cost)fail('Недостаточно монет');a.vote={id:crypto.randomUUID(),target:input.target,cost,key:key(r),yes:[id],no:[],until:now+30000};if(a.vote.yes.length>=Math.ceil(r.lineup.length*.6))purchase(r,now);
 }else if(type==='vote'){const v=a.vote;if(!v||v.id!==input.voteId||[...v.yes,...v.no].includes(id)||typeof input.yes!=='boolean')fail('Голос недоступен');(input.yes?v.yes:v.no).push(id);if(v.yes.length>=Math.ceil(r.lineup.length*.6))purchase(r,now);else if(v.no.length>r.lineup.length-Math.ceil(r.lineup.length*.6))a.vote=null;
 }else if(type==='use'){const item=input.item;if(!usable(r,item,p))fail('Предмет сейчас недоступен');
  if(COOP_KINDS.includes(s.kind)){coopItem(a.coop,item,r.lineup,now);a.used[item]=true;a.receipts.push(input.nonce);a.receipts=a.receipts.slice(-250);tickEndgame(r,now);return;}
  if(item==='shard'){if(s.kind==='whisper')a.hints.push('whisperFull');else if(s.kind==='trace')a.hints.push('traceFull');else a.voices.reveal[id]=a.voices.progress[id];}
  if(item==='ticket')a.lockers.revealed=true;
  if(item==='lantern'){if(!a.barrier.off.includes(input.burner)||!ownsBurner(pi,r.lineup.length,input.burner))fail('Выберите свою погашенную горелку');a.barrier.protected[input.burner]=now+30000;}
  if(item==='coin'){if(s.kind==='lockers'){const h=a.lockers,last=h.lastFailure;h.errors=last.errors;h.failures=last.failures;h.position=0;h.mode='plan';h.ready=[];h.version++;}else{const h=a.voices;h.progress={...h.lastFailure.progress};h.questions=structuredClone(h.lastFailure.questions);h.retryAt=0;h.near=0;h.failures=Math.max(0,h.failures-1);h.readyAt=Object.fromEntries(r.lineup.map(id=>[id,now+1000]));}a.serial++;a.vote=null;}
  a.used[item]=true;
 }else fail('Неизвестное действие');a.receipts.push(input.nonce);a.receipts=a.receipts.slice(-250);tickEndgame(r,now);
}
const locationUrl=l=>l==='feast'?'/art/castle/great-hall.webp':l==='feast-detail'?'/art/castle/feast-table.webp':'/art/endgame/'+(l||'platform')+'.webp';
const actorFor=s=>({'Дамблдор':'dumbledore','Макгонагалл':'mcgonagall','Проводник':'conductor','Продавщица':'vendor','Смотритель':'caretaker','Корнелиус Вейн':'cornelius'})[s];
export function endgameView(r,cast,id,host,now=Date.now()){
 const a=r.endgame,s=step(r),t=r.pausedAt??now,p=r.players.get(id),pi=r.lineup.indexOf(id),v={...s,key:key(r),phase:r.phase,cast:r.lineup.map(id=>({id,name:cast[id]})),total:r.lineup.length,ready:a.ready.length,isReady:a.ready.includes(id),remaining:Math.max(0,a.deadline-t),event:a.event&&t-a.event.at<5000?a.event.text:null,background:locationUrl(s.location)};
 v.inventory=ITEMS.filter(i=>a.inventory[i.id]&&!a.used[i.id]).map(i=>({...i,usable:usable(r,i.id,p),help:i.description}));
 if(a.vote)v.vote={id:a.vote.id,target:a.vote.target,cost:a.vote.cost,yes:a.vote.yes.length,no:a.vote.no.length,remaining:Math.max(0,a.vote.until-t),voted:[...a.vote.yes,...a.vote.no].includes(id)};
 if(COOP_KINDS.includes(s.kind))v.coop=coopView(a.coop||newCoop(s.kind,s.id),r.lineup,id,host,t);
 if(s.kind==='boggart')v.bog=bogView(a.bog||{round:0,mode:'brief'},r.lineup,id,host);
 if(s.kind==='shop')v.items=ITEMS.filter(i=>i.id!=='ticket').map(i=>({...i,bought:!!a.inventory[i.id]}));
 if(s.kind==='whisper'){if(!host)v.fragments=a.fragments.filter((_,i)=>i%r.lineup.length===pi);v.hints=a.hints.filter(x=>x.startsWith('whisper'));}
 if(s.kind==='lockers'){const h=a.lockers;v.lockers={mode:h.mode,position:h.position,errors:h.errors,failures:h.failures,version:h.version,remaining:Math.max(0,h.until-t),ready:h.ready.length,isReady:h.ready.includes(id),revealed:h.revealed};
  if(host){v.lockers.open=h.sequence.slice(0,h.position);if(h.mode==='show'){const i=Math.floor((t-h.at)/(h.failures>=2?1500:1000));v.lockers.flash=h.sequence[i]??null;}}
  else{v.lockers.owned=Array.from({length:9},(_,i)=>i+1).filter(b=>(b-1)%r.lineup.length===pi).map(b=>({number:b,position:b===h.hidden&&!h.revealed?null:h.sequence.indexOf(b)+1,open:h.sequence.slice(0,h.position).includes(b)}));if(pi===1)v.lockers.foreign={number:h.hidden,position:h.sequence.indexOf(h.hidden)+1};}
 }
 if(s.kind==='ticket'&&a.archive){v.archive=archiveView(a.archive,id,host);v.text='Архив платформы';v.instruction=({seals:'Найдите свои печати на архивном листе.',discuss:'Расскажите друг другу, что удалось прочитать.',answer:'Почему Марш остался на платформе?'})[a.archive.phase];}
 if(s.kind==='bureau'){
  const b=a.bureau||{turn:0,correct:0};v.bureau={turn:b.turn,object:objects[b.turn].name,tags,evidence};
 }
 if(s.kind==='ticket'){v.ticketStage=a.ticketStage;v.found=a.found||[];
  if(!host)v.huntLocations=LOCATIONS.map((name,part)=>({name,part,found:v.found.includes(part)})).filter(l=>l.part%r.lineup.length===pi);
  if(a.ticketStage==='flip'){v.text='Билет Марша';v.instruction='Сложите пять найденных частей. Прочитайте имя, переверните билет и прочитайте надпись.';}
 }
 if(s.kind==='trace'){const checks=a.checks||[];v.stamps={left:(r.lineup.length===1?1:2)+Number(!!r.flags.extraStamp)-checks.length,extra:!!r.flags.extraStamp,claims:timeClaims.map((c,i)=>({text:c.text,result:checks.includes(i)?c.result:null}))};}
 if(s.kind==='ticket'&&!host)v.locations=LOCATIONS.filter((_,i)=>i%r.lineup.length===pi);
 if(s.kind==='trace'){if(!host){v.documents=assignedDocs(pi,r.lineup.length);v.options=TRACE_OPTIONS;}v.hints=a.hints.filter(x=>x.startsWith('trace')).flatMap(k=>k==='traceFull'?TRACE_FACTS:[TRACE_FACTS[k==='traceName'?0:1]]);v.locked=Math.max(0,a.lockUntil-t);}
 if(s.kind==='barrier'){const h=a.barrier;v.barrier={off:h.off,holding:Math.max(0,h.hold-t),remaining:Math.max(0,h.rekindle-t),errors:h.errors,protected:Object.keys(h.protected).filter(b=>h.protected[b]>t).map(Number)};if(!host){v.barrier.owned=SYMBOLS.filter(b=>ownsBurner(pi,r.lineup.length,b.id));v.documents=assignedDocs(pi,r.lineup.length);}}
 if(s.kind==='voices'){const h=a.voices;v.voices={near:h.near,completed:Object.values(h.progress).reduce((x,n)=>x+n,0),total:r.lineup.length*2,retry:Math.max(0,h.retryAt-t),failures:h.failures};if(!host){const pos=h.progress[id];Object.assign(v.voices,{position:pos,round:h.round,locked:Math.max(0,(h.lock[id]||0)-t)});if(pos<2){const q=QUESTIONS[h.questions[id][pos]];v.voices.question={id:q.id,text:q.text,options:q.options};v.voices.wishIntro=t<h.readyAt[id];if(v.voices.wishIntro)v.voices.wish=p.flags?.wish_text||'Вспомни, чего ты пожелал в начале пути.';if(h.reveal[id]===pos||h.failures>=2)v.voices.hint=q.options[q.answer];}}}
 if(s.kind==='decision'){v.votes=Object.keys(a.choices).length;v.answered=id in a.choices;}
 if(s.id==='decision-result')v.text=r.flags.finalDecisionByDumbledore?'Дамблдор: «Я остановлю ритуал. Вам не нужно нести этот выбор одним».':r.flags.ending==='stop'?'Ритуал будет остановлен.':'Команда позволяет Вейну войти.';
 if(s.kind==='seal'&&host)v.symbol=SYMBOLS[Math.floor((t-a.sealAt)/1600)%4];
 if(s.kind==='personal'){const who=r.lineup[a.personal];v.recipient={id:who,name:cast[who]};v.speaker='Дамблдор';v.text=PERSONAL[score(r.players.get(who).answers).role];}
 if(s.kind==='memorial')v.memorial=r.flags.ending==='enter'?{title:'ТОБИАС МАРШ',subtitle:s.id==='remembered'?'Его помнили.':'По ту сторону времени.'}:{title:s.id==='remembered'?'Тобиас Марш. Его помнили.':'ТОБИАС МАРШ · 1965–1986',subtitle:s.id==='remembered'?'':'Теперь можно.'};
 // The alternate ending must not claim that Tobias has been released.
 if(r.flags.ending==='enter'&&s.id==='farewell-2')v.text='Я сорок лет держал эту дверь. Сегодня вы выбрали за её порогом другую дорогу. Я всё ещё не знаю, сумею ли отпустить.';
 if(r.flags.ending==='enter'&&s.id==='farewell-5')v.text='Вы произнесли его имя. Не в журнале, не в протоколе — вслух. Теперь я знаю, что его помню не только я.';
 if(s.kind==='end')v.summary={ending:r.flags.ending,coins:r.bank.balance,strikes:12};
 const visual=s.kind==='black'?'blackout':s.kind==='bell'||s.kind==='clock'?'clock-stopped':s.kind==='personal'||s.location==='feast'?'castle-dialogue':'castle-dialogue';
 const scene={id:s.id,key:key(r),chapter:r.phase==='act4'?10:11,visual,backgroundUrl:v.background,actor:actorFor(v.speaker),speaker:v.speaker,text:['line','personal'].includes(s.kind)?v.text:'',expression:s.location==='feast'?'smile':'concerned',clock:['clock','bell'].includes(s.kind),clockTime:s.clockTime||'23:59',cast:v.cast,elapsedMs:t-a.at,music:s.music===null||['clock','bell','black'].includes(s.kind)||s.location==='hearth'?null:s.location?.startsWith('feast')?'christmas':'ambient-4',musicBoost:s.location?.startsWith('feast')?1.3:.35,...(s.bellCount?{cue:'bell-sequence',bellCount:s.bellCount,bellInterval:s.bellInterval||5}:{}),...(s.cue?{cue:s.cue,cueDuration:s.cueDuration}:{}),soundCut:s.kind==='black'};
 if(s.kind==='boggart'&&a.bog?.round===1&&a.bog.mode==='play'){scene.cue='bag-rustle';scene.elapsedMs=0;}
 if(s.kind==='boggart'&&a.bog?.round===1&&a.bog.mode==='result')scene.spokenAside='А можно я в этот раз просто для продуктов?';

 if(v.coop?.mode==='active'){scene.musicBoost=.65;scene.musicUrgent=v.coop.remaining<10000;}
 if(s.id==='platform-reveal')scene.newspaper=true;
 if(s.id==='celebration-clock')scene.music='christmas';
 if(s.id==='toast-1'){scene.actor=null;scene.castGroup=true;scene.castPose='toast';scene.visual='hall-guests';}
 return{endgame:v,...(host?{scene}:{journal:findings(r).concat(r.flags.whisperSolved?[{title:'Шёпот',text:'Я не приходил. Меня не отпустили.'}]:[],r.flags.ticketFound?[{title:'Билет',text:'Тобиас Марш. На обороте: НЕ ОТПУСКАЙ.'}]:[],r.flags.traceSolved?[{title:'След',text:TRACE_FACTS.join(' ')}]:[])})};
}
export function resumeEndgame(r,delta){const a=r.endgame;if(!a)return;if(a.coop)resumeCoop(a.coop,delta);for(const k of ['at','deadline','lockUntil','sealAt'])if(a[k])a[k]+=delta;if(a.vote)a.vote.until+=delta;if(a.event)a.event.at+=delta;if(a.lockers){a.lockers.at+=delta;a.lockers.until+=delta;}if(a.barrier){a.barrier.rekindle+=delta;if(a.barrier.hold)a.barrier.hold+=delta;if(a.barrier.last)a.barrier.last+=delta;for(const k of Object.keys(a.barrier.protected))a.barrier.protected[k]+=delta;}if(a.voices){a.voices.at+=delta;if(a.voices.retryAt)a.voices.retryAt+=delta;for(const map of ['readyAt','lock'])for(const id of Object.keys(a.voices[map]))a.voices[map][id]+=delta;}}

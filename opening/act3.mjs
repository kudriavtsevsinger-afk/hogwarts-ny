import {score} from './quiz.mjs';
import {spendAbility,expireAbility} from './act2-rules.mjs';
import {STEPS} from './act3-script.mjs';
import {ANSWER,normalize,GUARDS,positions,move,DIRS,PORTRAITS,FALSE_CLAIM,TESTIMONY,PAGE,ABILITIES,findings} from './act3-rules.mjs';
export {STEPS};
const fail=m=>{throw Object.assign(Error(m),{status:409});};
const art='/art/act3/';
export const ITEMS=[
 {id:'candle',name:'Свеча ясного пламени',cost:4,image:art+'candle.webp',description:'Гасит один шум в Ночном обходе.'},
 {id:'invisible',name:'Пергамент-невидимка',cost:2,image:art+'parchment.webp',description:'Выбранный участник прикрывает общую тележку от стражей на один ход.'},
 {id:'watch',name:'Карманные часы «Тик-так»',cost:2,image:'/art/act1/props/watch.webp',description:'Добавляют 30 секунд к голосованию за ход.'},
 {id:'magnifier',name:'Лупа Слизнорта',cost:3,image:'/art/act1/props/magnifier.webp',description:'Раскрывает часть расшифровки или верное время в показаниях. Один раз.'}];
const revised={
 title:{cue:'act-theme',cueDuration:10.176},entrance:{speaker:'Макгонагалл',text:'Я уже слышала этот гудок в замке. В новогоднюю ночь восемьдесят шестого. Утром я сама отнесла отчёт в библиотеку.'},
 'pince-books':{text:'Вот отчёт. Вчера я проверяла переплёт — страница была на месте.'},
 'pince-page':{text:'Сегодня в 23:41 я услышала, как рвут бумагу. К полке я подошла, когда посетитель уже ушёл.'},
 'ledger-outsider':{kind:'signature',duration:0,text:'Переверните свои билеты. Кто проверял их на платформе? Сравните подпись с инициалами в журнале.'},
 'ledger-initials':{text:'«Проверил Э. Грей». Теперь вы знаете, кто взял книгу.'},
 'patrol-key':{text:'До полки Брума тележку довезёте? Только тихо. Левое колесо скрипит. Вот ключ.'}
};
export const step=r=>{const s=STEPS[r.act3.index];return r.stationEdition&&revised[s.id]?{...s,...revised[s.id]}:s;};
const key=r=>r.run+':act3:'+r.act3.serial;
function money(r,n,id){if(r.bank.ledger.some(x=>x.key===id))return;if(n>0&&r.act3.noRewards)n=0;if(r.bank.balance+n<0)fail('Недостаточно монет');r.bank.balance+=n;r.bank[n<0?'spent':'earned']+=Math.abs(n);r.bank.ledger.push({key:id,amount:n,balance:r.bank.balance});}
function clue(r,id){r.flags.cluesFound=[...new Set([...(r.flags.cluesFound||[]),id])];}
function event(r,text,cue,now){r.act3.event={id:crypto.randomUUID(),text,cue,at:now};}
function enter(r,index,t){const a=r.act3;a.index=index;a.serial++;a.at=t;a.deadline=STEPS[index].duration?t+STEPS[index].duration:0;a.ready=[];a.vote=null;a.event=null;const s=step(r);if(r.stationEdition&&revised[s.id]?.text)a.deadline=t+Math.max(5000,s.text.length*83);
 if(s.kind==='patrol'){a.patrol={round:0,cell:'A1',history:['A1'],noise:0,penalty:0,failures:0,attempt:1,mode:'flash',until:t+4000,votes:{},invisible:null,spy:{},tied:[]};}
 if(s.kind==='page'){r.flags.pageFound=true;clue(r,'page');}
 if(s.kind==='choice')a.choices={};
 if(s.kind==='bell')r.flags.strikes=9;
 if(s.id==='station'){r.flags.stationScent=true;clue(r,'station-scent');}
 if(s.kind==='end')for(const id of r.lineup)expireAbility(r.players.get(id));
}
const next=(r,t)=>enter(r,r.act3.index+1,t);
export function beginAct3(r,t=Date.now()){r.phase='act3';r.flags={...(r.flags||{}),strikes:6};if(r.act2?.index>15)r.flags.herbSolved=true;
 r.act3={index:0,serial:0,at:t,deadline:0,ready:[],inventory:{},used:{},receipts:[],formHints:0,formLetters:0,formErrors:0,noRewards:false,keyBought:false,testHints:[],testErrors:0,testLock:0,testPending:null,falseClaims:{},choices:{}};
 for(const item of ['watch','magnifier']){const old=item==='watch'&&r.act2?.inventory?.watch?r.act2:r.act1;if(old?.inventory?.[item]&&!old.used?.[item])r.act3.inventory[item]=true;}
 for(const id of r.lineup){const p=r.players.get(id);expireAbility(p);p.ability={...ABILITIES[score(p.answers).role],act:'act3',usedInAct:null,spent:false};}
 enter(r,0,t);
}
function patrolReset(r,t){const h=r.act3.patrol;h.failures++;h.attempt++;h.round=0;h.cell='A1';h.history=['A1'];h.noise=0;h.invisible=null;h.votes={};h.spy={};h.mode='flash';h.until=t+4000;r.act3.serial++;r.act3.vote=null;}
function roundStart(r,t){const a=r.act3,h=a.patrol;h.mode='flash';h.until=t+4000;h.votes={};h.invisible=null;h.tied=[];a.serial++;a.vote=null;if(h.round===3)event(r,'Филч: «Норрис, если это опять тени, я тебя на диету посажу».',null,t);}
// Search the repeating guard schedule, including a deliberate wait.
function safeStep(cell,round){
 const queue=[[cell,round,null]],seen=new Set();
 for(const [here,t,first] of queue){
  if(here==='E4')return first;
  const key=here+':'+t%6;if(seen.has(key))continue;seen.add(key);
  for(const d of ['right','down','stay','up','left']){
   const next=move(here,d);
   if(next&&!positions(t+1).some(g=>g.cell===next))queue.push([next,t+1,first||d]);
  }
 }
 return null;
}
function moveCart(r,dir,t){const a=r.act3,h=a.patrol;h.direction=dir;h.round++;const target=move(h.cell,dir)||h.cell;h.previous=h.cell;h.history.push(target);if(h.history.length>40)h.history.shift();h.cell=target;
 const caught=positions(h.round).some(g=>g.cell===target)&&!h.invisible;
 if(caught){h.noise++;h.penalty++;h.history.pop();h.cell=h.history.at(-1);event(r,'Филч: «Ага! Я знал! Я всегда знал!»','cat-meow',t);}
 else event(r,'',h.cell==='E4'?'unlock':'patrol-wheel',t);
 h.mode=h.cell==='E4'?'success':h.noise>=3?'caught':'resolve';h.until=t+(h.mode==='success'?3500:h.mode==='resolve'?1800:5500);h.votes={};a.serial++;a.vote=null;
 if(h.mode==='success'){r.flags.patrolDone=true;money(r,h.failures?0:Math.max(0,3-h.penalty),'act3:patrol');}
}
function decide(r,t){const h=r.act3.patrol,counts={};for(const v of Object.values(h.votes))counts[v]=(counts[v]||0)+1;const max=Math.max(0,...Object.values(counts)),tied=Object.keys(counts).filter(d=>counts[d]===max);
 const leader=r.lineup.find(id=>{const a=r.players.get(id).ability;return a?.id==='leader_word'&&a.act==='act3'&&!a.spent;});
 if(tied.length>1&&leader){h.mode='tie';h.tied=tied;h.leader=leader;h.until=t+10000;r.act3.serial++;r.act3.vote=null;return;}
 moveCart(r,tied.length===1?tied[0]:'stay',t);
}
function choiceResult(r,t){const a=r.act3,yes=Object.values(a.choices).filter(v=>v==='show').length;r.flags.told_mcgonagall=yes>r.lineup.length/2;r.flags.journalWithTeam=!r.flags.told_mcgonagall;next(r,t);}
export function tickAct3(r,now=Date.now()){if(r.phase!=='act3'||r.pausedAt!=null)return false;const a=r.act3;if(a.vote&&now>=a.vote.until)a.vote=null;
 for(let guard=0;guard<60;guard++){const s=step(r);
 if(r.stationEdition&&s.id==='portraits-intro')break;
 if(s.kind==='register'&&now-a.at>=600000&&!a.noRewards){a.noRewards=true;event(r,'Мадам Пинс: «Ключ повторяется по кругу. Считайте только буквы; цифры и пробелы пропускайте».',null,now);}
 if(s.kind==='testimony'&&a.testPending&&now>=a.testLock){const ok=a.testPending.correct;a.testPending=null;if(ok){r.flags.testimonySolved=true;money(r,a.testErrors===0?2:1,'act3:testimony');next(r,now);continue;}a.testErrors++;event(r,'Портреты не согласны. Проверьте все три вывода.',null,now);}
 if(s.kind==='patrol'){const h=a.patrol;if(now>=h.until){const at=h.until;if(h.mode==='flash'){h.mode='vote';h.until=at+15000;a.serial++;event(r,'','patrol-vote',at);continue;}if(h.mode==='vote'){decide(r,at);continue;}if(h.mode==='tie'){moveCart(r,'stay',at);continue;}if(h.mode==='success'){next(r,at);continue;}if(['caught','retry'].includes(h.mode)){patrolReset(r,at);continue;}roundStart(r,at);continue;}}
 if(s.kind==='choice'&&(now>=a.deadline||r.lineup.every(id=>id in a.choices))){choiceResult(r,now);continue;}
 if(s.duration&&s.kind!=='choice'&&now>=a.deadline){next(r,a.deadline);continue;}break;}
 return true;
}
function purchase(r,t){const a=r.act3,v=a.vote;if(!v)return;if(v.key!==key(r)||r.bank.balance<v.cost){a.vote=null;return;}money(r,-v.cost,'act3:buy:'+v.id);
 if(v.target==='formHint')a.formHints++;else if(v.target==='key')a.keyBought=true;else if(v.target==='broomHint'||v.target==='scarfHint')a.testHints.push(v.target);else a.inventory[v.target]=true;a.vote=null;
}
function usable(r,id){const a=r.act3,s=step(r),h=a.patrol;if(id==='magnifier')return s.kind==='register'&&a.formLetters<4||s.kind==='testimony'&&!a.testHints.includes('time');if(!h||s.kind!=='patrol')return false;if(id==='candle')return ['flash','vote'].includes(h.mode)&&h.noise>0;return h.mode==='vote'&&(id==='watch'||id==='invisible'&&!h.invisible);}
function abilityUseful(r,p){const id=p?.ability?.id,a=r.act3,s=step(r),h=a.patrol;if(!p?.ability||p.ability.act!=='act3'||p.ability.spent)return false;
 if(id==='maker_touch')return s.kind==='register'&&a.formLetters<3;
 if(id==='read_between')return s.kind==='testimony'&&Object.keys(a.falseClaims).length<3&&!a.testPending;
 if(s.kind!=='patrol')return false;
 return id==='brave_stand'?h.noise>0&&['flash','vote'].includes(h.mode):id==='spy_routes'?['flash','vote'].includes(h.mode):id==='care'?h.mode==='vote':id==='leader_word'&&h.mode==='tie'&&h.leader===p.id;
}
export function act3Action(r,p,type,input,now=Date.now()){if(r.phase!=='act3'||!p||!r.lineup.includes(p.id))fail('Нет доступа');if(r.pausedAt!=null)fail('Игра на паузе');tickAct3(r,now);const a=r.act3,s=step(r),id=p.id;if(input.nonce&&a.receipts.includes(input.nonce))return;if(input.key!==key(r))fail('Этот момент уже изменился');
 if(type==='signature'&&s.kind==='signature'){if(!['ЭГРЕЙ','ЭДВАРДГРЕЙ','ГРЕЙ'].includes(normalize(String(input.name||'').slice(0,80))))fail('Сравните штамп с инициалами в журнале.');r.flags.identifiedGrey=true;next(r,now);}
 else if(type==='ready'){if(!['ready','shop','page'].includes(s.kind)||a.vote)fail('Сейчас нужно другое действие');if(!a.ready.includes(id))a.ready.push(id);if(a.ready.length===r.lineup.length)next(r,now);}
 else if(type==='answer'){if(s.kind!=='register'||typeof input.answer!=='string'||input.answer.length>150)fail('Введите расшифровку');if(normalize(input.answer)===normalize(ANSWER)){r.flags.registerSolved=true;clue(r,'initials');money(r,!a.formHints&&!a.formLetters&&!a.keyBought?1:0,'act3:register');next(r,now);}else{a.formErrors++;event(r,'Расшифровка пока не совпадает. Проверьте буквы и время.',null,now);}}
 else if(type==='move'){const h=a.patrol;if(s.kind!=='patrol'||h.mode!=='vote'||id in h.votes||!Object.hasOwn(DIRS,input.direction)||!move(h.cell,input.direction))fail('Ход недоступен');h.votes[id]=input.direction;if(r.lineup.every(id=>id in h.votes))decide(r,now);}
 else if(type==='testimony'){if(s.kind!=='testimony'||now<a.testLock||a.testPending)fail('Портреты ещё обсуждают ответ');if(!['23:41','23:44','23:52'].includes(input.time)||!['green','red','none'].includes(input.scarf)||!['broom','neighbor','fire'].includes(input.place))fail('Выберите все три ответа');a.testPending={correct:Object.entries(TESTIMONY).every(([k,v])=>input[k]===v)};a.testLock=now+5000;}
 else if(type==='choice'){if(s.kind!=='choice'||id in a.choices||!['show','silent'].includes(input.choice))fail('Выбор недоступен');a.choices[id]=input.choice;p.flags||={};p.flags.act3_journal_choice=input.choice;}
 else if(type==='propose'){if(a.vote)fail('Уже идёт голосование');let cost;const item=ITEMS.find(i=>i.id===input.target);
 if(item&&s.kind==='shop'&&!a.inventory[item.id])cost=item.cost;
 else if(input.target==='formHint'&&s.kind==='register'&&a.formHints<2)cost=1;
 else if(input.target==='key'&&s.kind==='register'&&!r.flags.herbSolved&&!a.keyBought)cost=1;
 else if(['broomHint','scarfHint'].includes(input.target)&&s.kind==='testimony'&&!a.testHints.includes(input.target)&&!a.testPending)cost=input.target==='broomHint'?1:2;
 else fail('Покупка недоступна');if(r.bank.balance<cost)fail('Недостаточно монет');a.vote={id:crypto.randomUUID(),target:input.target,cost,key:key(r),yes:[id],no:[],until:now+30000};if(a.vote.yes.length>=Math.ceil(r.lineup.length*.6))purchase(r,now);
 }
 else if(type==='vote'){const v=a.vote;if(!v||v.id!==input.voteId||[...v.yes,...v.no].includes(id)||typeof input.yes!=='boolean')fail('Голос недоступен');(input.yes?v.yes:v.no).push(id);if(v.yes.length>=Math.ceil(r.lineup.length*.6))purchase(r,now);else if(v.no.length>r.lineup.length-Math.ceil(r.lineup.length*.6))a.vote=null;}
 else if(type==='use'||type==='ability'){const ability=type==='ability',aid=ability?p.ability?.id:input.item,h=a.patrol;
 if(ability?!abilityUseful(r,p):!a.inventory[aid]||a.used[aid]||!usable(r,aid))fail('Сейчас это недоступно');
 if(aid==='candle'||aid==='brave_stand'){h.noise--;h.penalty=Math.max(0,h.penalty-1);}
 else if(aid==='watch'||aid==='care')h.until+=aid==='watch'?30000:20000;
 else if(aid==='invisible'){if(!r.lineup.includes(input.player))fail('Выберите участника');h.invisible=input.player;}
 else if(aid==='spy_routes')h.spy[id]=h.round;
 else if(aid==='leader_word'){if(!h.tied.includes(input.direction))fail('Выберите одно из направлений ничьей');moveCart(r,input.direction,now);}
 else if(aid==='maker_touch')a.formLetters=Math.max(a.formLetters,3);
 else if(aid==='read_between'){if(!Object.hasOwn(FALSE_CLAIM,input.portrait)||input.portrait in a.falseClaims)fail('Выберите другой портрет');a.falseClaims[input.portrait]=FALSE_CLAIM[input.portrait];}
 else if(aid==='magnifier'){if(s.kind==='register')a.formLetters=4;else a.testHints.push('time');}
 if(ability)spendAbility(p,'act3',aid);else a.used[aid]=true;
 }else fail('Неизвестное действие');
 if(input.nonce)a.receipts.push(input.nonce);a.receipts=a.receipts.slice(-200);tickAct3(r,now);
}
export function act3View(r,cast,id,host,now=Date.now()){const a=r.act3,s=step(r),t=r.pausedAt??now,p=r.players.get(id),h=a.patrol;
 const v={...s,key:key(r),cast:r.lineup.map(id=>({id,name:cast[id]})),remaining:Math.max(0,a.deadline-t),ready:a.ready.length,isReady:a.ready.includes(id),total:r.lineup.length,inventory:ITEMS.filter(i=>a.inventory[i.id]&&!a.used[i.id]).map(i=>({...i,help:i.description,usable:usable(r,i.id)})),event:a.event&&t-a.event.at<5000?a.event.text:null};
 if(a.vote)v.vote={id:a.vote.id,target:a.vote.target,cost:a.vote.cost,yes:a.vote.yes.length,no:a.vote.no.length,needed:Math.ceil(r.lineup.length*.6),remaining:Math.max(0,a.vote.until-t),voted:[...a.vote.yes,...a.vote.no].includes(id)};
 if(s.kind==='shop')v.items=ITEMS.map(i=>({...i,bought:!!a.inventory[i.id]}));
 if(s.kind==='register'){v.hints=[...(a.formHints?['Цифры не трогаем. Только буквы.']:[]),...(a.formHints>1?['Первая буква: В.']:[])];v.letters=ANSWER.replace(/\s/g,'').slice(0,a.formLetters);v.keyAvailable=!!r.flags.herbSolved||a.keyBought;v.keyBought=a.keyBought;if(v.keyAvailable)v.foundKey='715294';v.freeHelp=a.noRewards;v.nudge=t-a.at>=360000?'Мадам Пинс: «Я всё ещё жду расшифровку».':null;}
 if(s.kind==='patrol'){v.patrol={round:h.round,turn:h.round+1,attempt:h.attempt,cell:h.cell,mode:h.mode,noise:h.noise,remaining:Math.max(0,h.until-t),voted:id in h.votes,votes:Object.keys(h.votes).length,invisible:h.invisible?cast[h.invisible]:null,direction:['resolve','success','caught','retry'].includes(h.mode)?h.direction:null,legal:Object.keys(DIRS).filter(d=>move(h.cell,d)),hint:h.failures>=2?'B2, C2, D2, E2. Раньше там стоял шкаф.':null,guide:h.failures>=2||h.round>=12?safeStep(h.cell,h.round):null};
 if(host&&s.kind==='patrol')Object.assign(v.patrol,{history:h.history,previous:h.previous});
 if(host&&h.mode==='flash')v.patrol.guards=positions(h.round);
 if(!host&&p){const assigned=GUARDS.filter((_,i)=>i%Math.min(3,r.lineup.length)===r.lineup.indexOf(id)%3);v.patrol.assigned=assigned.map(g=>({id:g.id,name:g.name,current:g.cycle[h.round%6],next:g.cycle[(h.round+1)%6]}));if(h.spy[id]===h.round)v.patrol.forecast=[1,2].map(delta=>({round:h.round+delta,guards:positions(h.round+delta)}));if(h.mode==='tie'&&h.leader===id)v.patrol.tied=h.tied;}
 }
 if(s.kind==='testimony'){v.portraits=PORTRAITS.map(q=>({id:q.id,name:q.name,image:art+q.id+'.webp',...(q.id in a.falseClaims?{falseIndex:a.falseClaims[q.id],falseText:q.statements[a.falseClaims[q.id]]}:{})}));v.checking=!!a.testPending;v.locked=Math.max(0,a.testLock-t);v.hints=a.testHints.map(k=>({broomHint:'Спросите того, кто спал. Он путает время.',scarfHint:'Сравните шарф у всех троих.',time:'Верное время — 23:41.'}[k]));v.hintIds=a.testHints;}
 if(s.kind==='page')v.page=PAGE;
 if(s.kind==='choice'){v.answered=id in a.choices;v.votes=Object.keys(a.choices).length;}
 if(s.kind==='decision')v.text=r.flags.told_mcgonagall?'Журнал передан Макгонагалл.':'Журнал остаётся у команды.';
 if(s.kind==='end')v.summary={earned:r.bank.ledger.filter(e=>e.key.startsWith('act3:')&&e.amount>0).reduce((n,e)=>n+e.amount,0),spent:r.bank.ledger.filter(e=>e.key.startsWith('act3:')&&e.amount<0).reduce((n,e)=>n-e.amount,0),strikes:9};
 if(!host&&abilityUseful(r,p))v.ability=p.ability;
 return{act3:v,...(host?{scene:{...s,key:key(r),chapter:9,elapsedMs:t-a.at,music:s.music===undefined?(s.kind==='patrol'?'tension':'ambient-4'):s.music,musicBoost:.28},soundEvent:a.event&&a.event.cue&&t-a.event.at<4000?{id:a.event.id,cue:a.event.cue}:null}:{}),...(!host?{journal:findings(r).concat(a.keyBought&&!r.flags.herbSolved?[{title:'Ключ Пинс',text:'715294'}]:[])}:{})};
}

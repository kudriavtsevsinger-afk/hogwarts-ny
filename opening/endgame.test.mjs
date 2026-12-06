import {moveCoop} from './coop-test-support.mjs';
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {beginEndgame,tickEndgame,endgameAction,endgameView,step,resumeEndgame} from './endgame.mjs';
import {ACT4,FINALE} from './endgame-script.mjs';import {BARRIER_ORDER,QUESTIONS,TRACE_ANSWER,ownsBurner,FRAGMENTS} from './endgame-rules.mjs';
import {createBank} from './economy.mjs';import {beginAct2,act2View,STEPS as A2} from './act2.mjs';import {OpeningRoom} from './worker.mjs';
const cast={oleg:'Олег',sima:'Сима',masha:'Маша',vanya:'Ваня',liza:'Лиза',amina:'Амина'};
function game(n=3){const ids=Object.keys(cast).slice(0,n),r={host:'screen',run:'endtest',lineup:ids,players:new Map(ids.map(id=>[id,{id,token:id,answers:Array(8).fill(0),flags:{wish_text:'Личное желание '+id}}])),bank:createBank(),flags:{strikes:9,herbSolved:true}};let time=100000;beginEndgame(r,'act4',time);const view=(id=ids[0],host=false)=>endgameView(r,cast,id,host,time);const act=(id,type,data={})=>endgameAction(r,r.players.get(id),type,{key:view(id).endgame.key,nonce:crypto.randomUUID(),...data},time);return{r,ids,view,act,get t(){return time;},set t(t){time=t;},tick(){tickEndgame(r,time);}};}
function play(g,choice='stop',stopAt=null,collect=null){const {r,ids,act,view}=g;let loops=0;while(step(r).kind!=='end'){
 assert(++loops<1500,'game stuck at '+step(r).id);const s=step(r),a=r.endgame;if(s.id===stopAt)return;
 if(collect&&!collect[s.id])collect[s.id]=structuredClone({...view(ids[0],true),phase:r.phase,run:r.run,paused:false,bank:{balance:r.bank.balance}});
 if(collect&&!collect[s.id+'-phone'])collect[s.id+'-phone']=structuredClone({...view(ids[0],false),phase:r.phase,run:r.run,paused:false,bank:{balance:r.bank.balance}});
 if(g.r.endgame.coop&&['relay','luggage','patronus','unison'].includes(s.kind)){if(collect&&!collect[s.id+'-'+a.coop.mode]){collect[s.id+'-'+a.coop.mode]=structuredClone({...view(ids[0],true),phase:r.phase,run:r.run,paused:false,bank:{balance:r.bank.balance}});collect[s.id+'-'+a.coop.mode+'-phone']=structuredClone({...view(ids[0],false),phase:r.phase,run:r.run,paused:false,bank:{balance:r.bank.balance}});}moveCoop(g);continue;}
 if(s.kind==='personal'){g.t=a.deadline;g.tick();continue;}
 if(s.duration&&s.kind!=='decision'){g.t=a.deadline;g.tick();continue;}
 if(['ready','shop'].includes(s.kind)){for(const id of ids)act(id,'ready');}
 else if(s.kind==='boggart'){const b=a.bog;if(b.mode==='brief')for(const id of ids)act(id,'boggart');else if(b.mode==='play')act(ids[(b.round+1)%ids.length],'boggart',{pick:1});else{g.t=a.deadline;g.tick();}}
 else if(s.kind==='whisper')act(ids[0],'whisper',{answer:'Меня не отпустили. Я не приходил.'});
 else if(s.kind==='lockers'){const h=a.lockers;if(['show','failed'].includes(h.mode)){g.t=h.until;g.tick();}else if(h.mode==='plan'){for(const id of ids)act(id,'ready');}else{const b=h.sequence[h.position];g.t+=250;act(ids[(b-1)%ids.length],'locker',{number:b,version:h.version});}}
 else if(s.kind==='bureau'){const pairs=[[2,1],[0,2],[1,0]],turn=a.bureau.turn;act(ids[0],'tag',{turn,tag:pairs[turn][0],clue:pairs[turn][1]});}
 else if(s.kind==='ticket'&&a.ticketStage==='hunt'){for(let i=0;i<5;i++)act(ids[i%ids.length],'found',{part:i});}
 else if(s.kind==='ticket'&&a.archive){const ar=a.archive;for(const id of ids){const v=view(id).endgame.archive;if(v.phase==='seals')act(id,'archive',{op:'open',number:ar.seals.find(x=>!x.owner).number});else if(v.phase==='discuss')act(id,'archive',{op:'heard'});else{act(id,'archive',{op:'answer',answer:0});break;}}}
 else if(s.kind==='ticket')act(ids[0],'ticketAnswer',{front:'МАРШ Т.',back:'Не отпускай'});
 else if(s.kind==='trace')act(ids[0],'trace',TRACE_ANSWER);
 else if(s.kind==='barrier'){const b=BARRIER_ORDER.find(b=>!a.barrier.off.includes(b));if(b!=null){g.t+=500;act(ids.find((_,i)=>ownsBurner(i,ids.length,b)),'burner',{burner:b});}else{g.t=a.barrier.hold;g.tick();}}
 else if(s.kind==='voices'){const h=a.voices;const id=ids.find(id=>h.progress[id]<2),position=h.progress[id];g.t=Math.max(g.t+100,h.readyAt[id]);act(id,'answerVoice',{round:h.round,position,answer:QUESTIONS[h.questions[id][position]].answer});}
 else if(s.kind==='decision'){for(const id of ids)act(id,'decision',{choice});}
 else if(s.kind==='seal'){g.t=a.sealAt+4800;act(ids[0],'seal');}else assert.fail('unsupported '+s.kind);
 }
}
for(let n=3;n<=6;n++)for(const choice of ['stop','enter'])test(`${n} players finish Act IV and ${choice} ending without skipping puzzles`,()=>{const g=game(n),snap={};play(g,choice,null,snap);assert.equal(g.r.flags.ending,choice);assert.equal(g.r.flags.strikes,12);for(const f of ['whisperSolved','suitcaseFound','ticketFound','traceSolved','barrierBroken','voicesWon'])assert(g.r.flags[f],f);assert.equal(g.r.bank.balance,34);assert.equal(snap['stop-now-0']!=null,choice==='stop');assert.equal(snap['enter-end-0']!=null,choice==='enter');assert(!JSON.stringify(Object.values(snap).filter(s=>s.scene)).includes('Личное желание'));assert.equal(g.r.endgame.personal,n);if(n===Number(process.env.ENDGAME_FIXTURE_PLAYERS||3)&&choice==='stop'&&process.env.ENDGAME_FIXTURES)fs.writeFileSync(process.env.ENDGAME_FIXTURES,JSON.stringify(snap));});
test('final vote defaults safely on timeout or tie; answers are private',()=>{const g=game(4);play(g,'stop','decision');g.act('oleg','decision',{choice:'enter'});g.act('sima','decision',{choice:'stop'});assert.equal(g.view('oleg',true).endgame.choices,undefined);g.t=g.r.endgame.deadline;g.tick();assert.equal(g.r.flags.ending,'stop');assert.equal(g.r.flags.finalDecisionByDumbledore,true);});
test('Act II paper rules stay off phones and six full strikes precede Listen and train',()=>{const g=game(3);beginAct2(g.r,g.t);g.r.act2.index=18;assert.equal(act2View(g.r,cast,'oleg',false,g.t).act2.sheets,undefined);assert(act2View(g.r,cast,'oleg',false,g.t).act2.buttons.length);const bell=A2.findIndex(s=>s.id==='flower'),listen=A2.findIndex(s=>s.id==='listen'),train=A2.findIndex(s=>s.id==='train-whistle');assert(bell<listen&&listen<train);assert(A2[bell].duration>=33000);});
test('Worker hands finished Act III into Act IV and persists reload, then resets all',async()=>{const g=game(3);const {STEPS}=await import('./act3.mjs');g.r.phase='act3';delete g.r.endgame;g.r.act3={index:STEPS.length-1,at:g.t,serial:1,inventory:{},used:{},ready:[]};let stored=g.r;const storage={transaction:fn=>fn({get:async()=>stored,put:async(_,r)=>{stored=r;}})};const api=new OpeningRoom({storage});const call=(path,method='GET',body,auth='oleg')=>api.fetch(new Request('https://room.internal/'+path,{method,headers:{Authorization:'Bearer '+auth},...(body?{body:JSON.stringify(body)}:{})}));let v=await(await call('state')).json();assert.equal(v.phase,'act4');assert.equal(v.endgame.id,'door-0');const index=stored.endgame.index;await call('state');assert.equal(stored.endgame.index,index);const res=await call('restart','POST',{});assert.equal(res.status,200);assert.equal(stored.endgame,undefined);assert.equal(stored.bank.balance,30);});

test('cooperative clues, manifests and private wishes never leak to TV or wrong phone',()=>{
 const g=game(6);play(g,'stop','whisper');for(const id of g.ids)g.act(id,'boggart');const b=g.view('oleg').endgame.bog;assert(b.fear);assert(!b.options);assert(!g.view('oleg',true).endgame.bog.fear);assert.throws(()=>g.act('oleg','boggart',{pick:0}));
 play(g,'stop','trace');assert.equal(g.view('oleg').endgame.documents.length,1);assert.equal(g.view('oleg',true).endgame.documents,undefined);
 play(g,'stop','voices');for(const id of g.ids)g.act(id,'coop',{op:'ready',epoch:0});g.t=g.r.endgame.coop.until;g.tick();
 for(const id of g.ids){const v=g.view(id).endgame.coop;assert.notEqual(v.clue.target,id);assert.equal(v.answer,undefined);}assert.equal(g.view('oleg',true).endgame.coop.clue,undefined);assert(!JSON.stringify(g.view('oleg',true)).includes('Личное желание'));
});
test('missed bureau reward sells one usable stamp with a team vote',()=>{
 const g=game(3);play(g,'stop','lockers');
 for(let turn=0;turn<3;turn++)g.act('oleg','tag',{turn,tag:1,clue:0});
 play(g,'stop','trace');g.act('oleg','propose',{target:'archiveStamp'});
 g.act('sima','vote',{voteId:g.r.endgame.vote.id,yes:true});
 assert.equal(g.r.bank.balance,23);assert.equal(g.view().endgame.stamps.left,3);
 g.act('oleg','checkTime',{claim:1});assert.equal(g.view().endgame.stamps.left,2);
 assert.throws(()=>g.act('oleg','checkTime',{claim:1}));assert.throws(()=>g.act('oleg','propose',{target:'archiveStamp'}));
});
test('cooperative retry keeps completed rounds; pause, reload, stale epochs and receipts are safe',()=>{
 const g=game(3);play(g,'stop','barrier');while(g.r.endgame.coop.wave===0)moveCoop(g);const c=g.r.endgame.coop;
 g.t=c.until;g.tick();const before=c.until;g.r.pausedAt=g.t;g.t+=20000;g.tick();assert.equal(c.until,before);assert.throws(()=>g.act('oleg','coop',{op:'control',epoch:c.epoch,value:1}));resumeEndgame(g.r,20000);delete g.r.pausedAt;assert.equal(c.until,before+20000);
 g.t=c.until;g.tick();assert.equal(c.mode,'retry');assert.equal(c.wave,1);const epoch=c.epoch;assert.throws(()=>g.act('oleg','coop',{op:'ready',epoch:epoch-1}));
 const req={key:g.view().endgame.key,nonce:'repeat',op:'ready',epoch};endgameAction(g.r,g.r.players.get('oleg'),'coop',req,g.t);endgameAction(g.r,g.r.players.get('oleg'),'coop',req,g.t);assert.equal(c.ready.length,1);
 assert.deepEqual(endgameView(structuredClone(g.r),cast,'oleg',false,g.t),g.view('oleg'));
 assert.throws(()=>endgameAction(g.r,{id:'outsider'},'coop',req,g.t));assert.throws(()=>g.act('sima','coop',{op:'ready',epoch,key:'old'}));
 g.r.endgame.inventory.coin=true;g.act('oleg','use',{item:'coin'});assert.equal(c.mode,'countdown');assert.equal(c.wave,1);assert(!g.view().endgame.inventory.some(i=>i.id==='coin'));
});

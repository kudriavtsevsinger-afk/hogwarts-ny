import test from 'node:test';import assert from 'node:assert/strict';
import {beginAct3,act3Action,tickAct3,act3View,step,STEPS} from './act3.mjs';
import {ALPHABET,CIPHER,KEY,ANSWER,decode,move,positions,findings,TESTIMONY} from './act3-rules.mjs';
import {createBank} from './economy.mjs';import {OpeningRoom} from './worker.mjs';
const cast={oleg:'Олег',sima:'Сима',masha:'Маша',vanya:'Ваня',liza:'Лиза',amina:'Амина'};
const route=['down','stay','right','right','right','right','down','down'];
function setup(n=3){const ids=Object.keys(cast).slice(0,n),r={run:'test',host:'tv',players:new Map(ids.map(id=>[id,{id,token:id,answers:Array(8).fill(0)}])),lineup:ids,bank:createBank(),act2:{index:26},flags:{cluesFound:['scarf']}};let now=1000;beginAct3(r,now);return{r,ids,get now(){return now;},advance(t){now=t;tickAct3(r,now);},v(id=ids[0],host=false){return act3View(r,cast,id,host,now).act3;},call(id,type,data={}){return act3Action(r,r.players.get(id),type,{key:act3View(r,cast,id,false,now).act3.key,nonce:crypto.randomUUID(),...data},now);},jump(id){while(step(r).id!==id){if(step(r).duration){this.advance(r.act3.deadline);}else if(['ready','shop','page'].includes(step(r).kind)){for(const p of ids)this.call(p,'ready');}else if(step(r).kind==='register')this.call(ids[0],'answer',{answer:ANSWER});else throw Error('Cannot jump past '+step(r).id);}}};}
test('cipher and testimony have correct, independently verified solutions',()=>{
 assert.equal(ALPHABET.length,32);assert.equal(decode(CIPHER,KEY),ANSWER);
 const solutions=[];for(const t of ['23:41','23:44','23:52'])for(const c of ['green','red','none'])for(const p of ['broom','neighbor','fire'])if([[t==='23:52',c==='green',p==='broom'],[t<'23:45',c==='green',p==='neighbor'],[t==='23:41',c==='green',p==='fire']].every(a=>a.filter(Boolean).length===2))solutions.push({time:t,scarf:c,place:p});assert.deepEqual(solutions,[TESTIMONY]);
 let cell='A1';for(let i=0;i<route.length;i++){cell=move(cell,route[i]);assert(!positions(i+1).some(g=>g.cell===cell),'safe step '+(i+1));}assert.equal(cell,'E4');
});
for(let count=3;count<=6;count++)test(`full Act III for ${count} players: automatic scenes, puzzles, +6 coins, final flags`,()=>{
 const g=setup(count),{r,ids}=g,seen=[];let guard=0;
 while(step(r).kind!=='end'&&guard++<180){const s=step(r);seen.push(s.id);
 if(s.duration&&s.kind!=='choice'){g.advance(r.act3.deadline);}
 else if(['ready','shop','page'].includes(s.kind)){for(const id of ids)g.call(id,'ready');}
 else if(s.kind==='register'){assert(!JSON.stringify(g.v()).includes(ANSWER));g.call(ids[0],'answer',{answer:'взято-в 23:41 подпись э.г.'});}
 else if(s.kind==='patrol'){const h=r.act3.patrol;if(h.mode==='vote'){for(const id of ids)g.call(id,'move',{direction:route[h.round]});}else g.advance(h.until);}
 else if(s.kind==='testimony'){g.call(ids[0],'testimony',TESTIMONY);assert.equal(step(r).kind,'testimony');assert(g.v().checking);g.advance(r.act3.testLock);}
 else if(s.kind==='choice'){for(const id of ids)g.call(id,'choice',{choice:'show'});}
 else throw Error(s.id);
 }
 assert(guard<180);assert.equal(r.bank.balance,36);assert.equal(r.flags.strikes,9);assert.equal(r.flags.told_mcgonagall,true);assert.equal(r.flags.registerSolved,true);assert.equal(r.flags.pageFound,true);assert.equal(r.flags.stationScent,true);assert(ids.every(id=>r.players.get(id).ability.spent));assert(seen.includes('retrieve'));assert(seen.includes('page'));assert(findings(r).some(n=>n.text.includes('715294')));assert(findings(r).some(n=>n.text.includes('Э. Г.')));
});
test('patrol sends only assigned current/next guard, TV loses all guards after flash',()=>{
 for(let n=3;n<=6;n++){const g=setup(n);g.jump('patrol');const seen=[];for(const id of g.ids){const v=g.v(id);assert.equal(v.patrol.assigned.length,1);seen.push(v.patrol.assigned[0].id);assert.equal(v.patrol.guards,undefined);assert(!JSON.stringify(v).includes('cycle'));assert(!JSON.stringify(v).includes('history'));}assert.equal(new Set(seen).size,3);assert.equal(g.v(undefined,true).patrol.guards.length,3);g.advance(g.r.act3.patrol.until);assert.equal(g.v(undefined,true).patrol.guards,undefined);assert.equal(g.v(undefined,true).patrol.assigned,undefined);assert.equal(g.v(undefined,true).patrol.forecast,undefined);}
});
test('capture resets attempt noise, retains penalty; standing eight times never wins',()=>{
 const g=setup();g.jump('patrol');const h=g.r.act3.patrol;g.advance(h.until);h.noise=2;h.penalty=2;
 for(const id of g.ids)g.call(id,'move',{direction:'right'});assert.equal(h.mode,'caught');assert.equal(h.penalty,3);g.advance(h.until);assert.equal(h.noise,0);assert.equal(h.penalty,3);assert.equal(h.cell,'A1');assert.equal(h.round,0);
 for(let i=0;i<8;i++){g.advance(h.until);for(const id of g.ids)g.call(id,'move',{direction:'stay'});if(i<7)g.advance(h.until);}
 assert.equal(h.mode,'resolve');assert.equal(g.r.flags.patrolDone,undefined);assert.equal(g.r.bank.balance,31);
});
test('purchase threshold, invisible cart protection, single use and server validation',()=>{
 const g=setup(4);g.jump('shop');g.call('oleg','propose',{target:'invisible'});const vote=g.v().vote.id;g.call('sima','vote',{voteId:vote,yes:true});assert.equal(g.r.bank.balance,30);g.call('masha','vote',{voteId:vote,yes:true});assert.equal(g.r.bank.balance,28);assert.equal(g.r.act3.inventory.invisible,true);g.jump('patrol');const h=g.r.act3.patrol;g.advance(h.until);
 assert.throws(()=>g.call('oleg','use',{item:'invisible',player:'missing'}));g.call('oleg','use',{item:'invisible',player:'sima'});for(const id of g.ids)g.call(id,'move',{direction:'right'});assert.equal(h.noise,0);assert.equal(h.cell,'B1');assert.equal(g.v().inventory.length,0);g.advance(h.until);g.advance(h.until);assert.throws(()=>g.call('oleg','use',{item:'invisible',player:'sima'}));
});
test('ties stop cart or allow only eligible leader to choose a tied direction',()=>{
 const g=setup(4);g.jump('patrol');const h=g.r.act3.patrol;g.r.players.get('oleg').ability={id:'leader_word',act:'act3',spent:false};g.advance(h.until);for(const [i,id] of g.ids.entries())g.call(id,'move',{direction:i<2?'down':'stay'});assert.equal(h.mode,'tie');assert.throws(()=>g.call('sima','ability',{direction:'down'}));assert.throws(()=>g.call('oleg','ability',{direction:'right'}));g.call('oleg','ability',{direction:'down'});assert.equal(h.cell,'A2');assert(g.r.players.get('oleg').ability.spent);
 const g2=setup(4);g2.jump('patrol');g2.advance(g2.r.act3.patrol.until);for(const [i,id] of g2.ids.entries())g2.call(id,'move',{direction:i<2?'down':'stay'});assert.equal(g2.r.act3.patrol.cell,'A1');
});
test('abilities are per-player, phase-bound and consumed once',()=>{
 const g=setup();g.jump('register');const p=g.r.players.get('oleg');p.ability={id:'maker_touch',act:'act3',spent:false};g.call('oleg','ability');assert.equal(g.v().letters,'ВЗЯ');assert.throws(()=>g.call('oleg','ability'));g.call('oleg','answer',{answer:ANSWER});assert.equal(g.r.bank.balance,30);g.jump('patrol');p.ability={id:'spy_routes',act:'act3',spent:false};g.call('oleg','ability');assert.equal(g.v('oleg').patrol.forecast.length,2);assert.equal(g.v('sima').patrol.forecast,undefined);assert.equal(g.v(undefined,true).patrol.forecast,undefined);assert.throws(()=>g.call('oleg','ability'));const h=g.r.act3.patrol;g.advance(h.until);for(const id of g.ids)g.call(id,'move',{direction:'down'});assert.equal(g.v('oleg').patrol.forecast,undefined);
});
test('server enforces testimony cooldown, validates all fields, and rewards only once',()=>{
 const g=setup();g.r.act3.index=STEPS.findIndex(s=>s.id==='testimony');g.r.act3.serial++;assert.throws(()=>g.call('oleg','testimony',{time:'23:41'}));g.call('oleg','testimony',{time:'23:52',scarf:'red',place:'fire'});assert.throws(()=>g.call('sima','testimony',TESTIMONY));g.advance(g.r.act3.testLock-1);assert(g.v().checking);g.advance(g.r.act3.testLock);assert.equal(g.r.act3.testErrors,1);g.call('oleg','testimony',TESTIMONY);g.advance(g.r.act3.testLock);assert.equal(g.r.bank.balance,31);assert.equal(step(g.r).id,'retrieve');assert.throws(()=>g.call('oleg','testimony',TESTIMONY));
});
test('free rescue blocks new rewards and key is absent unless acquired',()=>{
 const g=setup();g.r.flags.herbSolved=false;g.r.act2.index=15;g.jump('register');assert(!g.v().keyAvailable);assert(!findings(g.r).some(x=>x.text.includes(KEY)));g.call('oleg','propose',{target:'key'});const id=g.v().vote.id;g.call('sima','vote',{voteId:id,yes:true});assert(g.v().keyAvailable);assert.equal(g.r.bank.balance,29);g.advance(g.r.act3.at+600001);assert(g.v().freeHelp);g.call('oleg','answer',{answer:ANSWER});assert.equal(g.r.bank.balance,29);
});
test('unknown participant, invalid direction, paused and stale actions cannot mutate',()=>{
 const g=setup();g.jump('patrol');const h=g.r.act3.patrol;g.advance(h.until);assert.throws(()=>act3Action(g.r,null,'move',{key:g.v().key,direction:'down'},g.now));assert.throws(()=>g.call('oleg','move',{direction:'left'}));assert.throws(()=>g.call('oleg','move',{direction:'teleport'}));assert.throws(()=>g.call('oleg','move',{direction:'down',key:'stale'}));g.r.pausedAt=g.now;assert.throws(()=>g.call('oleg','move',{direction:'down'}));assert.equal(tickAct3(g.r,g.now+60000),false);assert.equal(h.cell,'A1');
});
test('room handoff, reload, paused clocks and restart include Act III',async()=>{
 const g=setup(),real=Date.now;let now=g.now;Date.now=()=>now;let room=g.r;
 const storage={get:async()=>structuredClone(room),put:async(_,v)=>room=structuredClone(v),transaction:async fn=>fn(storage)},server=new OpeningRoom({storage});
 const call=async(action,auth='oleg',body)=>{const response=await server.fetch(new Request('https://room/'+action,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+auth},...(body?{body:JSON.stringify(body)}:{})}));return{status:response.status,data:await response.json()};};
 try{
  room.phase='act2';room.act2={index:26,at:now-6000,ready:[],inventory:{},used:{}};const state=(await call('state','tv')).data;assert.equal(state.phase,'act3');assert.equal(state.act3.kind,'title');
  room.act3.index=STEPS.findIndex(s=>s.id==='testimony');room.act3.testPending={correct:false};room.act3.testLock=now+5000;
  await call('pause','oleg',{});now+=60000;assert.equal((await call('state')).data.act3.locked,5000);await call('resume','oleg',{});assert.equal(room.act3.testLock,now+5000);now+=5000;assert.equal((await call('state')).data.act3.checking,false);
  assert.equal((await call('act','tv',{type:'testimony',key:'bad'})).status,409);await call('restart','oleg',{});assert.equal(room.act3,undefined);assert.equal(room.flags,undefined);assert.equal(room.bank.balance,30);
 }finally{Date.now=real;}
});

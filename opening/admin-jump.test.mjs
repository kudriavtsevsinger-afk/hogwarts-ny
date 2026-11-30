import test from 'node:test';
import assert from 'node:assert/strict';
import {OpeningRoom,opening,OPENING_PATH} from './worker.mjs';
import {createBank} from './economy.mjs';
import {sceneSequence} from './scene01.mjs';
const cast={oleg:'Олег',sima:'Сима',masha:'Маша',vanya:'Ваня',liza:'Лиза',amina:'Амина'};
function setup(n=3){let room={host:'tv',phase:'lobby',run:'old',players:new Map(Object.keys(cast).slice(0,n).map(id=>[id,{id,token:id,answers:Array(8).fill(0)}])),bank:createBank(),flags:{cluesFound:['scarf']}};room.bank.balance=27;
 const storage={get:async()=>structuredClone(room),put:async(_,r)=>{room=structuredClone(r)},transaction:async fn=>fn(storage)};
 const env={OPENING_ROOM:{idFromName:code=>{assert.equal(code,'123456');return code;},get:()=>({fetch:request=>new OpeningRoom({storage}).fetch(request)})}};
 // Exercise the public route too: a working room handler alone cannot prove the phone URL works.
 const call=async(path,auth='oleg',data)=>{const url='https://game'+OPENING_PATH+'/123456'+(path==='state'?'':'/'+path);const res=await opening(new Request(url,{method:data?'POST':'GET',headers:{Authorization:'Bearer '+auth},...(data?{body:JSON.stringify(data)}:{})}),env);return{status:res.status,data:await res.json()};};
 return{call,get room(){return room;},set room(r){room=r;}};
}
for(const n of [1,3,6])test(`Oleg can jump forward and backward through all parts with ${n} players`,async()=>{
 const g=setup(n),tokens=[...g.room.players.values()].map(p=>p.token);
 for(const target of ['story','act3','act2','act4','finale','act1','story','act1','act2']){
  const oldRun=g.room.run;g.room.pausedAt=Date.now();
  const v=await g.call('jump','oleg',{target,run:oldRun});assert.equal(v.status,200,JSON.stringify(v.data));assert.equal(v.data.phase,target);assert(v.data.canJump);assert.equal(v.data.paused,false);assert.notEqual(g.room.run,oldRun);assert.equal(v.data.bank.balance,27);assert.deepEqual([...g.room.players.values()].map(p=>p.token),tokens);assert.deepEqual(g.room.flags.cluesFound,['scarf']);
  for(const id of ['tv',...tokens]){const v=await g.call('state',id);assert.equal(v.status,200);assert.equal(v.data.phase,target);assert.equal(v.data.canJump,id==='oleg'?true:undefined);}
  const again=await g.call('jump','oleg',{target,run:oldRun});assert.equal(again.status,409,'delayed duplicate must not restart the chosen act');
 }
});
test('jump permissions, validation and completed questionnaire enforced on server',async()=>{
 const g=setup();for(const auth of ['tv','sima','masha','unknown']){const before=structuredClone(g.room);assert.equal((await g.call('jump',auth,{target:'act2',run:g.room.run})).status,403);assert.deepEqual(g.room,before);}
 for(const target of ['bad',null,{},'__proto__'])assert.equal((await g.call('jump','oleg',{target,run:g.room.run})).status,400);
 g.room.players.get('sima').answers=[];assert.equal((await g.call('state')).data.canJump,false);assert.equal((await g.call('jump','oleg',{target:'act3',run:g.room.run})).status,409);
});
test('rewinding prologue clears old act engines so natural handoff starts Act I again',async()=>{
 const g=setup();await g.call('jump','oleg',{target:'act1',run:g.room.run});assert(g.room.act1);
 await g.call('jump','oleg',{target:'story',run:g.room.run});assert.equal(g.room.act1,undefined);assert.equal(g.room.storyIndex,0);
 g.room.storyIndex=sceneSequence(g.room.lineup,cast).length-1;g.room.storyStartedAt=Date.now()-6000;
 const v=await g.call('state','tv');assert.equal(v.data.phase,'act1');assert.equal(v.data.act.id,'act-title');
});
test('jumping back into Act II retains the short saved wish and resets its consent',async()=>{
 const g=setup();g.room.players.get('oleg').flags={wish_text:'Увидеть море',wish_shown:true};
 await g.call('jump','oleg',{target:'act2',run:g.room.run});assert.equal(g.room.wishes.oleg,'Увидеть море');assert.deepEqual(g.room.act2.consent,{});
});

test('unknown public actions still return 404',async()=>{
 const g=setup();const before=structuredClone(g.room);assert.equal((await g.call('not-a-route','oleg',{run:g.room.run})).status,404);assert.deepEqual(g.room,before);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {archive,archiveView,archiveAction} from './platform-evidence.mjs';
import {briefings} from './briefings.mjs';
import {OpeningRoom} from './worker.mjs';
import {beginAct2,STEPS} from './act2.mjs';
import {createBank} from './economy.mjs';
import fs from 'node:fs';
test('All rules have a distinct recording number and an identical recording script',()=>{
 const rows=JSON.parse(fs.readFileSync(new URL('../docs/production/voice-lines.json',import.meta.url)));
 for(const [number,,text] of Object.values(briefings)){assert.equal(rows.find(r=>r.number===number)?.text,text);}
});
test('Any holder can claim several seals, another phone cannot take them, and all six testimonies survive',()=>{
 const ids=['amina','liza','vanya'],a=archive();
 const numbers=a.seals.map(s=>s.number);
 for(const [i,n] of numbers.entries()){
  archiveAction(a,ids[i<4?0:i-3],ids,{op:'open',number:n});
  if(i===0)assert.throws(()=>archiveAction(a,ids[1],ids,{op:'open',number:n}));
 }
 assert.equal(a.phase,'discuss');assert.equal(archiveView(a,'amina',false).piece.length,4);
 assert.equal(archiveView(a,'liza',true).seals.some(s=>'piece' in s||'owner' in s),false);
 assert.equal(new Set(ids.flatMap(id=>archiveView(a,id,false).piece)).size,6);
});
test('The Mirror clock waits for the TV to finish the briefing and survives a reload',async()=>{
 const real=Date.now;let time=20000;Date.now=()=>time;
 try{
  let room={host:'tv',run:'r',useBriefs:true,players:new Map([['oleg',{id:'oleg',token:'p',answers:Array(8).fill(0)}]]),lineup:['oleg'],bank:createBank()};beginAct2(room,time);room.act2.index=STEPS.findIndex(s=>s.id==='consent');room.act2.deadline=time+15000;
  const storage={transaction:fn=>fn({get:async()=>structuredClone(room),put:async(k,v)=>room=structuredClone(v)})};
  const req=(op='state',auth='tv',body)=>new OpeningRoom({storage}).fetch(new Request('https://game/'+op,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+auth},body:body&&JSON.stringify(body)}));
  const b=(await(await req()).json()).brief;assert.equal(b.number,330);time+=60000;
  assert.equal((await(await req()).json()).brief.key,b.key);assert.equal((await req('complete','p',{key:b.key})).status,403);
  const started=await(await req('complete','tv',{key:b.key})).json();assert.equal(started.act2.id,'consent');assert.equal(started.act2.remaining,15000);
 }finally{Date.now=real;}
});

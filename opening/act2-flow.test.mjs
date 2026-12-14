import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {OpeningRoom} from './worker.mjs';
import {beginAct2,step} from './act2.mjs';
import {recipe,buttonsFor} from './act2-rules.mjs';
import {createBank} from './economy.mjs';
const cast=['oleg','sima','masha','vanya','liza','amina'];
for(const count of [1,3,4,5,6])test(`Worker API: Sprout through Act III with ${count} phones, durable reloads and host views`,async()=>{
 const ids=cast.slice(0,count);let time=100000,stored={host:'tv',run:'flow',lineup:ids,players:new Map(ids.map(id=>[id,{id,token:id,answers:Array(8).fill(0)}])),bank:createBank(),wishes:Object.fromEntries(ids.map(id=>[id,'Моё желание']))};beginAct2(stored,time);
 const real=Date.now;Date.now=()=>time;const frames=[];
 try{
 const storage={transaction:async fn=>{let value=structuredClone(stored);const result=await fn({get:async()=>value,put:async(_,r)=>{value=r;}});stored=structuredClone(value);return result;}};
 const request=async(auth,type,data)=>{const api=new OpeningRoom({storage});const response=await api.fetch(new Request('https://local/'+(type?'act':'state'),{method:type?'POST':'GET',headers:{Authorization:'Bearer '+auth},...(type?{body:JSON.stringify({type,...data})}:{})}));const v=await response.json();assert.equal(response.status,200,JSON.stringify(v));return v;};
 for(let guard=0;guard<400&&stored.phase==='act2';guard++){
  for(const id of ['tv',...ids]){const v=await request(id);frames.push({host:id==='tv',state:v});}
  if(stored.phase!=='act2')break;const s=step(stored),a=stored.act2;
  if(s.id==='title')assert.equal((await request('tv')).scene.cue,'act-theme');
  if(s.kind==='pot'&&a.mode==='input')assert.equal(a.pot.remaining,30);
  if(s.kind==='pot'&&a.mode==='success')assert.equal((await request('tv')).soundEvent.cue,'magic');
  const action=async(id,type,data={})=>{const v=await request(id);return request(id,type,{key:v.act2.key,nonce:crypto.randomUUID(),...data});};
  if(['line','vision','flower'].includes(s.kind))time=a.at+s.duration;
  else if(['ready','shop'].includes(s.kind))for(const id of ids)await action(id,'ready');
  else if(s.kind==='consent')for(const id of ids)await action(id,'consent',{yes:true});
  else if(s.kind==='mirror'){if(a.mode==='guess'){const author=a.cards[a.card].author;for(const id of ids.filter(x=>x!==author))await action(id,'guess',{answer:author});}else time=a.deadline;}
  else if(s.kind==='choice')for(const id of ids)await action(id,'choice',{choice:'release'});
  else if(s.kind==='herb')await action(ids[0],'code',{code:'715294'});
  else if(s.kind==='pot'){if(a.mode==='input'){const ingredient=recipe(a.pot)[a.pot.added.length],id=ids.find((_,i)=>buttonsFor(i,count).some(b=>b.id===ingredient));await action(id,'ingredient',{ingredient,version:a.roundVersion});}else time=a.deadline;}
  else assert.fail(s.kind);
 }
 assert.equal(stored.phase,'act3');assert.equal(stored.flags.strikes,6);
 if(count===3&&process.env.ACT2_FRAMES)fs.writeFileSync(process.env.ACT2_FRAMES,JSON.stringify(frames));
 }finally{Date.now=real;}
});

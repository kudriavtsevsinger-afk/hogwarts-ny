import test from 'node:test';
import assert from 'node:assert/strict';
import {newCoop,actCoop,tickCoop,coopView,coopItem,resumeCoop} from './cooperative.mjs';
const ids=['oleg','sima','masha','vanya','liza','amina'];
function start(kind,n=6){const list=ids.slice(0,n),c=newCoop(kind);let now=10000;for(const id of list)actCoop(c,list,id,{op:'ready',epoch:c.epoch},now);now=c.until;tickCoop(c,list,now);return{c,list,now};}
test('all 3–6 players get a different recipient and one instruction; TV sees no solutions',()=>{
 for(let n=3;n<=6;n++)for(const kind of ['relay','luggage','patronus'])for(let run=0;run<30;run++){
  const {c,list,now}=start(kind,n);const v=coopView(c,list,list[0],true,now);assert.equal(v.order,undefined);assert.equal(v.clue,undefined);assert.equal(v.parcels,undefined);
  assert.equal(new Set(Object.values(c.orders).map(x=>x.target)).size,n);assert.equal(new Set(Object.values(c.assignments).map(x=>x.target)).size,n);
  for(const id of list){assert.notEqual(c.orders[id].target,id);assert.notEqual(c.assignments[id].target,id);assert.equal(c.parcels.filter(x=>x.owner===id).length,1);assert.notEqual(c.parcels.find(x=>x.holder===id).owner,id);}
 }
});
test('patronus needs light, correct private rune and another player’s shield; no self carry',()=>{
 const {c,list,now}=start('patronus');const id=list[0],rune=Object.values(c.assignments).find(x=>x.target===id).rune,go=(who,op,data={},t=now)=>actCoop(c,list,who,{op,epoch:c.epoch,...data},t);
 assert.throws(()=>go(id,'shield',{target:id}));assert.throws(()=>go(id,'cast',{rune}));go(list[1],'shield',{target:id});assert.throws(()=>go(id,'cast',{rune}));go(id,'charge');assert.throws(()=>go(id,'charge'));
 go(id,'cast',{rune:(rune+1)%3},now+1600);assert.equal(c.energy[id],2);assert.equal(c.done.length,0);assert.equal(c.mistakes,1);
 go(id,'charge',{},now+3100);go(id,'cast',{rune},now+4700);assert.deepEqual(c.done,[id]);assert.equal(c.shields[id],false);assert.throws(()=>go(id,'cast',{rune},now+6000));assert.equal(c.mode,'active');
});
test('parcel ownership and stale handoffs reject races without losing a parcel',()=>{
 const {c,list,now}=start('luggage');const p=c.parcels[0],initial=p.holder;
 assert.throws(()=>actCoop(c,list,p.owner,{op:'pass',epoch:c.epoch,parcel:p.id,target:initial},now));
 actCoop(c,list,initial,{op:'load',epoch:c.epoch,parcel:p.id},now);assert(!p.loaded);assert.equal(p.holder,initial);
 actCoop(c,list,initial,{op:'pass',epoch:c.epoch,parcel:p.id,target:p.owner},now+1500);
 assert.throws(()=>actCoop(c,list,initial,{op:'pass',epoch:c.epoch,parcel:p.id,target:p.owner},now+3000));
 actCoop(c,list,p.owner,{op:'load',epoch:c.epoch,parcel:p.id},now+1500);assert(p.loaded);assert.equal(c.done.length,1);
});
test('deadline cannot silently win; retry never drops the completed wave',()=>{
 const {c,list,now}=start('relay');c.wave=1;tickCoop(c,list,c.until);assert.equal(c.mode,'retry');assert.equal(c.wave,1);assert.equal(c.failures,1);const epoch=c.epoch;
 assert.throws(()=>actCoop(c,list,list[0],{op:'control',epoch,value:1},now));
 for(const id of list)actCoop(c,list,id,{op:'ready',epoch},now+50000);
 assert.equal(c.wave,1);assert.equal(c.mode,'countdown');assert(c.limit>24000);assert.throws(()=>actCoop(c,list,list[0],{op:'control',epoch,value:1},now+50000));
});
test('six-second final chord requires everybody and never a single tap',()=>{
 const {c,list,now}=start('unison');const go=(id,t)=>actCoop(c,list,id,{op:'unite',epoch:c.epoch},t);
 go(list[0],now);assert.equal(c.until,now+6000);assert.equal(c.mode,'active');assert.throws(()=>go(list[0],now));
 for(let i=1;i<list.length;i++)go(list[i],now+i*900);
 assert.equal(c.mode,'cleared');tickCoop(c,list,c.until);assert.equal(c.mode,'won');
});
test('light artifacts and pause preserve bounded resources and deadlines',()=>{
 const {c,list,now}=start('patronus');const before=c.until;coopItem(c,'lantern',list,now);assert.equal(c.until,before+10000);assert(list.every(x=>c.shields[x]));coopItem(c,'coin',list,now);assert.equal(c.until,before+25000);coopItem(c,'shard',list,now);assert.notEqual(coopView(c,list,list[0],false,now).answer,undefined);assert.equal(coopView(c,list,list[0],true,now).answer,undefined);
 actCoop(c,list,list[0],{op:'charge',epoch:c.epoch},now);resumeCoop(c,30000);assert.equal(c.cooldowns[list[0]],now+31600);assert.equal(c.until,before+55000);
});

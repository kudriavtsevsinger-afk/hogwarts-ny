import {test} from 'node:test';
import assert from 'node:assert/strict';
import {startStation,tickStation,stationAction,stationView,shiftStation} from './station.mjs';
import {createBank} from './economy.mjs';
import {OpeningRoom} from './worker.mjs';
const names=['oleg','sima','masha','vanya','liza','amina'];
for(let count=1;count<=6;count++)for(const professor of [true,false]){
 test('station story, '+count+' players, protocol to '+(professor?'professor':'Grey'),()=>{
  const ids=names.slice(0,count),r={run:'new',flags:{},act3:{inventory:{},used:{}},bank:createBank(),lineup:ids,players:new Map(ids.map(id=>[id,{id,flags:{wish_text:'Private '+id}}]))};
  let t=1000;startStation(r,'act3',t);
  const view=(id=ids[0],host=false)=>stationView(r,id,host,{},t);
  const act=(type,props={},id=ids[0])=>stationAction(r,r.players.get(id),type,{nonce:crypto.randomUUID(),key:view().key,...props},t);
  let sawPromise=false;
  for(let guard=0;guard<200;guard++){
   const v=view(),a=r.station;
   if(v.id==='end')break;
   if(v.id==='hunt')assert(!('spots' in v));
   if(v.reply){t=a.reply.until;tickStation(r,t);continue;}
   if(!v.rules){t+=23000;tickStation(r,t);continue;}
   if(!v.open){act('begin');continue;}
   switch(v.id){
    case 'interview':{const w=a.witness.findIndex(v=>!v.done),q=a.witness[w];
     const ask=ids[w%count],check=ids[(w+(count>3?3:1))%count];
     if(!q.asked.length)act('witness',{w,q:0,op:'ask'},ask);
     else if(w===0&&q.asked.length===1){act('witness',{w,q:1,op:'ask',pay:'coin'},ask);assert.equal(r.bank.balance,29);}
     else if(!q.shown)act('witness',{w,op:'show'},check);else act('witness',{w,op:'press'},ask);break;}
    case 'spirits':{
     assert.equal(view(null,true).sent.length,0);
     assert.equal(new Set(ids.map(id=>view(id).mine)).size,count);
     for(const id of ids){act('sendSpirit',{},id);act('sendSpirit',{},id);assert(view(id).dispatched);}
     assert.equal(view(null,true).sent.length,1);t+=3600*(count-1);
     assert.equal(view(null,true).sent.length,count);assert(!tickStation(r,t));t+=5600;tickStation(r,t);break;}
    case 'promise':sawPromise=true;
    case 'envelope':case 'spell':act('confirm');break;
    case 'custody':for(const id of ids)act('vote',{value:professor?'professor':'grey'},id);break;
    case 'hunt':assert.throws(()=>act('identify',{name:'Нет'}));act('identify',{name:'Тобиас Марш'});assert(view().reply);break;
    case 'reconstruction':assert.throws(()=>act('evidence',{item:9,slot:v.events}));act('evidence',{item:v.events,slot:v.events},ids[0]);break;
    case 'engine':{const stage=v.engine.stage,drive=(instrument,move,extra={})=>act('drive',{stage,instrument,move,...extra},ids[instrument%count]);
     if(!stage){assert.throws(()=>drive(1,'quarter',{quarter:0}));drive(0,'hold');drive(1,'quarter',{quarter:0});
      if(count>1){drive(0,'release');assert.throws(()=>drive(1,'quarter',{quarter:1}));assert.equal(view().engine.turn,1);drive(0,'hold');}
      for(let q=1;q<4;q++)drive(1,'quarter',{quarter:q});
     }else {if(stage===3){assert.throws(()=>drive(4,'finish'));drive(3,'idle');t+=950;}drive(stage+1,'finish',{count:v.engine.whistles});}break;}
    case 'boy':act('askBoy',{q:a.asked.length},ids[a.asked.length]);break;
    case 'proposal':for(const id of ids)act('offerTerms',{proof:professor?'pencil':'letter'},id);break;
    case 'wishes':assert.equal(view(null,true).wish,undefined);for(const id of ids){assert.equal(view(id).wish,'Private '+id);act('return',{},id);}break;
    case 'rift':{const f=v.rift;
      if(!f.ready){
       const turn=f.done.length,reader=view(ids[(turn+1)%count]).rift;
       assert(!view(null,true).rift.route);
       const trace=value=>act('rift',{op:'trace',step:f.path.length,value},ids[turn]);
       assert.throws(()=>trace(9));trace(reader.labels.indexOf(reader.route[f.path.length]));
       break;
      }
      const light=(id,attempt)=>act('rift',{op:'close',node:f.node,attempt},id);
      if(count>1){
       light(ids[0],0);light(ids[0],0);assert.equal(view().rift.lights.length,1);
       shiftStation(r,2000);t+=12000;assert(!tickStation(r,t));t+=2000;assert(tickStation(r,t));
       assert.throws(()=>light(ids[0],0));assert(view().rift.ready);
      }
      for(const id of ids)light(id,count>1?1:0);break;}
    default:assert.fail(v.id);
   }
  }
  assert.equal(view().id,'end');assert.equal(r.flags.strikes,12);assert.equal(sawPromise,professor);
 });
}
test('real room jumps into station edition and can return from it',async()=>{
 let saved={phase:'lobby',run:'j',players:new Map([['oleg',{id:'oleg',token:'p',answers:Array(8).fill(0)}]]),host:'tv',bank:createBank()};
 const storage={get:async()=>structuredClone(saved),put:async(_,x)=>saved=structuredClone(x),transaction:fn=>fn(storage)};
 const api=new OpeningRoom({storage}),call=async(path,auth,data)=>{const res=await api.fetch(new Request('https://room/'+path,{method:data?'POST':'GET',headers:{Authorization:'Bearer '+auth},...(data?{body:JSON.stringify(data)}:{})}));assert.equal(res.status,200);return res.json();};
 await call('jump','p',{target:'act4',run:'j'});assert.equal((await call('state','tv')).station.id,'title-iv');assert.equal((await call('state','tv')).scene.cue,'act-theme');
 await call('jump','p',{target:'finale',run:saved.run});assert.equal((await call('state','p')).station.id,'offer');
 await call('jump','p',{target:'act3',run:saved.run});assert(!saved.station);assert.equal((await call('state','tv')).act3.id,'title');assert.equal((await call('state','tv')).scene.cue,'act-theme');
});
test('station edition midnight allows the twelfth bell to finish before thaw',async()=>{
 const {chapters}=await import('./station-story.mjs');
 const room={stationEdition:true,host:'tv',run:'c',players:new Map([['oleg',{id:'oleg',answers:Array(8).fill(0)}]]),lineup:['oleg'],bank:createBank(),flags:{}};
 startStation(room,'finale');
 const steps=chapters.finale;
 room.station.index=steps.findIndex(s=>s.id==='midnight');
 const storage={get:async()=>structuredClone(room),put:async()=>{},transaction:fn=>fn(storage)};
 const response=await new OpeningRoom({storage}).fetch(new Request('https://room/state',{headers:{Authorization:'Bearer tv'}}));
 const {scene}=await response.json();
 assert.equal(scene.cue,'bell-sequence');assert.equal(scene.bellCount,12);
 const ms=steps[room.station.index].ms;
 assert(ms>=11000*scene.bellInterval+7100);
 tickStation(room,room.station.at+ms);assert.equal(steps[room.station.index].id,'melt');
});

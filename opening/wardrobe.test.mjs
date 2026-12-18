import test from 'node:test';
import assert from 'node:assert/strict';
import worker, { OpeningRoom } from '../avatar-worker.mjs';

function lobby() {
  let data;
  const storage = {
    transaction: fn => fn(storage),
    get: async () => structuredClone(data),
    put: async (_,v) => { data = structuredClone(v); }
  };
  const room = new OpeningRoom({storage});
  const env = {OPENING_ROOM:{
    idFromName: code => code,
    get: () => ({fetch:(req,opts) => room.fetch(new Request(req,opts))})
  }};
  return async (token, action='', body, status=200) => {
    const path = '/api/opening/rooms' + (action === 'create' ? '' : '/123456' + (action ? '/'+action : ''));
    const req = new Request('https://game.test'+path,{
      headers: token ? {Authorization:'Bearer '+token} : {},
      ...(body ? {method:'POST', body:JSON.stringify(body)} : {})
    });
    const res = await worker.fetch(req,env,{});
    const result = await res.json();
    assert.equal(res.status,status,JSON.stringify(result));
    return result;
  };
}

test('outfits belong to the authenticated guest, survive reload and leave the quiz unchanged',async()=>{
  const call = lobby();
  const {token:tv} = await call(null,'create',{});
  const {token:oleg} = await call(null,'join',{id:'oleg'});
  const {token:sima} = await call(null,'join',{id:'sima'});
  const before = await call(oleg);
  assert.equal(before.player.outfit,'classic');
  for (const token of [null,'bad',tv]) await call(token,'outfit',{outfit:'ruby'},403);
  for (const outfit of [null,{},'green','__proto__']) await call(oleg,'outfit',{outfit},400);
  for (const outfit of ['emerald','sapphire','ruby','classic']) {
    await call(oleg,'outfit',{outfit,id:'sima'});
    const next = await call(oleg);
    assert.deepEqual(next,{...before,player:{...before.player,outfit}});
    const screen = await call(tv);
    assert.equal(screen.names.find(p=>p.id==='oleg').outfit,outfit);
    assert.equal(screen.names.find(p=>p.id==='sima').outfit,'classic');
    assert.equal((await call(sima)).player.outfit,'classic');
  }
});

for (const dress of [false,true]) test('unchanged start conditions '+(dress?'with outfits':'without outfits'),async()=>{
  const call = lobby();
  const {token:tv} = await call(null,'create',{});
  const {token:oleg} = await call(null,'join',{id:'oleg'});
  const {token:sima} = await call(null,'join',{id:'sima'});
  for (const token of [oleg,sima]) {
    assert.equal((await call(oleg)).canStart,false);
    for(let index=0; index<8; index++) await call(token,'answer',{index,choice:0});
  }
  if (dress) await call(sima,'outfit',{outfit:'ruby'});
  assert.equal((await call(oleg)).canStart,true);
  await call(oleg,'start',{});
  await call(sima,'outfit',{outfit:'sapphire'},409);
  const screen = await call(tv);
  assert.equal(screen.phase,'journey');
  assert.equal(screen.names.find(p=>p.id==='sima').outfit,dress?'ruby':'classic');
});

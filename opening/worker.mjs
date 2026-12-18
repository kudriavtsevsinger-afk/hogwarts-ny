import {startStation,tickStation,stationAction,stationView,shiftStation} from './station.mjs';
import {briefings} from './briefings.mjs';
import {beginEndgame,tickEndgame,endgameAction,endgameView,resumeEndgame,step as endStep} from './endgame.mjs';
import {beginAct3,tickAct3,act3Action,act3View,step as act3Step} from './act3.mjs';
import {findings} from './act3-rules.mjs';
import {beginAct2,tickAct2,act2Action,act2View,step as act2Step} from './act2.mjs';
import { questions, score } from './quiz.mjs';
import { introductions, storyPosition } from './scene01.mjs';
import { sweets } from './scene02.mjs';
import { createBank, bankView } from './economy.mjs';
import { beginAct1, tickAct1, act1Action, act1View, stepOf as act1Step } from './act1.mjs';

const cast = { oleg: 'Олег', sima: 'Сима', masha: 'Маша', vanya: 'Ваня', liza: 'Лиза', amina: 'Амина' };
const outfits = new Set(['classic', 'emerald', 'sapphire', 'ruby']);
const CARD_MS = 2600;
const LINEUP_MS = 3600;
const token = () => Array.from(crypto.getRandomValues(new Uint8Array(24)), value => value.toString(16).padStart(2, '0')).join('');
function fail(message, status = 409) { throw Object.assign(new Error(message), { status }); }
const headers = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' };
function json(data, status = 200) { return Response.json(data, { status, headers }); }
async function readBody(request, limit) {
  const reader = request.body?.getReader();
  if (!reader) return {};
  let length = 0;
  let raw = '';
  const decoder = new TextDecoder();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    length += value.byteLength;
    if (length > limit) {
      await reader.cancel();
      fail('Слишком большой запрос.', 413);
    }
    raw += decoder.decode(value, { stream: true });
  }
  try { return JSON.parse(raw + decoder.decode()) ?? {}; }
  catch { fail('Некорректный запрос.', 400); }
}
function creditsAt(room) { return room.revealAt + (room.journey ? 30000 : 0); }
function lineupAt(room) { return creditsAt(room) + room.lineup.length * CARD_MS; }
function titleAt(room) { return lineupAt(room) + LINEUP_MS; }
function phase(room, now = Date.now()) {
  now = room.pausedAt ?? now;
  if (['act4','finale'].includes(room.phase)) return room.phase;
  if (room.phase === 'act3') return 'act3';
  if (room.phase === 'act2') return 'act2';
  if (room.phase === 'act1') return 'act1';
  if (room.phase === 'story') return 'story';
  if (!room.revealAt) return room.phase;
  
  if(room.journey && now<creditsAt(room))return 'journey';
  if (now >= titleAt(room)) return 'title';
  if (now >= lineupAt(room)) return 'lineup';
  return now >= room.revealAt ? 'credits' : 'crossing';
}
function stationSound(v,room,now){
 const s=room.station;
 const scene={id:v.id,key:v.key,elapsedMs:(room.pausedAt??now)-s.at,music:'calm',musicBoost:.55};
 if(v.place==='ball')scene.music='christmas';
 if(v.place==='restricted'||v.place==='library')scene.music='ambient-3';
 if(v.place==='experiment'||v.id==='reveal')scene.music='tension';
 if(v.id==='wall'||v.id==='ninth')scene.music=null;
 if(v.id==='interview'&&v.reply){
  scene.key+=':witness:'+s.token;
  scene.cue='bag-rustle';
  scene.cueDuration=.8;
  scene.elapsedMs=Math.max(0,(room.pausedAt??now)-s.reply.until+Math.max(4800,v.reply.text.length*78));
 }
 if(v.id==='ninth')Object.assign(scene,{cue:'bell-sequence',bellCount:9,bellInterval:5});
 if(v.id==='threshold'||v.id==='enter-door')scene.cue='unlock';
 if(v.id==='approach')Object.assign(scene,{cue:'train-whistle',cueDuration:4});
 if(v.id==='crossing')Object.assign(scene,{music:'ceremony',cue:'magic',musicBoost:1});

 if(v.id==='reconstruction'&&v.reply){
  scene.key+=':memory:'+v.events;
  
  scene.cue=['train-departure','pickup','bell','bag-rustle','unlock','magic'][v.events-1];
  scene.elapsedMs=Math.max(0,(room.pausedAt??now)-s.reply.until+Math.max(7600,v.reply.text.length*78));
  scene.cueDuration=3.5;
 }
 if(v.engine&&v.open){

  scene.key+=':drive:'+v.engine.stage+':'+v.engine.whistles;
  scene.cue=['unlock','pickup',null,'train-departure','train-whistle'][v.engine.stage];

  if(v.engine.stage===4&&!v.engine.whistles)delete scene.cue;
  scene.cueDuration=v.engine.stage===4?.65:3;
  scene.elapsedMs=(room.pausedAt??now)-(s.driveAt||s.at);
 }
 if(['act4','finale'].includes(room.phase)&&v.place!=='ball'&&v.id!=='crossing')scene.music='tension';
 if(v.id==='spirits'&&v.sent?.length)Object.assign(scene,{key:v.key+':'+v.sent.length,cue:'magic',elapsedMs:v.age,cueDuration:2.9});
 if(v.id==='midnight')Object.assign(scene,{music:null,cue:'bell-sequence',bellCount:12,bellInterval:5});
 if(v.id==='melt')scene.music=null;
 if(v.id==='cheers')scene.cue='magic';
 if(['cheers','outro','end'].includes(v.id))scene.musicBoost=1;
 return scene;
}

function view(room, auth) {
  const now = Date.now();
  const current = phase(room, room.pausedAt ?? now);
  const player = [...room.players.values()].find(p => p.token === auth);
  const host = auth === room.host;
  const isAdmin = Boolean(player && player.id === 'oleg');
  const state = {
    phase: current,
    run: room.run || 'legacy',
    isAdmin, paused: room.pausedAt != null,
    audio: room.audio || { enabled: true, volume: 0.45 },
    canStart: current === 'lobby' && room.players.has('oleg') && [...room.players.values()].every(p => p.answers.length === questions.length),
    names: Object.entries(cast).map(([id, name]) => ({
      id, name, taken: room.players.has(id),
      ...(host && room.players.has(id) ? { outfit: room.players.get(id).outfit ?? 'classic' } : {}),
      ...((host || isAdmin) && room.players.has(id) ? { ready: room.players.get(id).answers.length === questions.length } : {})
    })),
    player: player ? { id: player.id, name: cast[player.id], next: player.answers.length, outfit: player.outfit ?? 'classic' } : null
  };
  if(room.journey&&current==='journey'&&host){
    state.journeyMs=Math.max(0,Math.min(30000,(room.pausedAt??now)-room.revealAt));
    state.scene={id:'journey',key:room.run+':journey',music:'intro',elapsedMs:state.journeyMs,...(current==='journey'?{cue:'journey-atmosphere'}:{})};
  }
  if(isAdmin)state.canJump=room.players.size>0&&[...room.players.values()].every(p=>p.answers.length===questions.length);
  if(host || player)state.bank=bankView(room.bank || createBank());
  if (current === 'lobby' && player) state.question = questions[player.answers.length] ?? null;
  if (current === 'credits' && host) {
    const index = Math.floor(((room.pausedAt ?? now) - creditsAt(room)) / CARD_MS);
    const id = room.lineup[index];
    state.card = { id, name: cast[id], index, count: room.lineup.length };
  }
  if (['lineup', 'title'].includes(current) && host) state.lineup = Object.keys(cast).filter(id => room.lineup.includes(id)).map(id => ({ id, name: cast[id] }));
  if (current === 'title' && host) state.title = 'Тайна последней полуночи';

  if (current === 'story') {
    const pos = storyPosition(room, cast, now);
    const interaction=pos.step.interaction;
    const responses=interaction==='tickets'?room.tickets:interaction==='sweets'?room.sweets:interaction==='wish'?room.wishes:room.introductions;
    const answered = room.lineup.filter(id => Object.hasOwn(responses || {},id));
    const complete = answered.length === room.lineup.length;
    const key = (room.run || 'legacy') + ':' + pos.index;
    if (host) state.scene = {
      music:'calm',...pos.step, key, elapsedMs:pos.elapsedMs,
      cast:room.lineup.map(id => ({id,name:cast[id]})),
      ...(pos.step.interactive ? {answered:answered.map(id=>cast[id]),total:room.lineup.length} : {})
    };
    if (player && interaction==='wish') state.wish={key,value:room.wishes?.[player.id]??null,answered:answered.length,total:room.lineup.length};
    if (player && interaction==='tickets') state.ticket = {key,captured:Boolean(room.tickets?.[player.id]),answered:answered.length,total:room.lineup.length};
    if (player && interaction==='sweets') state.sweetChoice = {key,options:sweets,choice:room.sweets?.[player.id]?.choice ?? null,answered:answered.length,total:room.lineup.length};
    if (player && interaction==='introductions') state.introduction = {
      key,question:'Как твой персонаж представится новым попутчикам?',options:introductions,
      choice:room.introductions?.[player.id] ?? null, answered:answered.length,total:room.lineup.length
    };
    if (player && pos.step.end) { state.result = score(player.answers); state.sceneEnded = true; state.profile={wish:room.wishes?.[player.id]??null}; }
    if(isAdmin && pos.step.wands)state.advance={key,label:'Палочки подняты · продолжить',enabled:room.pausedAt==null};
    if(isAdmin && pos.step.giftBoxes)state.advance={key,label:'Все получили',enabled:room.pausedAt==null};
    if (isAdmin) {
      state.waiting=pos.step.interactive?'Ждём участников: '+room.lineup.filter(id=>!answered.includes(id)).map(id=>cast[id]).join(', '):null;
    }
  }
  if(current==='act1' && (host||player))Object.assign(state,act1View(room,cast,player?.id,host,now));
  if(current==='act2'&&(host||player)){Object.assign(state,act2View(room,cast,player?.id,host,now));if(host)state.scene={id:state.act2.id,key:state.act2.key,elapsedMs:(room.pausedAt??now)-room.act2.at,music:state.act2.kind==='pot'?'joy':'ambient-3',...(state.act2.kind==='flower'?{music:null,cue:'bell-sequence',bellCount:6,bellInterval:5,clock:true,clockTime:'23:59',visual:'clock-stopped'}:{}),...(state.act2.id==='silence'?{music:null,soundCut:true}:{}),...(state.act2.id==='train-whistle'?{music:null,cue:'train-whistle',cueDuration:4}:{})};}
  if(!room.station&&['act4','finale'].includes(current)&&(host||player))Object.assign(state,endgameView(room,cast,player?.id,host,now));
  if(!room.station&&current==='act3'&&(host||player))Object.assign(state,act3View(room,cast,player?.id,host,now));
  if(room.station&&(host||player)){
    const station=stationView(room,player?.id,host,cast,now);
    state.station=station;
    if(host)state.scene=stationSound(station,room,now);
  }
  if(player&&['act1','act2'].includes(current))state.journal=findings(room);
  if(host&&state.act2){
    const a=state.act2;
    if(a.kind==='mirror'&&a.result)state.soundEvent={cue:a.result.correct?'success':'bag-rustle',id:a.key+':mirror:'+a.round};
    if(a.kind==='pot'){
      const {added,cracks,round}=a.pot;
      if(a.mode==='success')state.soundEvent={cue:'magic',id:a.key+':brewed:'+round};
      else if(added.length||cracks)state.soundEvent={cue:cracks&&added.length===0?'bag-rustle':'pickup',id:[a.key,round,a.version,added.length,cracks].join('/')};
    }
    if(['vision','herb-open'].includes(a.id))state.scene.cue=a.id==='vision'?'magic':'unlock';
  }
  if(host&&state.station?.rift&&state.station.open){
    const f=state.station.rift;
    const cue=f.lights.length?'magic':f.ready?'unlock':f.path.length||f.done.length?'pickup':null;
    if(cue)state.soundEvent={cue,id:[state.station.key,f.node,f.attempt,cue,f.lights.length,f.done.length,f.path.length].join('/')};
  }
  if(host&&state.scene&&[state.act?.id,state.act2?.id,state.act3?.id,state.station?.id].some(id=>['act-title','title','title-iv'].includes(id)))Object.assign(state.scene,{music:null,cue:'act-theme',cueDuration:10.176});
  if(room.brief&&(host||player)){
    const b=room.brief,[number,title,text]=briefings[b.id];
    const background=state.scene?.backgroundUrl||state.act2?.background||state.endgame?.background;
    state.brief={key:b.key,number,title,text,background};
    for(const key of ['act','act2','act3','endgame','wish','sweetChoice','introduction','ticket'])delete state[key];
    if(host)state.scene={id:'rules',key:b.key,elapsedMs:Math.max(0,(room.pausedAt??now)-b.at),music:state.scene?.music||'calm',ruleVoice:true,text,voice:{url:'/audio/voice/'+number+'.ogg',durationMs:b.duration}};
  }
  return state;
}
function shiftClocks(room,delta){
    if (room.revealAt) room.revealAt += delta;
    if (room.storyStartedAt != null) room.storyStartedAt += delta;
    if(room.act1){room.act1.startedAt+=delta;if(room.act1.noteReadAt!=null)room.act1.noteReadAt+=delta;if(room.act1.chimes){room.act1.chimes.modeAt+=delta;room.act1.chimes.deadline+=delta;if(room.act1.chimes.last)room.act1.chimes.last.at+=delta;}if(room.act1.vote)room.act1.vote.until+=delta;if(room.act1.event)room.act1.event.at+=delta;for(const id of Object.keys(room.act1.hunt?.lastTap||{}))room.act1.hunt.lastTap[id]+=delta;}
    if(room.act2){const d=delta;room.act2.at+=d;if(room.act2.deadline)room.act2.deadline+=d;if(room.act2.lockedUntil)room.act2.lockedUntil+=d;if(room.act2.vote)room.act2.vote.until+=d;}
    if(room.act3){const d=delta,a=room.act3;a.at+=d;if(a.deadline)a.deadline+=d;if(a.testLock)a.testLock+=d;if(a.vote)a.vote.until+=d;if(a.event)a.event.at+=d;if(a.patrol)a.patrol.until+=d;}
    shiftStation(room,delta);resumeEndgame(room,delta);
}
function openBrief(room,now=Date.now()){
 if(room.station||!room.useBriefs||room.brief)return false;
 const phase=room.phase;let target;
 if(phase==='story')return false;
 if(phase==='act1')target=act1Step(room)?.id;
 if(phase==='act2')target=act2Step(room)?.id;
 if(phase==='act3')target=act3Step(room)?.id;
 if(phase==='act4'||phase==='finale'){target=endStep(room)?.id;if(target==='ticket'&&room.endgame.archive)target='archive';}
 const id=phase+'/'+target,rule=briefings[id],key=room.run+':rules:'+id;
 if(!rule||room.readBriefs?.includes(key))return false;
 room.brief={id,key,at:room.pausedAt??now,duration:Math.max(6500,rule[2].length*75)};
 return true;
}
export const OPENING_PATH = '/api/opening/rooms';
export async function serveOpening(request, env) {
  const url = new URL(request.url);
  const route = url.pathname.slice(OPENING_PATH.length);
  if (route === '' && request.method === 'POST') {
    for (let attempt = 0; attempt < 8; attempt++) {
      const code = String(100000 + crypto.getRandomValues(new Uint32Array(1))[0] % 900000);
      const room = env.OPENING_ROOM.get(env.OPENING_ROOM.idFromName(code));
      const created = await room.fetch('https://room.internal/create', { method: 'POST' });
      if (created.status === 409) continue;
      if (!created.ok) return created;
      const { token: hostToken } = await created.json();
      return json({ code, token: hostToken, links: [url.origin + '/?room=' + code] });
    }
    fail('Не удалось создать комнату. Попробуй ещё раз.', 503);
  }
  const match = route.match(/^\/(\d{6})(\/(?:join|outfit|answer|start|cross|remove|pause|resume|restart|sound|next|introduce|ticket|sweet|wish|complete|act|jump))?$/);
  if (!match) fail('Страница не найдена.', 404);
  const [, code, action = '/state'] = match;
  const stub = env.OPENING_ROOM.get(env.OPENING_ROOM.idFromName(code));
  return stub.fetch(new Request('https://room.internal' + action, request));
}
export async function opening(request, env) {
  try { return await serveOpening(request, env); }
  catch (error) { return openingError(error); }
}
function openingError(error) {
  if (!error.status) console.error('Opening error', error);
  return json({ error: error.status ? error.message : 'Ошибка сервера.' }, error.status || 500);
}
export class OpeningRoom {
  constructor(ctx) { this.storage = ctx.storage; }
  async fetch(request) {
    try {
      const [, action] = new URL(request.url).pathname.split('/');
      const auth = request.headers.get('Authorization')?.replace(/^Bearer /, '');
      const method = request.method;
      if (action === 'create' && method === 'POST') {
        return await this.storage.transaction(async txn => {
          if (await txn.get('room')) fail('Этот код занят.');
          const room = { stationEdition:true,host: token(), players: new Map(), phase: 'lobby',bank:createBank() };
          await txn.put('room', room);
          return json({ token: room.host }, 201);
        });
      }
      if (method === 'GET') {
        const room = await this.storage.transaction(async txn=>{
          const latest=await txn.get('room');if(!latest)fail('Комната не найдена. Проверь код.',404);
          if(latest.brief)return latest;
          let dirty=false;if(!latest.bank){latest.bank=createBank();dirty=true;}
          if(phase(latest)==='story' && latest.pausedAt==null){const p=storyPosition(latest,cast);if(p.step.end && p.elapsedMs>=5000){beginAct1(latest,Date.now());dirty=true;}}
          if(tickAct1(latest))dirty=true;
          if(latest.phase==='act1'&&latest.act1?.stepId==='act2-title'&&latest.pausedAt==null&&Date.now()-latest.act1.startedAt>=650){beginAct2(latest);dirty=true;}
          if(tickAct2(latest))dirty=true;
          if(latest.phase==='act2'&&act2Step(latest)?.kind==='end'&&latest.pausedAt==null){beginAct3(latest);dirty=true;}
          if(!latest.station&&tickAct3(latest))dirty=true;
          if(latest.stationEdition&&!latest.station&&latest.phase==='act3'&&act3Step(latest)?.id==='portraits-intro'){startStation(latest,'act3');dirty=true;}
          if(!latest.station&&latest.phase==='act3'&&act3Step(latest)?.kind==='end'&&latest.pausedAt==null){beginEndgame(latest);dirty=true;}
          if(latest.station?tickStation(latest):tickEndgame(latest))dirty=true;
          if(openBrief(latest))dirty=true;
          if(dirty)await txn.put('room',latest);return latest;
        });
        if (action === 'state') return json(view(room, auth));
        fail('Страница не найдена.', 404);
      }
      if (method !== 'POST' || action === 'state') fail('Метод не поддерживается.', 405);
      const input = await readBody(request, 4096);
      return await this.storage.transaction(async txn => {
        const room = await txn.get('room');
        if (!room) fail('Комната не найдена. Проверь код.', 404);
        const result=await applyAction(txn,room,action,auth,input);
        if(openBrief(room)){await txn.put('room',room);return json(view(room,auth));}
        return result;
      });
    } catch (error) { return openingError(error); }
  }
}
async function applyAction(txn, room, action, auth, input) {
  room.bank ||= createBank();
  if(room.brief && action==='complete'){
    const b=room.brief;
    if(auth!==room.host)fail('Это действие недоступно.',403);
    if(room.pausedAt!=null||input.key!==b.key||Date.now()-b.at<b.duration)fail('Правила ещё на экране.');
    shiftClocks(room,Date.now()-b.at);(room.readBriefs||=[]).push(b.key);delete room.brief;
    await txn.put('room',room);return json(view(room,auth));
  }
  if(room.brief&&!['sound','jump','restart','pause','resume'].includes(action))fail('Сначала послушайте правила.');
  if(action==='act'){
    const player=[...room.players.values()].find(p=>p.token===auth);
    if(room.station)stationAction(room,player,input.type,input);else if(['act4','finale'].includes(room.phase))endgameAction(room,player,input.type,input);else if(room.phase==='act3')act3Action(room,player,input.type,input);else if(room.phase==='act2')act2Action(room,player,input.type,input);else act1Action(room,player,input.type,input);await txn.put('room',room);return json(view(room,auth));
  }
  const advance=(pos)=>{room.phase='story';room.storyIndex=pos.index+1;room.storyStartedAt=Date.now();};
  const advanceWhenReady=(pos,responses)=>{if(room.lineup.every(id=>Object.hasOwn(responses,id)))advance(pos);};
  if(action==='complete') {
    if(auth!==room.host)fail('Это действие недоступно.',403);
    if(phase(room)!=='story'||room.pausedAt!=null)fail('Сейчас переход недоступен.');
    const pos=storyPosition(room,cast);
    if(!pos.step.voice||input.key!==room.run+':'+pos.index||pos.elapsedMs<pos.step.voice.durationMs)fail('Этот момент уже изменился.');
    advance(pos);await txn.put('room',room);return json(view(room,auth));
  }
  if (action === 'join') {
    if (phase(room) !== 'lobby') fail('Пролог уже начался.');
    if (!Object.hasOwn(cast, input.id)) fail('Выбери себя из списка.', 400);
    if (room.players.has(input.id)) fail('Это имя уже занято.');
    const player = { id: input.id, token: token(), answers: [] };
    room.players.set(input.id, player);
    await txn.put("room", room);
    return json({ token: player.token, state: view(room, player.token) });
  }
  if (action === 'outfit') {
    const player = [...room.players.values()].find(p => p.token === auth);
    if (!player) fail('Сначала присоединись к игре.', 403);
    if (phase(room) !== 'lobby') fail('Пролог уже начался.');
    if (!outfits.has(input.outfit)) fail('Выбери образ из списка.', 400);
    player.outfit = input.outfit;
    await txn.put('room', room);
    return json({ outfit: player.outfit });
  }
  if (action === 'answer') {
    const player = [...room.players.values()].find(p => p.token === auth);
    if (!player) fail('Сначала выбери себя.', 403);
    if (phase(room) !== 'lobby') fail('Пролог уже начался.');
    if (!Number.isInteger(input.choice) || input.choice < 0 || input.choice > 3 ||
      !Number.isInteger(input.index) || input.index < 0 || input.index >= questions.length) fail('Выбери один из вариантов.', 400);
    if (input.index < player.answers.length && player.answers[input.index] === input.choice) return json(view(room, auth));
    if (input.index !== player.answers.length) fail('Этот вопрос уже закрыт.');
    player.answers.push(input.choice);
    await txn.put("room", room);
    return json(view(room, auth));
  }
  if (['introduce','ticket','sweet','wish'].includes(action)) {
    const player = [...room.players.values()].find(p => p.token === auth);
    if (!player || !room.lineup?.includes(player.id)) fail('Сначала присоединись к игре.',403);
    const pos=phase(room)==='story'?storyPosition(room,cast):null;
    const expected={introduce:'introductions',ticket:'tickets',sweet:'sweets',wish:'wish'}[action];
    if (!pos || pos.step.interaction!==expected || room.pausedAt != null || input.key!==room.run+':'+pos.index) fail('Этот момент уже изменился.');
    if (action==='ticket') {
      if (input.captured!==true || !Number.isInteger(input.width) || !Number.isInteger(input.height) || input.width<64 || input.height<64 || input.width>16000 || input.height>16000) fail('Сначала сфотографируй билет.',400);
      room.tickets ||= {}; room.tickets[player.id] ||= {capturedAt:Date.now()};
      // Only a capture receipt is stored; the photograph never leaves the phone.
      advanceWhenReady(pos,room.tickets);
      await txn.put('room',room);return json(view(room,auth));
    }
    if(action==='wish') {
      if(typeof input.text!=='string'||!input.text.trim()||Array.from(input.text.trim()).length>500)fail('Напиши желание: от 1 до 500 символов.',400);
      room.wishes ||= {};
      if(Object.hasOwn(room.wishes,player.id)&&room.wishes[player.id]!==input.text.trim())fail('Желание уже сохранено.');
      room.wishes[player.id]=input.text.trim();advanceWhenReady(pos,room.wishes);
      await txn.put('room',room);return json(view(room,auth));
    }
    if(action==='sweet') {
      if(!sweets.some(s=>s.id===input.choice)) fail('Выбери сладость.',400);
      room.sweets ||= {};
      if(room.sweets[player.id] && room.sweets[player.id].choice!==input.choice) fail('Сладость уже выбрана.');
      if(!room.sweets[player.id])room.sweets[player.id]={choice:input.choice,outcome:input.choice==='beans'?(crypto.getRandomValues(new Uint8Array(1))[0]%2?'caramel':'wool'):input.choice};
      advanceWhenReady(pos,room.sweets);await txn.put('room',room);return json(view(room,auth));
    }
    if (!Number.isInteger(input.choice) || input.choice < 0 || input.choice >= introductions.length) fail('Выбери одну реплику.',400);
    room.introductions ||= {};
    if (Object.hasOwn(room.introductions,player.id) && room.introductions[player.id] !== input.choice) fail('Реплика уже выбрана.');
    room.introductions[player.id] = input.choice;advanceWhenReady(pos,room.introductions);
    await txn.put('room',room); return json(view(room,auth));
  }
  const admin = room.players.get('oleg');
  if (!admin || !auth || auth !== admin.token) fail('Это действие недоступно.', 403);
  if (action === 'jump') {
    jumpToPart(room,input);
  } else if (action === 'next') { 
    if(phase(room)!=='story'||room.pausedAt!=null)fail('Сейчас переход недоступен.');
    const pos=storyPosition(room,cast);
    if(!(pos.step.giftBoxes||pos.step.wands)||input.key!==room.run+':'+pos.index)fail('История продолжается автоматически.');
    advance(pos);
  } else if (action === 'sound') {
    if (typeof input.enabled !== 'boolean' || typeof input.volume !== 'number' || !Number.isFinite(input.volume) || input.volume < 0 || input.volume > 1) fail('Некорректная громкость.', 400);
    room.audio = { enabled: input.enabled, volume: input.volume };
  } else if (action === 'pause' && room.pausedAt == null && phase(room) !== 'lobby') {
    room.pausedAt = Date.now();
  } else if (action === 'resume' && room.pausedAt != null) {
    const delta=Date.now()-room.pausedAt;
    shiftClocks(room,delta);
    if(room.brief)room.brief.at+=delta;
    delete room.pausedAt;
  } else if (action === 'restart') {
    delete room.station;room.stationEdition=true;delete room.journey;delete room.brief;delete room.readBriefs;room.bank=createBank();delete room.act1;delete room.act2;delete room.act3;delete room.endgame;delete room.flags;for(const p of room.players.values()){delete p.ability;delete p.flags;}
    room.phase = 'lobby';
    delete room.revealAt; delete room.lineup; resumeEndgame(room,Date.now()-room.pausedAt);
    delete room.pausedAt;
    delete room.storyIndex; delete room.storyStartedAt; delete room.introductions; delete room.tickets; delete room.sweets; delete room.wishes;
    room.run = token();
    for (const p of room.players.values()) p.answers = [];
  } else if (action === 'remove' && phase(room) === 'lobby') {
    if (input.id === 'oleg') fail('Этого участника нельзя удалить.', 400);
    room.players.delete(input.id);
  } else if (action === 'start' && phase(room) === 'lobby') {
    room.stationEdition=true;
    const players = [...room.players.values()];
    if (players.length < 1 || !players.every(p => p.answers.length === questions.length)) fail('Нужен хотя бы один игрок, и все должны закончить опрос.');
    room.lineup = Object.keys(cast).filter(id => room.players.has(id));
    room.run = token(); room.phase = 'opening';
    room.revealAt = Date.now();room.journey=true;room.useBriefs=true;room.readBriefs=[];
    room.storyIndex=0;room.storyStartedAt=titleAt(room)+5000;room.introductions={};room.tickets={};room.sweets={};room.wishes={};
  } else if (action === 'start' && phase(room) === 'title' && room.pausedAt == null) {
    room.phase='story';room.storyIndex=0;room.storyStartedAt=Date.now();
  } else if (action === 'cross' && phase(room) === 'platform' && room.pausedAt == null) {
    room.revealAt = Date.now() + 1800;
  } else {
    fail('Эта команда сейчас недоступна.');
  }
  await txn.put("room", room);
  return json(view(room, auth));
}


// Technical navigation is invoked only after the Oleg token check above.
function jumpToPart(room,input,now=Date.now()) {
 const targets=['story','act1','act2','act3','act4','finale'];
 const target=input.target,index=targets.indexOf(target);
 if(index<0)fail('Неизвестная часть игры.',400);
 if(input.run!==(room.run||'legacy'))fail('Игра уже переключилась.');
 if(!room.players.size||![...room.players.values()].every(p=>p.answers.length===questions.length))fail('Сначала закончите опрос участников.');
 const lineup=room.lineup||Object.keys(cast).filter(id=>room.players.has(id));
 if(!lineup.length||lineup.some(id=>!room.players.has(id)))fail('Состав участников недоступен.');
 room.lineup=lineup;delete room.station;room.stationEdition=true;
 // Fresh run keys reject delayed votes and playback acknowledgements from the old scene.
 room.useBriefs=true;room.readBriefs=[];delete room.brief;delete room.journey;room.run=token();delete room.pausedAt;delete room.revealAt;
 if(index<=1)delete room.act1;
 if(index<=2)delete room.act2;
 if(index<=3)delete room.act3;
 if(index<=4)delete room.endgame;
 if(target==='story'){
  room.phase='story';room.storyIndex=0;room.storyStartedAt=now;
  room.introductions={};room.tickets={};room.sweets={};room.wishes={};
  room.flags={...(room.flags||{}),strikes:0};
 }else if(target==='act1'){
  room.flags={...(room.flags||{}),strikes:0};beginAct1(room,now);
 }else if(target==='act2'){
  // A replay uses only the short wish already retained in the player's profile.
  room.wishes||=Object.fromEntries(lineup.filter(id=>room.players.get(id).flags?.wish_text).map(id=>[id,room.players.get(id).flags.wish_text]));
  beginAct2(room,now);
 }else if(target==='act3')beginAct3(room,now);
 else startStation(room,target,now);
}

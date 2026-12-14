window.StationGame=(()=>{
 const UI=window.GameUI,el=UI.el;
 let screenKey='',live=null,witness=0,pipeline=Promise.resolve(),gestureCleanup=()=>{};
 function send(type,data={}){
  const ctx=live;if(!ctx||ctx.state.paused)return Promise.resolve(false);
  const payload={type,key:ctx.v.key,nonce:crypto.randomUUID(),...data};
  const go=async()=>{if(live?.v.key!==ctx.v.key)return false;try{await ctx.post(payload);return true;}catch(e){window.GameNotice?.show(e.message);return false;}};
  const result=pipeline.then(go);pipeline=result.catch(()=>{});return result;
 }
 const memoryPath=i=>'/art/station/'+['arrival','meeting','accident','watch','bargain','gate'][i]+'.webp';
 const btn=(to,label,go)=>{const b=UI.button(label,go);b.disabled=live.state.paused;to.append(b);return b;};
 const act=(to,label,type,data)=>btn(to,label,()=>send(type,data));
 function instrument(to,n,name,idle=false){
  const pad=el('button','cab-control tool-'+n);pad.type='button';pad.setAttribute('aria-label',name);
  pad.style.backgroundImage='url(/art/station/cab-'+n+'.webp)';
  const meter=el('span','cab-travel');meter.setAttribute('aria-hidden','true');pad.append(meter);
  pad.append(el('span','linkage'),el('span','grip'));
  if(idle)pad.classList.add('reverse');
  if(n===1)pad.style.setProperty('--travel',live.v.engine.turn/4);
  to.append(el('h2','instrument-name',name));
  const help=idle?'Верни рычаг влево, чтобы снять тягу':[live.v.engine.solo?'Потяни вниз. Защёлка удержит пар.':'Опусти и держи, пока напарник крутит колесо','Проведи по ободу по часовой стрелке','Отведи ручку вправо','Переведи рычаг вправо до упора','На зелёный свет плавно тяни вниз','Потяни вниз и отпусти · сигнал '+(live.v.engine.whistles+1)+' из 2'][n];
  to.append(pad,el('p','act-help',help));let pointer=null,heartbeat=null,start,last,arc=0,steps=live.v.engine.turn,progress=0;
  const drive=(move,extra={})=>send('drive',{instrument:n,stage:live.v.engine.stage,move,...extra});
  function stopHold(){if(heartbeat){clearInterval(heartbeat);heartbeat=null;if(live?.v.engine?.stage===0&&!live.v.engine.solo)void drive('release');}}
  const prevCleanup=gestureCleanup;gestureCleanup=()=>{stopHold();prevCleanup();};
  function point(e){const r=pad.getBoundingClientRect();return {x:e.clientX,y:e.clientY,a:Math.atan2(e.clientY-r.top-r.height/2,e.clientX-r.left-r.width/2),w:r.width,h:r.height};}
  pad.onpointerdown=e=>{if(pointer!==null||live.state.paused)return;pointer=e.pointerId;pad.setPointerCapture(pointer);start=last=point(e);progress=0;pad.classList.add('engaged');};
  pad.onpointermove=e=>{if(pointer!==e.pointerId)return;const p=point(e),dx=p.x-start.x,dy=p.y-start.y,angle=Math.atan2(Math.sin(p.a-last.a),Math.cos(p.a-last.a));last=p;
   if(n===0&&dy>p.h*.32&&!heartbeat){void drive('hold');if(!live.v.engine.solo)heartbeat=setInterval(()=>drive('hold'),900);else heartbeat=-1;}
   if(n===1){if(!live.v.engine.steam){if(!pad.dataset.warned){window.GameNotice?.show('Сначала откройте пар.');pad.dataset.warned='1';}return;}arc=Math.max(0,arc+angle);while(arc>=Math.PI/2&&steps<4){arc-=Math.PI/2;const q=steps++;void drive('quarter',{quarter:q}).then(ok=>{if(!ok)steps=live.v.engine?.turn??0;});}progress=(steps+arc/(Math.PI/2))/4;}
   else if(n===3)progress=(idle?-1:1)*dx/(p.w*.38);
   else progress=n===2?dx/(p.w*.38):dy/(p.h*.38);
   pad.style.setProperty('--travel',String(Math.max(0,Math.min(1,progress))));
  };
  function finish(e,cancel=false){if(pointer!==e.pointerId)return;pointer=null;pad.classList.remove('engaged');if(n===0)stopHold();
   if(!cancel&&n>=2&&progress>=.94&&(n!==4||performance.now()-pressed>=400))void drive(idle?'idle':'finish',n===5?{count:live.v.engine.whistles}:{});
   if(n===3)arc=0;if(!cancel&&n!==1&&progress<.94&&n!==0)window.GameNotice?.show('Доведи рукоять до конца паза.');
   if(n!==1)pad.style.setProperty('--travel','0');
   if(n===4&&!cancel&&progress>=.94&&performance.now()-pressed<400)window.GameNotice?.show('Слишком резко. Потяни тормоз медленнее.');
  }
  let pressed=0;pad.addEventListener('pointerdown',()=>pressed=performance.now());
  pad.onpointerup=e=>finish(e);pad.onpointercancel=e=>finish(e,true);pad.onlostpointercapture=e=>finish(e,true);
  pad.onkeydown=e=>{if(!['Enter',' '].includes(e.key)||e.repeat)return;e.preventDefault();
   if(n===0){void drive('hold');heartbeat||=setInterval(()=>drive('hold'),900);}
   else if(n===1)void drive('quarter',{quarter:live.v.engine.turn});
   else void drive(idle?'idle':'finish',n===5?{count:live.v.engine.whistles}:{});
  };pad.onkeyup=e=>{if(n===0&&['Enter',' '].includes(e.key))stopHold();};
 }
 function drawRift(main,v,host){
  const f=v.rift;
  const caption=t=>main.append(el('p','ensemble-cue',t));
  if(host){
   const road=el('div','bridge-light');
   road.style.setProperty('--extent',(f.ready?100:(f.done.length+f.path.length/4)*100/v.cast.length)+'%');
   main.parentElement.append(road);
  }
  if(host||f.ready){
   const road=el('div','fire-team road');
   for(const p of v.cast)road.append(el('span',(f.ready?f.lights:f.done).includes(p.id)?'burning':'',p.name));
   main.append(road);
  }
  if(f.ready){
   if(!f.solo&&host){const crest=el('i','route-sign');crest.style.backgroundPosition=f.signal*20+'% center';main.append(crest);}
   caption(f.solo?'Зажги фонарь':'У кого талисман «'+f.call+'»? Дай команду «Свет!»');
   main.append(el('p','flash-time',v.seconds?v.seconds+' с':f.attempt?'Дорога цела. Повторите только общий сигнал.':''));
   if(!host&&!f.lit)act(main,'Зажечь фонарь','rift',{op:'close',attempt:f.attempt});
   if(!host&&f.lit)caption('Твой фонарь горит');
   return;
  }
  if(host){
   caption(f.solo?'Повтори маршрут с телефона':f.guide+' читает → '+f.turn+' зажигает');
   const chain=el('div','route-chain');
   for(let j=0;j<4;j++){
    const token=el('i','route-sign');
    if(j<f.path.length)token.style.backgroundPosition=f.path[j]*20+'% center';
    else token.classList.add('empty');
    chain.append(token);
   }
   main.append(chain);return;
  }
  if(f.route){
   caption(f.solo?'Коснись знаков по порядку':'Прочитай вслух для напарника · '+f.turn);
   const seq=el('div','rune-sequence');
   f.route.forEach((s,j)=>seq.append(el('span',j===f.path.length?'lit':'',s)));main.append(seq);
  }
  if(f.play){
   if(!f.solo)caption('Слушай, какие знаки называет '+f.guide);
   caption('Знак '+(f.path.length+1)+' из 4');
   const grid=el('div','sigil-grid');
   f.labels.forEach((name,value)=>{
    const b=act(grid,name,'rift',{op:'trace',step:f.path.length,value});
    const sign=el('i','route-sign');sign.style.backgroundPosition=value*20+'% center';b.prepend(sign);
    if(f.path.includes(value)){b.disabled=true;b.classList.add('traced');}
   });main.append(grid);
  }else if(!f.route)caption(f.guide+' читает, '+f.turn+' зажигает. Следи за дорогой на ТВ.');
 }
 function animal(name){
  const n=['Олень','Сова','Лиса','Медведь','Волк','Выдра'].indexOf(name);
  const a=el('div','guardian');a.setAttribute('role','img');a.setAttribute('aria-label',name);
  a.style.backgroundPosition=(n%3*50)+'% '+(n>2?100:0)+'%';return a;
 }
 function render(state,parent,host,post){
  const v=state.station;live={v,state,post};const e=v.engine;
  const stable=JSON.stringify([v.key,v.open,v.reply,v.witnesses,v.voted,v.count,v.collected,v.sent,v.dispatched,v.events,v.asked,v.answered,v.rift,e?.stage,e?.solo&&e?.steam,e?.whistles,!!e?.freeMs,state.paused,host,witness]);
  if(stable===screenKey&&parent.querySelector('.station-stage')){
   const countdown=parent.querySelector('.flash-time');
   if(countdown&&v.seconds)countdown.textContent=v.seconds+' с';
   if(e){const meter=parent.querySelector('.engine-state');if(meter)meter.textContent=engineStatus(e);parent.querySelector('.station-stage').dataset.steam=e.steam?'on':'off';}
   return;
  }
  gestureCleanup();gestureCleanup=()=>{};screenKey=stable;
  UI.hideInventory();
  const actors={'Тобиас':'tobias','Эдвард':'caretaker','Смотритель':'caretaker','Корнелиус Вейн':'cornelius','Макгонагалл':'mcgonagall','Дамблдор':'dumbledore'};
  const twelve=v.id==='midnight',clock=twelve||v.id==='ninth';
  if(host&&v.id==='boy'&&v.reply){Object.assign(v,{speaker:v.reply.speaker,text:v.reply.text});}
  if(host&&(!v.rules||v.id==='boy'&&v.reply)&&(clock||v.speaker&&!['board','cheers'].includes(v.id))){
   const scene={...state.scene,chapter:v.phase==='act3'?9:v.phase==='act4'?10:11,
    key:v.key+':'+(v.count||0),backgroundUrl:clock&&!twelve?'/art/station/wall.webp':v.background,visual:clock?'clock-stopped':'castle-dialogue',
    clock,clockTime:twelve?'00:00':'23:59',actor:['half','caramel'].includes(v.id)?null:actors[v.speaker],text:v.text,speaker:v.speaker,cast:v.cast,
    expression:v.expression||(['approach','speech','listen','wish-year'].includes(v.id)?'neutral':v.place==='ball'||['choice-boy','consent','enter-door'].includes(v.id)?'smile':'concerned')};
   window.PrologueScene.render(scene,parent);window.PrologueScene.sync(scene,state.paused);
   if(twelve){
    const stage=parent.querySelector('.story-stage');
    const t=scene.elapsedMs,j=Math.floor(t/5000);
    if(stage&&stage.dataset.strike!==String(j)){
     stage.dataset.strike=j;
     stage.querySelector('.mid-shot')?.remove();
     const src=[null,null,'station/arrival','station/meeting',null,'station/watch','station/gate',null,'castle/feast-candles','castle/feast-guests',null,null][j];
     if(src){const shot=UI.image('/art/'+src+'.webp','','mid-shot');shot.style.animationDelay=-(t%5000)+'ms';stage.append(shot);}
     const dial=stage.querySelector('.midnight-clock');
     if(dial&&!state.paused)dial.animate?.([{filter:'brightness(1.6)'},{filter:'brightness(1)'}],1800);
    }
   }return;
  }
  window.PrologueScene.release();
  const {root,main,copy}=UI.activity({host,kind:v.id==='title-iv'?'title':'station',id:v.id,key:v.key+(v.reply?':reply:'+v.events:''),background:v.id==='wall'?'/art/station/wall.webp':v.background,label:v.title||v.speaker||'Межгодье'});
  root.classList.add('station-stage');if(v.doorOpen)root.classList.add('door-open');root.dataset.beat=v.id;if(e){root.dataset.engine=e.stage;root.dataset.steam=e.steam?'on':'off';}
  if(host&&['spirits','spell','crossing'].includes(v.id)){
   const row=el('div','guardian-row');
   row.style.setProperty('--num',v.cast.length);
   for(const [i,p] of v.sent.entries()){
    const item=el('div','guardian-item');item.style.setProperty('--i',i);
    item.append(animal(p.spirit),el('strong','',p.name),el('small','',p.spirit));
    row.append(item);
   }
   if(v.id==='spirits'&&v.sent.length&&v.age<3400){
    const last=v.sent.at(-1),pop=el('div','summon-focus');
    pop.style.animationDelay=-v.age+'ms';
    pop.append(animal(last.spirit),el('strong','',last.name+' · '+last.spirit));root.append(pop);
   }
   root.append(row);
   if(v.id==='crossing'){
    const burst=el('div','starburst');
    for(let i=0;i<100;i++){const spark=el('i');spark.style.cssText='--a:'+i*137.5+'deg;--d:'+(i%37*.21)+'s';burst.append(spark);}
    root.append(burst);
   }
  }
  if(host&&['loop','melt'].includes(v.id)){
   const macro=el('div','wool');macro.append(el('i','flake','❄'),el('i','dew'));for(const n of macro.children)n.style.animationDelay=-(state.scene.elapsedMs||0)+'ms';root.append(macro);
  }
  if(v.rift){if(host&&v.open)root.style.backgroundImage='linear-gradient(#04122a55,#040c1f99),url(/art/station/gate.webp)';root.dataset.node=v.rift.node;root.classList.toggle('warm',!!v.rift.warm);}
  if(host&&v.id==='engine'&&e.stage===3){const lamp=el('div','signal-lamp'+(e.freeMs?' passing':''));lamp.style.animationDelay=(e.freeMs-8500)+'ms';lamp.style.animationPlayState=state.paused?'paused':'running';root.append(lamp);}
  if(e?.freeMs)root.classList.add('coasting');
  if(host&&v.id==='threshold')root.append(el('div','veil-lift'));
  if(v.id==='title-iv'){root.style.backgroundImage='none';
   main.append(el('p','act-title','АКТ IV'),el('h1','act-subtitle','Межгодье'));parent.replaceChildren(root);return;
  }
  if(host&&['end','cheers'].includes(v.id)){
   root.classList.add('lineup-scene','curtain');
   const row=el('div','lineup');row.style.setProperty('--count',v.cast.length);
   for(const p of v.cast){const fig=el('figure','lineup-person');fig.append(UI.image('/portraits/'+p.id+'-smile.webp',p.name,''));row.append(fig);}
   const logo=el('div','ensemble-logo');logo.append(UI.image('/art/game-logo.webp',v.title||'',''));
   root.replaceChildren(row,v.id==='end'?logo:el('h1','act-heading last-cheer',v.text));parent.replaceChildren(root);return;
  }
  if(host&&v.id==='outro'){
   root.replaceChildren();['goblets','ornaments','exterior'].forEach((name,i)=>{const shot=UI.image('/art/castle/feast-'+name+'.webp','','mid-shot');shot.style.animationDelay=(i*3400-state.scene.elapsedMs)+'ms';root.append(shot);});parent.replaceChildren(root);return;
  }
  if(host&&['board','hunt','reconstruction'].includes(v.id)&&!v.reply){
   root.classList.add('at-platform');
   if(v.id!=='reconstruction'){
    const schedule=el('section','departures');
    schedule.append(el('small','','ОТПРАВЛЕНИЕ  ·  31 ДЕКАБРЯ 1986'));
    for(const entry of [['23:18','Пригородный','Убыл'],['23:39','Почтовый','Убыл'],['23:59','Последний рейс','Задержан']]){
     const row=el('div');entry.forEach(t=>row.append(el('span','',t)));schedule.append(row);
    }
    root.append(schedule);
   }
  }
  if(v.id==='interview'&&host){const wall=el('div','witness-gallery');for(const w of v.witnesses){const f=el('figure');f.append(UI.image('/art/act3/'+w.art+'.webp',w.name),el('figcaption','',w.name),el('small','pair',w.truth?'Показания получены':w.pair.join(' · ')));if(v.reply?.art===w.art)f.classList.add('speaking');wall.append(f);}main.append(wall);}
  if(v.reply){if(!host&&v.id==='reconstruction'){copy.append(el('p','act-help','Смотри на телевизор'));parent.replaceChildren(root);return;}if(host&&v.id==='reconstruction'){root.classList.add('memory-flash');root.dataset.frame=v.events;const strip=el('div','memory-film');strip.append(el('span','',String(v.events).padStart(2,'0')+' / 06'),el('strong','',v.timeline[v.events-1]));main.append(strip);
    const frame=UI.image(v.background,v.timeline[v.events-1],'memory-picture');root.prepend(frame);
    root.prepend(el('div','memory-grain'));
   }
   copy.append(el('small','act-help',v.reply.speaker),el('p','act-instruction',v.reply.text));}
  else if(!v.rules){
   if(host){
    if(v.id==='crossing'){const rays=el('div','silver-road');for(let i=0;i<v.cast.length;i++){const light=el('i');light.style.setProperty('--ray',i);rays.append(light);}main.append(rays);}

    if(v.id==='ninth')copy.append(el('p','act-help','IX'));
    if(v.speaker)copy.append(el('small','act-help',v.speaker));if(v.title)copy.append(el('h1','act-heading',v.title));if(v.text)copy.append(el('p','act-instruction',v.text));
   }else copy.append(el('p','act-help',v.id==='end'?'С Новым годом!':'Смотри на телевизор'));
  }else if(!v.open){copy.append(el('h1','act-heading',v.title),el('p','act-instruction',v.rules));if(!host&&v.canLead)act(copy,'Начать','begin');
   else if(!host)copy.append(el('small','act-help','Сейчас начнём. Обсудите правила вместе.'));}
  else{
   copy.append(el('h1','act-heading',v.title));
   if(host&&['hunt','custody','proposal','boy','wishes'].includes(v.id))copy.append(el('small','act-help',v.id==='spell'?'Поднимите палочки':v.id==='envelope'?'Найдите конверт':'Смотри в телефон'));
   if(v.id==='interview'&&!host){
    if(!v.witnesses[witness]||(!v.witnesses[witness].asker&&!v.witnesses[witness].checker))witness=Math.max(0,v.witnesses.findIndex(x=>x.asker||x.checker));
    const row=el('div','station-tabs');v.witnesses.forEach((w,i)=>(w.asker||w.checker)&&btn(row,w.name+(w.truth?" ✓":""),()=>{witness=i;screenKey='';render(state,parent,host,post);}));main.append(row);
    const w=v.witnesses[witness];if(w.truth)main.append(el('p','act-hint',w.truth));else{
     main.append(el('p','ensemble-cue',w.name+' · '+(w.shown?'Возражает '+w.pair[0]:w.asked.length?'Улику показывает '+w.pair[1]:'Спрашивает '+w.pair[0])));
     if(w.asker&&!w.shown)w.questions.forEach((q,i)=>{if(!w.asked.includes(i)){const op={w:witness,q:i,op:'ask'};act(main,q+(w.asked.length?' · 1 мон.':''),'witness',{...op,pay:'coin'});if(w.asked.length&&v.lens)act(main,'Задать с лупой · '+q,'witness',{...op,pay:'magnifier'});}});
     if(w.checker&&w.asked.length&&!w.shown)act(main,'Предъявить · '+w.evidence,'witness',{w:witness,op:'show'});if(w.asker&&w.shown)act(main,w.retort,'witness',{w:witness,op:'press'});}
   }
   if(['envelope','promise','spell','custody','proposal','wishes','boy'].includes(v.id))copy.append(el('p','act-instruction',v.rules));
   if(['envelope','promise','spell'].includes(v.id)&&!host&&v.canLead)act(main,{envelope:'Страница найдена',promise:'Показать приписку',spell:'Дать свет'}[v.id],'confirm');
   if(v.id==='custody'&&!host&&!v.voted){act(main,'Передать страницу Макгонагалл','vote',{value:'professor'});act(main,'Сначала показать Эдварду','vote',{value:'grey'});}
   if(v.id==='spirits'){
    if(host)copy.append(el('p','act-instruction','Смотри в телефон · '+v.sent.length+' из '+v.cast.length));
    else{
     main.append(animal(v.mine),el('p','ensemble-cue',v.mine));
     if(!v.dispatched){main.append(el('p','act-help','Вспомни счастливую минуту. Когда будешь готов, выпусти своего патронуса.'));act(main,'Отправить на экран','sendSpirit');}
     else main.append(el('p','act-help','Патронус в пути. Смотри на телевизор.'));
    }
   }
   if(v.id==='hunt'){
    if(host)copy.append(el('p','act-instruction','Соберите билет из пяти частей и введите имя пассажира на одном телефоне.'));
    else{
     main.append(el('p','ensemble-cue','Сложите пять фрагментов билета из папки.'));
     main.append(el('p','act-help','Прочитайте имя, переверните билет и прочитайте надпись на обороте.'));
     const box=el('input');box.placeholder='Имя и фамилия пассажира';box.setAttribute('aria-label',box.placeholder);main.append(box);
     const submit=btn(main,'Восстановить билет',()=>send('identify',{name:box.value}));
     submit.disabled=true;box.oninput=()=>submit.disabled=state.paused||!box.value.trim();
    }
   }
   if(v.id==='reconstruction'){
    if(host){
     const timeline=el('section','departures caseboard');
     timeline.append(el('small','','ВОСПОМИНАНИЕ  ·  '+(v.events+1)+' ИЗ 6'),el('h2','',v.question));
     const strip=el('div','memory-reel');
     v.timeline.forEach((name,i)=>strip.append(name?UI.image(memoryPath(i),name,''):el('i','',String(i+1))));
     timeline.append(strip);root.append(timeline);
     copy.append(el('p','act-instruction','Прочитайте улику вслух и выберите её на одном телефоне.'));
    }else{
     main.append(el('p','ensemble-cue',v.question),el('small','act-help','В каком предмете нашлось доказательство?'));
     for(const o of v.options)act(main,o.name,'evidence',{item:o.i,slot:v.events});
    }
   }
   if(e){copy.append(el('p','act-instruction',e.command),el('small','engine-state',engineStatus(e)));if(host){const yard=el('div','engine-yard');
     yard.append(el('div','engine-vapour'),UI.image('/art/station/engine.webp','Маневровый локомотив','switch-engine'),el('div','rail-track'));main.append(yard);}else{
     const driver=e.stage===3&&e.tools.some(t=>t.i===3);
     if(driver&&!e.freeMs)instrument(main,3,'Сброс тяги',true);
     if(e.stage===3&&e.freeMs){const beacon=el('span','brake-beacon','Тормози на зелёный');beacon.style.animationDelay=(e.freeMs-8500)+'ms';main.append(beacon);}
     const active=e.tools.filter(t=>e.stage===0?(e.solo?t.i===Number(e.steam):t.i<=1):t.i===e.stage+1&&(e.stage!==3||e.freeMs>0));for(const t of active)instrument(main,t.i,t.name);
     if(!active.length&&(!driver||e.freeMs))main.append(el('p','act-help','Твой пост · '+e.tools.map(x=>x.name).join(' и ')+'. Смотри за поездом.'));}}
   if(v.id==='boy'&&!host){
    if(v.asked)main.append(el('p','act-help','Ты уже поговорил с Тобиасом. Осталось вопросов у друзей — '+(v.cast.length-v.count)));
    else if(v.questions)v.questions.forEach((q,i)=>{if(q)act(main,q,'askBoy',{q:i});});
   }
   if(v.last&&!v.asked&&!host&&v.id==='boy')act(main,'Мы можем подождать с тобой','askBoy',{q:6});
   if(v.id==='proposal'&&!host&&!v.answered){
    main.append(el('p','ensemble-cue','Что показать Вейну, чтобы он согласился?'));
    act(main,'Его письмо о бессмертии','offerTerms',{proof:'letter'});
    act(main,'Приписку Эдварда','offerTerms',{proof:'pencil'});
   }
   if(v.id==='wishes'&&!host){main.append(el('p','act-instruction','«Я знаю, чего ты хочешь. И могу дать тебе время, чтобы этого достичь».'));if(v.wish)main.append(el('blockquote','act-hint',v.wish));if(!v.answered)act(main,'Вернуться к друзьям','return');}
   if(v.rift)drawRift(main,v,host);
   if(!host&&(v.voted||v.answered))main.append(el('p','act-help','Выбор принят. Ждём остальных.'));
  }
  if(host){
   if(['platform','door','ball','experiment'].includes(v.place)||v.reply&&v.events){
    const glow=el('div','scene-motes');glow.setAttribute('aria-hidden','true');
    for(let i=0;i<32;i++){
     const star=el('i');star.style.cssText='left:'+((i*37)%100)+'%;animation-delay:-'+i*.83+'s;animation-duration:'+(7+i%8)+'s';
     glow.append(star);
    }
    root.prepend(glow);
   }
   root.dataset.location=v.place;
   if(v.id==='toast'||v.id==='choice-boy'||v.id==='approach')root.prepend(UI.image(v.background,'','memory-picture'));
   if(v.id==='reconstruction'&&!v.reply&&v.events<6){
    const image=new Image();image.src=memoryPath(v.events);
   }
  }
  if(host&&v.id!=='reconstruction'&&v.id!=='rift')UI.mount(parent,root);
  else parent.replaceChildren(root);
 }
 function engineStatus(e){if(e.stage===3)return e.freeMs?'Тяга снята · плавно тормози сейчас':'Машинист, сбрось тягу. Тормоз по зелёному огню';return ['Пар '+(e.steam?'подан':'перекрыт')+' · оборот '+e.turn+'/4','Стрелка освобождена','Путь переведён','Колёса в движении','Свисток · '+e.whistles+'/2'][e.stage];}
 return {render};
})();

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
 function instrument(to,n,name){
  const pad=el('button','cab-control tool-'+n);pad.type='button';pad.setAttribute('aria-label',name);
  pad.style.backgroundImage='url(/art/station/cab-'+n+'.webp)';
  const meter=el('span','cab-travel');meter.setAttribute('aria-hidden','true');pad.append(meter);
  to.append(el('h2','instrument-name',name));
  const help=['Держи рукоять внизу','Проведи по ободу по часовой стрелке','Отведи ручку вправо','Веди по дуге до второй зарубки','Плавно потяни вниз','Потяни и отпусти шнур дважды'][n];
  to.append(pad,el('p','act-help',help));let pointer=null,heartbeat=null,start,last,arc=0,steps=live.v.engine.turn,progress=0;
  const drive=(move,extra={})=>send('drive',{instrument:n,stage:live.v.engine.stage,move,...extra});
  function stopHold(){if(heartbeat){clearInterval(heartbeat);heartbeat=null;if(live?.v.engine?.stage===0&&!live.v.engine.solo)void drive('release');}}
  const prevCleanup=gestureCleanup;gestureCleanup=()=>{stopHold();prevCleanup();};
  function point(e){const r=pad.getBoundingClientRect();return {x:e.clientX,y:e.clientY,a:Math.atan2(e.clientY-r.top-r.height/2,e.clientX-r.left-r.width/2),w:r.width,h:r.height};}
  pad.onpointerdown=e=>{if(pointer!==null||live.state.paused)return;pointer=e.pointerId;pad.setPointerCapture(pointer);start=last=point(e);progress=0;pad.classList.add('engaged');};
  pad.onpointermove=e=>{if(pointer!==e.pointerId)return;const p=point(e),dx=p.x-start.x,dy=p.y-start.y,angle=Math.atan2(Math.sin(p.a-last.a),Math.cos(p.a-last.a));last=p;
   if(n===0&&dy>p.h*.18&&!heartbeat){void drive('hold');heartbeat=setInterval(()=>drive('hold'),900);}
   if(n===1){if(!live.v.engine.steam)return;arc=Math.max(0,arc+angle);while(arc>=Math.PI/2&&steps<4){arc-=Math.PI/2;const q=steps++;void drive('quarter',{quarter:q}).then(ok=>{if(!ok)steps=live.v.engine?.turn??0;});}progress=(steps+arc/(Math.PI/2))/4;}
   else if(n===3){arc=Math.max(0,arc+angle);progress=arc/(Math.PI*.42);}
   else progress=n===2?dx/(p.w*.38):dy/(p.h*.38);
   pad.style.setProperty('--travel',String(Math.max(0,Math.min(1,progress))));
  };
  function finish(e,cancel=false){if(pointer!==e.pointerId)return;pointer=null;pad.classList.remove('engaged');if(n===0)stopHold();
   if(!cancel&&n>=2&&progress>=.94&&(n!==4||performance.now()-pressed>=400))void drive('finish',n===5?{count:live.v.engine.whistles}:{});
   if(n===3)arc=0;
   if(n!==1)pad.style.setProperty('--travel','0');
   if(n===4&&!cancel&&progress>=.94&&performance.now()-pressed<400)window.GameNotice?.show('Слишком резко. Потяни тормоз медленнее.');
  }
  let pressed=0;pad.addEventListener('pointerdown',()=>pressed=performance.now());
  pad.onpointerup=e=>finish(e);pad.onpointercancel=e=>finish(e,true);pad.onlostpointercapture=e=>finish(e,true);
  pad.onkeydown=e=>{if(!['Enter',' '].includes(e.key)||e.repeat)return;e.preventDefault();
   if(n===0){void drive('hold');heartbeat||=setInterval(()=>drive('hold'),900);}
   else if(n===1)void drive('quarter',{quarter:live.v.engine.turn});
   else void drive('finish',n===5?{count:live.v.engine.whistles}:{});
  };pad.onkeyup=e=>{if(n===0&&['Enter',' '].includes(e.key))stopHold();};
 }
 function drawRift(main,v,host){
  const f=v.rift;
  const ready=f.aligned&&f.tuned;
  main.append(el('h2','act-subtitle',f.name));
  if(host){
   const ring=el('div','midnight-ring');
   ring.append(UI.image(['/art/act1/tower.webp','/art/act2/greenhouse.webp','/art/act3/library.webp'][f.node],f.name,'node-window'));
   ring.classList.toggle('charged',ready);
   if(ready){
    const symbols=['Сова','Месяц','Ель','Колокол','Снежинка','Звезда'];
    for(const i of [2*f.node,2*f.node+1]){
     const token=el('span','signal-token');
     token.style.backgroundPosition=(i*20)+'% center';
     token.setAttribute('role','img');
     token.setAttribute('aria-label',symbols[i]);
     ring.append(token);
    }
   }
   main.append(ring);
  }
  if(ready){
   const team=el('div','fire-team');
   for(const p of v.cast)team.append(el('span',f.lights.includes(p.id)?'burning':'',p.name));
   main.append(team,el('p','flash-time',v.seconds?v.seconds+' с':f.attempt?'Ещё раз вместе. Ритм и знак сохранены.':'У кого эти знаки? Дайте команду «Свет!»'));
   if(!host&&!f.lit)act(main,'Зажечь мой огонь','rift',{op:'close',node:f.node,attempt:f.attempt});
   if(!host&&f.lit)main.append(el('p','act-help','Твой огонь горит. Позови остальных!'));
   return;
  }
  main.append(el('p','act-help','Узел '+(f.node+1)+' из 3 · '+(f.tuned?'Ритм совпал':'Ищем ритм')+'  ·  '+(f.aligned?'Знак совпал':'Ищем знак')));
  if(host)return;
  if(f.beat&&!f.tuned)main.append(el('p','act-hint','Скажи вслух, сколько ударов — '+f.beat));
  if(f.sign&&!f.aligned)main.append(el('p','act-hint','Назови знак вслух — '+f.sign));
  if(f.tune&&!f.tuned)[1,2,3].forEach((n,i)=>act(main,'Ритм · '+n,'rift',{op:'tune',node:f.node,value:i}));
  if(f.align&&!f.aligned)f.signs.forEach((name,i)=>act(main,name,'rift',{op:'align',node:f.node,value:i}));
  if(!main.querySelector('button,.act-hint'))main.append(el('p','act-help','Приготовься зажечь огонь вместе со всеми.'));
 }
 function render(state,parent,host,post){
  const v=state.station;live={v,state,post};const e=v.engine;
  const stable=JSON.stringify([v.key,v.open,v.reply,v.witnesses,v.voted,v.count,v.collected,v.objects,v.spots,v.events,v.asked,v.answered,v.rift,e?.stage,state.paused,host,witness]);
  if(stable===screenKey&&parent.querySelector('.station-stage')){
   const countdown=parent.querySelector('.flash-time');
   if(countdown&&v.seconds)countdown.textContent=v.seconds+' с';
   if(e){const meter=parent.querySelector('.engine-state');if(meter)meter.textContent=engineStatus(e);parent.querySelector('.station-stage').dataset.steam=e.steam?'on':'off';}
   return;
  }
  gestureCleanup();gestureCleanup=()=>{};screenKey=stable;
  window.PrologueScene.release();UI.hideInventory();
  const {root,main,copy}=UI.activity({host,kind:'station',id:v.id,key:v.key+(v.reply?':reply:'+v.events:''),background:v.background,label:v.title||v.speaker||'Межгодье'});
  root.classList.add('station-stage');if(v.doorOpen)root.classList.add('door-open');root.dataset.beat=v.id;if(e){root.dataset.engine=e.stage;root.dataset.steam=e.steam?'on':'off';}
  if(host&&v.id==='crossing')root.append(UI.image('/art/endgame/patronus.webp','Серебряный проводник','last-guardian'));
  if(host&&v.place==='door'){const door=el('div','rail-door');door.setAttribute('aria-label','Открытая дверь на заснеженную платформу');root.prepend(door);}
  if(host&&['wall','ninth'].includes(v.id))root.prepend(el('div','library-wall'));
  if(host&&v.id==='end'){
   const cast=el('div','ball-cast');for(const p of v.cast)cast.append(UI.image('/portraits/'+p.id+'-smile.webp',p.name,'ball-guest'));
   main.append(cast);
  }
  if(host&&['board','hunt','reconstruction'].includes(v.id)&&!v.reply){const schedule=el('section','service-board');schedule.append(el('small','','МЕЖГОДЬЕ  /  РАСПИСАНИЕ  /  31 XII 1986'));
    for(const entry of [['23:18','Пригородный','Убыл'],['23:39','Почтовый','Убыл'],['23:59','Последний рейс','Задержан']]){const row=el('div');entry.forEach(t=>row.append(el('span','',t)));schedule.append(row);}main.append(schedule);}
  if(v.id==='interview'&&host){const wall=el('div','witness-gallery');for(const w of v.witnesses){const f=el('figure');f.append(UI.image('/art/act3/'+w.art+'.webp',w.name),el('figcaption','',w.name));if(v.reply?.art===w.art)f.classList.add('speaking');wall.append(f);}main.append(wall);}
  if(v.reply){if(host&&v.id==='reconstruction'){root.classList.add('memory-flash');root.dataset.frame=v.events;const strip=el('div','memory-film');strip.append(el('span','',String(v.events).padStart(2,'0')+' / 06'),el('strong','',v.timeline[v.events-1]));main.append(strip);
    const frame=UI.image(v.background,v.timeline[v.events-1],'memory-picture');root.prepend(frame);
    root.prepend(el('div','memory-grain'));
   }
   copy.append(el('small','act-help',v.reply.speaker),el('p','act-instruction',v.reply.text));}
  else if(!v.rules){
   if(host){const actors={'Эдвард':'caretaker','Смотритель':'caretaker','Корнелиус Вейн':'cornelius','Макгонагалл':'mcgonagall','Дамблдор':'dumbledore'};
    const actor=actors[v.speaker];if(actor){const fig=window.CharacterArt.create(actor,v.speaker,'concerned','station-actor');if(fig)main.append(fig);else if(['mcgonagall','dumbledore'].includes(actor)){const f=el('div','station-castle-actor');f.style.backgroundImage='url(/art/castle/'+actor+'.webp)';f.setAttribute('aria-label',v.speaker);main.append(f);}}
    if(v.id==='crossing'){const rays=el('div','silver-road');for(let i=0;i<v.cast.length;i++){const light=el('i');light.style.setProperty('--ray',i);rays.append(light);}main.append(rays);}

    if(v.id==='ninth')copy.append(el('p','act-help','IX'));
    if(v.speaker)copy.append(el('small','act-help',v.speaker));if(v.title)copy.append(el('h1','act-heading',v.title));if(v.text)copy.append(el('p','act-instruction',v.text));
   }else copy.append(el('p','act-help',v.id==='end'?'С Новым годом!':'Смотри на телевизор'));
  }else if(!v.open){copy.append(el('h1','act-heading',v.title),el('p','act-instruction',v.rules));if(!host&&v.canLead)act(copy,'Начать','begin');
   else if(!host)copy.append(el('small','act-help','Сейчас начнём. Обсудите правила вместе.'));}
  else{
   copy.append(el('h1','act-heading',v.title));
   if(host)copy.append(el('small','act-help',v.id==='spell'?'Поднимите палочки':v.id==='envelope'?'Найдите конверт':'Смотри в телефон'));
   if(v.id==='interview'&&!host){
    const row=el('div','station-tabs');v.witnesses.forEach((w,i)=>btn(row,w.name,()=>{witness=i;screenKey='';render(state,parent,host,post);}));main.append(row);
    const w=v.witnesses[witness];if(w.truth)main.append(el('p','act-hint',w.truth));else{
     w.questions.forEach((q,i)=>{if(!w.asked.includes(i)){const op={w:witness,q:i,op:'ask'};act(main,q+(w.asked.length?' · 1 мон.':''),'witness',{...op,pay:'coin'});if(w.asked.length&&v.lens)act(main,'Задать с лупой · '+q,'witness',{...op,pay:'magnifier'});}});
     if(w.asked.length&&!w.shown)act(main,'Предъявить · '+w.evidence,'witness',{w:witness,op:'show'});if(w.shown)act(main,w.retort,'witness',{w:witness,op:'press'});}
   }
   if(['envelope','promise','spell'].includes(v.id)&&!host&&v.canLead)act(main,{envelope:'Страница найдена',promise:'Показать приписку',spell:'Дать свет'}[v.id],'confirm');
   if(v.id==='custody'&&!host&&!v.voted){act(main,'Передать страницу Макгонагалл','vote',{value:'professor'});act(main,'Сначала показать Эдварду','vote',{value:'grey'});}
   if(v.id==='hunt'){if(host&&v.count===5&&v.collected===5)main.append(el('p','act-instruction','Сложите билет, прочитайте имя и переверните его вместе.'));copy.append(el('p','act-help','Части билета · '+v.count+'/5　 Улики на столе · '+v.collected+'/5'));if(!host){v.spots.filter(x=>!x.found).forEach(x=>act(main,'Нашёл · '+x.name,'found',{part:x.i}));v.objects?.filter(x=>!x.found).forEach(x=>act(main,'На столе · '+x.name,'collect',{item:x.i}));if(!v.spots.length)main.append(el('p','act-help','У тебя стол сборки. Проверь имя по лицевой стороне билета.'));
    if(v.count===5&&v.collected===5){main.append(el('p','act-help','Сложите пять частей. Прочитайте имя, затем переверните билет.'));const box=el('input');box.placeholder='Пассажир';box.setAttribute('aria-label','Имя пассажира');main.append(box);btn(main,'Прочитать имя',()=>send('identify',{name:box.value}));}}}
   if(v.id==='reconstruction'){if(host){const board=el('ol','memory-board');
     v.timeline.forEach((name,i)=>{
      const tile=el('li',name?'restored':'');
      if(name)tile.append(UI.image(memoryPath(i),'','memory-thumb'));
      tile.append(el('span','',name||String(i+1).padStart(2,'0')));
      board.append(tile);
     });
     main.append(board);}else{main.append(el('p','act-help','Событие '+(v.events+1)+' · '+['Кто приехал?','Кто встретил пассажира?','Что случилось?','Кто остался?','О чём договорились?','Когда открыли проход?'][v.events]));v.options.forEach(o=>act(main,o.name,'evidence',{item:o.i,slot:v.events}));}}
   if(e){copy.append(el('p','act-instruction',e.command),el('small','engine-state',engineStatus(e)));if(host){const yard=el('div','engine-yard');
     yard.append(el('div','engine-vapour'),UI.image('/art/station/engine.webp','Маневровый локомотив','switch-engine'),el('div','rail-track'));main.append(yard);}else{
     const active=e.tools.filter(t=>e.stage===0?t.i<=1:t.i===e.stage+1);for(const t of active)instrument(main,t.i,t.name);
     if(!active.length)main.append(el('p','act-help','Твой пост · '+e.tools.map(x=>x.name).join(' и ')+'. Смотри за поездом.'));}}
   if(v.id==='boy'&&!host){
    if(v.asked)main.append(el('p','act-help','Ты уже поговорил с Тобиасом. Осталось вопросов у друзей — '+(v.cast.length-v.count)));
    else v.questions.forEach((q,i)=>{if(q)act(main,q,'askBoy',{q:i});});
   }
   if(v.id==='proposal'&&!host&&!v.answered)act(main,'Предложить условия Хогвартса','offerTerms');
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
  if(host)UI.mount(parent,root);
  else parent.replaceChildren(root);
 }
 function engineStatus(e){return ['Пар '+(e.steam?'подан':'перекрыт')+' · оборот '+e.turn+'/4','Стрелка освобождена','Путь переведён','Колёса в движении','Свисток · '+e.whistles+'/2'][e.stage];}
 return {render};
})();

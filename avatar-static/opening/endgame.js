/* Shared cinematic stage and controls. Endgame content never owns a separate layout. */
window.Endgame=(()=>{
 const UI=window.GameUI,el=UI.el,img=UI.image;let signature='',lastKey='',draft={},busy=false;
 const namesForRunes=['Искра','Волна','Ветер'];
 const symbols=['☀','☾','✧','❄'],names=['Солнце','Луна','Звезда','Иней'];
 const hintNames={whisper1:'Начало фраз',whisper2:'Группы фрагментов',locker:'Позиция шкафчика',traceName:'Имя',tracePlace:'Место'};
 function render(state,parent,host,send){const a=state.endgame,s=state.scene;
 if(host&&a.coop&&!state.paused){const c=a.coop;if(c.mode==='countdown')window.GameSound?.chime(1,a.key+':count:'+c.epoch+':'+Math.ceil(c.remaining/1000));else if(c.completed)window.GameSound?.chime(c.mode==='cleared'?5:3,a.key+':done:'+c.epoch+':'+c.completed);}
 if(lastKey!==a.key){draft={};lastKey=a.key;}
 const call=async(type,data={})=>{if(busy||state.paused)return;busy=true;try{await send({type,key:a.key,nonce:crypto.randomUUID(),...data});}catch(e){window.GameNotice?.show(e.message);}finally{busy=false;}};
 const button=(to,label,type,data={},quiet=false)=>{const b=UI.button(label,()=>call(type,typeof data==='function'?data():data),quiet);b.disabled=!!state.paused;to.append(b);return b;};
 const waiting=()=>{const text=a.kind==='end'?'Спасибо за этот вечер':a.phase==='act4'?'Межгодье':'Полночь';if(parent.querySelector('.act-waiting')?.dataset.title===text)return;const p=UI.waiting(text);p.dataset.title=text;parent.replaceChildren(p);};
 UI.inventory({owner:'endgame',host,key:a.key,items:a.inventory,disabled:state.paused||busy,hidden:['title','black','credits','memorial','end'].includes(a.kind),onUse:item=>{if(item==='lantern'&&!a.coop){const p=parent.querySelector('.lantern-target');if(p){p.hidden=false;p.scrollIntoView({block:'center',behavior:'smooth'});}}else void call('use',{item});}});
 if(['line','black','bell','clock','shot','personal'].includes(a.kind)){
  signature='';if(!host){waiting();return;}window.PrologueScene.render(s,parent);window.PrologueScene.sync(s,state.paused);
  const stage=parent.querySelector('.story-stage');const guest=stage?.querySelector('.personal-guest');if(guest&&(a.kind!=='personal'||guest.dataset.player!==a.recipient.id))guest.remove();if(stage&&a.phase==='act4'&&['platform','doorway'].includes(a.location)&&!stage.querySelector('.frozen-snow')){const snow=el('div','frozen-snow');for(let i=0;i<35;i++){const n=el('i');n.style.left=((i*37+11)%100)+'%';n.style.top=((i*19+7)%90)+'%';n.style.opacity=.2+(i%5)/10;snow.append(n);}stage.append(snow);}
  if(stage&&a.id==='platform-reveal'&&!stage.querySelector('.station-paper'))stage.append(el('div','station-paper','31 ДЕКАБРЯ'));
  if(stage&&a.kind==='personal'&&!stage.querySelector('.personal-guest')){const portrait=el('figure','personal-guest');portrait.dataset.player=a.recipient.id;portrait.append(img('/portraits/'+a.recipient.id+'-smile.webp',a.recipient.name,''),el('figcaption','',a.recipient.name));stage.append(portrait);}
  return;
 }
 if(!host&&['title','clue','credits','memorial','end'].includes(a.kind)){waiting();return;}
 const stable=JSON.parse(JSON.stringify(a));stable.remaining=0;if(stable.coop){stable.coop.remaining=0;stable.coop.cooldown=!!stable.coop.cooldown;}stable.locked=!!stable.locked;if(stable.vote)stable.vote.remaining=0;if(stable.lockers)stable.lockers.remaining=0;if(stable.barrier){stable.barrier.remaining=0;stable.barrier.holding=!!stable.barrier.holding;}if(stable.voices){stable.voices.retry=!!stable.voices.retry;stable.voices.locked=!!stable.voices.locked;}
 const sig=JSON.stringify([stable,host,state.paused]);if(signature===sig&&parent.querySelector('.endgame')){if(a.coop)parent.querySelector('.endgame').style.setProperty('--pressure',String(Math.min(1,1-a.coop.remaining/a.coop.limit)));for(const n of parent.querySelectorAll('[data-timer]')){const k=n.dataset.timer,ms=k==='coop'?a.coop.remaining:k==='lockers'?a.lockers.remaining:k==='barrier'?a.barrier.remaining:k==='decision'?a.remaining:k==='voices'?a.voices.retry:a.vote.remaining;n.textContent=Math.ceil(ms/1000)+' с';}return;}
 signature=sig;window.PrologueScene.release();const frame=UI.activity({host,kind:a.kind,id:a.id,key:a.key,background:a.background,label:a.phase==='act4'?'Акт IV · Межгодье':'Финал · Полночь',kicker:a.phase==='act4'?'АКТ IV · МЕЖГОДЬЕ':'ФИНАЛ · ПОЛНОЧЬ'}),root=frame.root,main=frame.main,copy=frame.copy;root.classList.add('endgame');
 copy.append(el('h1','act-heading',a.text));if(a.instruction)copy.append(el('p','act-instruction',a.instruction));if(a.event)copy.append(el('p','act-event',a.event));
 const timer=(to,key,ms)=>{const n=el('span','act-timer',Math.ceil(ms/1000)+' с');n.dataset.timer=key;to.append(n);};
 const form=(fields,type,label)=>{const f=el('form','act-answer-form');for(const [id,title,options] of fields){const wrap=el('label','act-field',title),input=el(options?'select':'input');input.dataset.field=id;input.setAttribute('aria-label',title);input.required=true;input.maxLength=160;if(options){const blank=el('option','','Выберите');blank.value='';input.append(blank);for(const [value,text]of options){const o=el('option','',text);o.value=value;input.append(o);}}input.value=draft[id]||'';input.oninput=()=>draft[id]=input.value;input.onchange=()=>draft[id]=input.value;input.disabled=!!state.paused;wrap.append(input);f.append(wrap);}const b=el('button','act-button',label);b.type='submit';b.disabled=!!state.paused||!!a.locked;f.append(b);f.onsubmit=e=>{e.preventDefault();void call(type,{...draft});};main.append(f);};
 const docs=()=>{const list=el('div','archive-documents');for(const d of a.documents||[]){const paper=el('details','archive-document');paper.append(el('summary','',d.title),el('p','',d.text),el('p','archive-margin',d.margin));list.append(paper);}main.append(list);};
 if(a.bog){const b=a.bog;if(b.mode==='brief'){if(!host)button(main,'Готов','boggart').disabled=a.isReady||state.paused;}else{
  if(host){main.append(el('div',b.round?(b.mode==='result'?'bog-bag bog-flat':'bog-bag'):'bog-voice',b.round?'Калининград':'▶  11:00'),el('h2','act-subtitle',b.name),el('p','act-help',b.mode==='result'?b.chosen+' · '+b.result:b.entrance));}
  else if(b.mode==='play'){if(b.fear)main.append(el('p','act-hint',b.fear));if(b.options)b.options.forEach((v,pick)=>button(main,v,'boggart',{pick}));if(!b.options&&!b.fear)main.append(el('p','act-help','Возьми палочку и предложи смешное превращение вслух.'));}
  else main.append(el('p','act-help','Смотри на телевизор.'));}}
 if(a.coop){
  const c=a.coop,person=id=>a.cast.find(p=>p.id===id)?.name||id;
  // The server explicitly addresses this view; never infer identity from host tokens.
  const own=c.self,done=c.done.includes(own),active=c.mode==='active';
  const invoke=(op,data={})=>({op,epoch:c.epoch,...data});
  const action=(to,label,op,data={},disabled=false)=>{const b=button(to,label,'coop',invoke(op,data));b.disabled=!!state.paused||disabled||(!['ready'].includes(op)&&(!active||!!c.cooldown));return b;};
  root.classList.add('coop-game','coop-kind-'+c.kind);root.dataset.mode=c.mode;root.style.setProperty('--pressure',String(Math.min(1,1-c.remaining/c.limit)));root.dataset.wave=c.wave;
  const phases={brief:'Договоритесь — и начнём',countdown:'Приготовьтесь',active:'Раунд '+c.wave+' из '+c.waves,cleared:c.wave===c.waves?'Вы справились вместе':'Раунд пройден',retry:'Ещё одна попытка · прогресс сохранён',won:'Готово'};
  copy.append(el('p','coop-phase',phases[c.mode]));
  if(['active','countdown','cleared'].includes(c.mode))timer(copy,'coop',c.remaining);
  if(!['brief','retry'].includes(c.mode))copy.append(el('p','act-help',`Выполнено ${c.completed} из ${c.total}${c.mistakes?' · Ошибок: '+c.mistakes:''}`));
  if(c.notice)copy.append(el('p','act-event',c.notice));
  if(!['brief','retry'].includes(c.mode))copy.querySelector('.act-instruction')?.remove();
  if(['brief','retry'].includes(c.mode)){
   if(!host)copy.append(el('p','act-help',`Готовы ${c.ready} из ${c.total}`));
   if(!host)action(copy,c.isReady?'Ждём остальных':'Готов','ready',{},c.isReady);
  }
  if(host){
   const stage=el('div','coop-stage');
   if(c.kind==='patronus'||c.kind==='unison'){
    const light=img('/art/endgame/patronus.webp','Общий патронус команды','coop-patronus');
    light.style.opacity=String(.36+.64*(c.completed/Math.max(1,c.total)));stage.append(light);if(c.variant==='barrier'){const anchors=el('div','coop-anchors');for(let i=0;i<4;i++){const node=el('div','coop-anchor'+(i<(c.wave-1)*2+(c.mode==='cleared'?2:0)?' broken':''));node.append(el('span','',symbols[i]));anchors.append(node);}stage.append(anchors);}
   }else if(c.kind==='relay'){
    const signal=el('div','coop-signal-art');signal.append(img('/art/endgame/lantern.webp','Станционный фонарь',''),el('span','coop-signal-caption','СИГНАЛЫ МЕЖГОДЬЯ'));stage.append(signal);
   }else{const luggage=el('div','coop-luggage-art');luggage.append(el('span','coop-signal-caption','КАМЕРА ХРАНЕНИЯ'),el('strong','',String(c.completed).padStart(2,'0')+' / '+String(c.total).padStart(2,'0')));stage.append(luggage);}
   const team=el('div','coop-team');
   for(const p of c.players){const n=el('div','coop-person'+(p.done?' done':'')+(p.shield?' shielded':''));n.append(img('/portraits/'+p.id+'-smile.webp',person(p.id),''),el('strong','',person(p.id)),el('span','',p.done?'Готово':c.kind==='patronus'&&!['brief','retry'].includes(c.mode)?(p.shield?'Под защитой':'Нужен щит'):'На связи'));if(c.kind==='patronus'){n.classList.add('under-shadow');}if(c.kind==='patronus')n.append(el('small','coop-energy','✦'.repeat(p.energy)+'·'.repeat(4-p.energy)));team.append(n);}
   stage.append(team);main.append(stage);
  }else if(!['brief','retry'].includes(c.mode)){
   if(c.kind==='relay'&&c.order){
    const order=el('section','coop-order');order.append(el('span','coop-eyebrow','СКАЖИ ВСЛУХ · '+person(c.order.target)),el('h2','',c.order.control+' — '+c.order.value),el('p','',c.orderDone?'Команда выполнена':'Этот прибор у товарища. Назови прибор и положение.'));main.append(order);
    main.append(el('p','coop-eyebrow','ТВОЙ ПРИБОР'),el('h2','coop-control-name',c.control));
    const row=el('div','coop-controls');for(let value=1;value<=5;value++)action(row,String(value),'control',{value},done);main.append(row,el('p','act-help',done?'Твой прибор настроен. Помоги прочитать команды.':'Жди команду от товарища и выставь нужное положение.'));if(c.answer!=null)main.append(el('p','act-hint','Осколок: твоё положение — '+c.answer));
   }
   if(c.kind==='luggage'){
    const manifest=el('section','coop-order');manifest.append(el('span','coop-eyebrow','ТВОЯ НАКЛАДНАЯ'),el('h2','',c.manifest),el('p','',done?'Твоя ячейка заполнена. Передай оставшийся багаж.':'Назови вещь вслух: тот, у кого она, должен передать её тебе.'));main.append(manifest);
    for(const parcel of c.parcels){const card=el('section','coop-parcel');card.append(el('span','coop-eyebrow','У ТЕБЯ В РУКАХ'),el('h2','',parcel.name));if(parcel.owner)card.append(el('p','act-hint','Получатель: '+person(parcel.owner)));action(card,'Принять в свою ячейку','load',{parcel:parcel.id},done);const destinations=el('div','coop-recipients');for(const p of a.cast.filter(p=>p.id!==own))action(destinations,'→ '+p.name,'pass',{parcel:parcel.id,target:p.id});card.append(destinations);main.append(card);}
    if(!c.parcels.length)main.append(el('p','act-help','Сейчас у тебя нет багажа. Подскажи другим, какую вещь ты ждёшь.'));
   }
   if(c.kind==='patronus'&&c.clue){
    const clue=el('section','coop-order');clue.append(el('span','coop-eyebrow','ПОДСКАЖИ · '+person(c.clue.target)),el('h2','',namesForRunes[c.clue.rune]),el('p','',c.clueDone?'Товарищ справился. Поддержи остальных.':'Это руна товарища. Твою видит кто-то другой.'));main.append(clue);
    const power=el('div','coop-power');power.append(el('strong','',`Свет: ${c.energy} / 4`),el('span','',c.shield?'Щит получен':done?'Тень рассеяна':'Попроси щит'));main.append(power);
    action(main,'Накопить свет +1','charge',{},c.energy>=4);
    const allies=el('div','coop-recipients');for(const p of c.players.filter(p=>(p.id!==own||c.total===1)&&!p.done))action(allies,'Щит → '+person(p.id),'shield',{target:p.id},p.shield||c.energy<1);main.append(allies);
    if(!done){main.append(el('p','coop-eyebrow','ВЫПУСТИТЬ ПАТРОНУСА · 3 СВЕТА'));const row=el('div','coop-controls');namesForRunes.forEach((name,rune)=>action(row,name,'cast',{rune},!c.shield||c.energy<3));main.append(row);if(c.answer!=null)main.append(el('p','act-hint','Твоя руна: '+namesForRunes[c.answer]));}else main.append(el('p','act-hint','Твоя тень исчезла! Накопи свет и прикрой остальных.'));
   }
   if(c.kind==='unison'){main.append(img('/art/endgame/patronus.webp','','coop-phone-patronus'));action(main,done?'Свет соединён':'Соединить свет','unite',{},done);main.append(el('p','act-help','Считайте вслух. Все должны нажать в течение шести секунд после первого.'));}
  }
 }

 if(a.kind==='title'){main.append(el('p','act-title',a.phase==='act4'?'АКТ IV':'ФИНАЛ'),el('h1','act-subtitle',a.text));copy.replaceChildren();}
 if(['ready','shop'].includes(a.kind)){copy.append(el('p','act-help','Готовы '+a.ready+' из '+a.total));if(!host)button(copy,a.isReady?'Готовность подтверждена':a.button||'Продолжить','ready').disabled=a.isReady||state.paused;}
 if(a.kind==='shop'){const shelf=el('div','act-items');for(const item of a.items){const card=UI.shopItem(item);if(item.bought)card.append(el('p','act-help','У команды'));else if(!host)button(card,'Предложить покупку','propose',{target:item.id});shelf.append(card);}main.append(shelf);}
 if(a.kind==='whisper'){
  if(host){const w=el('div','whisper-mark','…');main.append(w,el('p','act-help','У каждого — своя часть. Соедините голоса.'));}
  else{const row=el('div','whisper-fragments');for(const t of a.fragments)row.append(el('span','whisper-fragment',t));main.append(row);form([['answer','Две фразы']],'whisper','Проверить фразы');}
  const hints={whisper1:'Первая фраза начинается на Я. Вторая — на М.',whisper2:'ЯНЕП, РИХО, ДИЛ — первая фраза. Остальные четыре — вторая.',whisperFull:'Я НЕ ПРИХОДИЛ. МЕНЯ НЕ ОТПУСТИЛИ.'};for(const k of a.hints)main.append(el('p','act-hint',hints[k]));if(!host){for(const [target,cost]of [['whisper1',1],['whisper2',2]])if(!a.hints.includes(target))button(main,hintNames[target]+' · '+cost+' мон.','propose',{target},true);}
 }
 if(a.kind==='lockers'){const h=a.lockers;copy.append(el('p','act-help',`Открыто ${h.position} из 9 · Ошибок ${h.errors}`));
  if(host){const field=el('div','locker-grid');for(let b=1;b<=9;b++){const door=el('div','locker-door'+(h.flash===b?' lit':'')+(h.open.includes(b)?' open':''));door.append(el('span','locker-number',b),el('i','locker-handle'));field.append(door);}main.append(field);}
  else{const row=el('div','locker-controls');for(const b of h.owned){const label='№'+b.number+' · '+(b.position?b.position+'-й в очереди':'позицию знает другой участник');const k=button(row,label,'locker',{number:b.number,version:h.version});k.disabled=h.mode!=='input'||b.open||state.paused;}main.append(row);if(h.foreign)main.append(el('p','act-hint',`Чужой шкафчик №${h.foreign.number} — ${h.foreign.position}-й в очереди. Скажи владельцу вслух.`));}
  const label={show:'Смотрите на вспышки на общем экране',plan:'Обсудите порядок. Таймер начнётся, когда все готовы.',input:'Открывайте по очереди',failed:'Порядок сбился. Сейчас повторим вспышки.'};copy.append(el('p','act-instruction',label[h.mode]));if(h.mode==='input')timer(copy,'lockers',h.remaining);
  if(h.mode==='plan'){copy.append(el('p','act-help',`Готовы ${h.ready} из ${a.total}`));if(!host)button(copy,h.isReady?'Готовность подтверждена':'Начать очередь','ready').disabled=h.isReady||state.paused;}
  if(!host&&!h.revealed)button(main,'Открыть скрытую позицию · 1 мон.','propose',{target:'locker'},true);
 }
 if(a.bureau){
  const b=a.bureau;main.append(el('h2','act-subtitle',b.object));
  for(const clue of b.evidence)main.append(el('p','act-help',clue));
  if(!host){draft.turn=b.turn;const options=arr=>arr.map((text,i)=>[String(i),text]);form([['tag','Бирка',options(b.tags)],['clue','Подтверждающая улика',options(b.evidence)]],'tag','Приложить бирку');}
 }
 if(a.kind==='ticket'&&a.archive){
  const ar=a.archive;
  if(host){const paper=el('section','interyear-page');paper.append(el('h2','','Ведомость отправления'),el('p','','Третий вагон. Последняя запись сохранилась лишь частично.'));
   for(const seal of ar.seals){const row=el('p','archive-seal-row'),mark=el('span','box-sign');mark.style.backgroundPosition=(['Сова','Месяц','Ель','Колокол','Снежинка','Звезда'].indexOf(seal.sign)*20)+'% center';row.append(mark,document.createTextNode(seal.sign+'  ·  № '+seal.number+(seal.opened?'  ✓':'')));paper.append(row);}main.append(paper);}
  else{if(ar.phase==='seals'){
   main.append(el('p','act-help','Найди на телевизоре рисунок своего талисмана. Если у тебя несколько, введи их номера по очереди.'));
   const hint=el('details','archive-document');hint.append(el('summary','','Потерялся талисман?'),el('p','','Сверьте знаки в комнате. Любой участник может открыть оставшуюся печать по номеру с экрана.'));main.append(hint);
   const field=el('input');field.inputMode='numeric';field.placeholder='Номер печати';field.setAttribute('aria-label','Номер печати');field.value=draft.number||'';field.oninput=()=>draft.number=field.value;main.append(field);button(main,'Снять печать','archive',()=>{draft.number='';return {op:'open',number:field.value};});}
   if(ar.mySigns?.length)main.append(el('p','act-help','Твои печати · '+ar.mySigns.join(', ')));
   if(ar.piece)for(const text of ar.piece)main.append(el('p','act-hint',text));
   if(ar.phase==='discuss')button(main,'Мы обсудили свидетельства','archive',{op:'heard'}).disabled=ar.confirmed||state.paused;
   if(ar.phase==='answer')ar.options.forEach((v,answer)=>button(main,v,'archive',{op:'answer',answer}));}
 }else if(a.kind==='ticket'&&a.ticketStage==='hunt'){
  main.append(el('h2','act-subtitle','Найдено '+a.found.length+' из 5'));
  if(!host){
   for(const spot of a.huntLocations){button(main,'Нашёл · '+spot.name,'found',{part:spot.part}).disabled=spot.found||state.paused;}
   if(!a.huntLocations.length)main.append(el('p','act-help','Ты сверяешь сборку. Собери товарищей у стола, когда найдутся пять частей.'));
  }
 }else if(a.kind==='ticket'){
  if(host){main.append(el('div','ticket-initials','Т. М.'),el('p','act-help','Пять фрагментов · две стороны · одно имя'));}
  else{for(const location of a.ticketStage==='flip'?[]:a.locations)main.append(el('p','act-hint','Проверь: '+location));if(!a.locations.length)main.append(el('p','act-hint','Образец старого билета: лицевая сторона — пассажир и маршрут. На обороте — отметка. Проверьте обе стороны.'));form([['front','Фамилия и инициал на лицевой стороне'],['back','Надпись на обороте']],'ticketAnswer','Билет собран');}
 }
 if(a.stamps){const stamps=a.stamps;main.append(el('p','act-help','Архивных проверок осталось · '+stamps.left));
  for(const [claim,c] of stamps.claims.entries()){if(c.result)main.append(el('p','act-hint',c.text+' '+c.result));else if(!host&&stamps.left)button(main,'Сверить · '+c.text,'checkTime',{claim},true);}
  if(!host&&!stamps.extra&&!a.vote)button(main,'Дополнительная печать · 7 мон.','propose',{target:'archiveStamp'},true);
 }
 if(a.kind==='trace'){
  if(host){main.append(el('div','archive-seal','✧'),el('p','act-help','Имя · место · уязвимость · время у шкафа'));}else{docs();form([['name','Имя',a.options.name],['place','Место',a.options.place],['weakness','Уязвимость',a.options.weakness],...(a.options.window?[['window','Когда шкаф был доступен?',a.options.window]]:[])],'trace','Проверить выводы');for(const [target,cost]of [['traceName',1],['tracePlace',2]])button(main,'Помощь: '+hintNames[target]+' · '+cost+' мон.','propose',{target},true);}
  for(const text of a.hints)main.append(el('p','act-hint',text));
 }
 if(a.kind==='barrier'){const h=a.barrier;
  if(host){const stage=el('div','boss-composition');stage.append(window.CharacterArt.create('cornelius','Корнелиус Вейн',h.errors?'angry':'amused','boss-figure'));const ring=el('div','ritual-ring'+(h.off.length===4?' quiet':''));for(let b=0;b<4;b++){const n=el('div','ritual-burner'+(h.off.includes(b)?' extinguished':'')+(h.protected.includes(b)?' protected':''));n.dataset.burner=b;n.append(el('i','ritual-flame'),el('span','ritual-symbol',symbols[b]),el('small','',names[b]));ring.append(n);}stage.append(ring);main.append(stage);}
  else{docs();const row=el('div','burner-controls');for(const b of h.owned){const off=h.off.includes(b.id);button(row,b.glyph+' '+b.name+(off?' · погашено':''),'burner',{burner:b.id}).disabled=off||state.paused;}main.append(row);const target=el('div','lantern-target');target.hidden=true;target.append(el('p','','Защитить погашенную горелку на 30 секунд:'));for(const b of h.owned.filter(b=>h.off.includes(b.id)))button(target,b.name,'use',{item:'lantern',burner:b.id});main.append(target);}
  copy.append(el('p','act-help',`Погашено ${h.off.length} из 4`));if(h.holding)copy.append(el('p','act-hint','Удержите тишину…'));else{copy.append(el('span','act-help','Вейн возвращает огонь через '));timer(copy,'barrier',h.remaining);}
 }
 if(a.kind==='voices'){const h=a.voices;copy.append(el('p','act-help',`Близость ${h.near} / 3 · Ответов ${h.completed} / ${h.total}`));
  if(host){const mask=el('div','voices-villain');mask.append(window.CharacterArt.create('cornelius','Корнелиус Вейн',h.near?'angry':'amused','voices-emotion'));main.append(mask);}
  else if(h.retry){main.append(el('p','act-hint','Три ошибки. Вейн начинает разговор заново.'));timer(main,'voices',h.retry);}
  else if(h.position>=2)main.append(el('p','act-hint','Ты ответил. Помоги остальным вспомнить пройденный путь.'));
  else if(h.wishIntro)main.append(el('p','private-wish',h.wish));
  else{main.append(el('p','voice-question',h.question.text));const choices=el('div','voice-options');h.question.options.forEach((text,answer)=>button(choices,text,'answerVoice',{answer,round:h.round,position:h.position}).disabled=!!h.locked||state.paused);main.append(choices);if(h.hint)main.append(el('p','act-hint','Отражение подсказывает: '+h.hint));}
 }
 if(a.kind==='decision'){
  const choices=[['stop','Остановить ритуал','Тобиас уйдёт. Вейн остановлен. Дверь закрыта навсегда.'],['enter','Позволить Вейну войти','Тобиас и Вейн продолжат существовать за пределами времени.']];const row=el('div','ending-choices');for(const [choice,title,text]of choices){const c=el('section','ending-choice');c.append(el('h2','',title),el('p','',text));if(!host&&!a.answered)button(c,'Выбрать','decision',{choice});row.append(c);}main.append(row);copy.append(el('p','act-help',`Ответили ${a.votes} из ${a.total}`));timer(copy,'decision',a.remaining);if(a.answered)copy.append(el('p','act-help','Твой выбор принят.'));copy.append(el('p','act-help','Если большинства не будет, Дамблдор остановит ритуал.'));
 }
 if(a.kind==='seal'){if(host)main.append(el('div','seal-symbol',a.symbol.glyph));else button(main,'Разрушить круг','seal');}
 if(a.kind==='clue'){main.append(el('p','act-subtitle',a.text));copy.replaceChildren();}
 if(a.kind==='memorial'){main.append(el('h1','memorial-name',a.memorial.title),el('p','memorial-note',a.memorial.subtitle));copy.replaceChildren();}
 if(a.kind==='credits'){const credits=el('div','closing-credits');credits.append(img('/art/game-logo.webp','Хогвартс. Тайна последней полуночи','credits-logo'),el('p','','В этой истории были'));for(const p of a.cast)credits.append(el('p','credits-name',p.name));credits.append(el('p','','Пролог · Часовая башня · Зимняя теплица'),el('p','','Запретный раздел · Межгодье · Полночь'));main.append(credits);copy.replaceChildren();}
 if(a.kind==='end'){main.append(img('/art/game-logo.webp','Хогвартс. Тайна последней полуночи','credits-logo'),el('h1','act-subtitle','С Новым годом'),el('p','act-help','Спасибо, что прошли этот путь вместе.'));copy.replaceChildren();}
 if(a.vote){const v=el('aside','act-vote');v.append(el('h2','vote-title','Общая покупка · '+a.vote.cost+' мон.'),el('p','vote-progress','За '+a.vote.yes+' · против '+a.vote.no));if(!host&&!a.vote.voted){const controls=el('div','vote-buttons');button(controls,'За','vote',{voteId:a.vote.id,yes:true});button(controls,'Против','vote',{voteId:a.vote.id,yes:false});v.append(controls);}root.append(v);}
 const focused=parent.contains(document.activeElement)?document.activeElement?.dataset.field:null;
 const expanded=[...parent.querySelectorAll('details[open]')].map(d=>d.querySelector('summary')?.textContent);for(const d of root.querySelectorAll('details'))if(expanded.includes(d.querySelector('summary')?.textContent))d.open=true;
 const mounted=UI.mount(parent,root);if(focused)mounted.querySelector('[data-field="'+focused+'"]')?.focus();
 }
 return{render};
})();

/* Shared cinematic stage and controls. Endgame content never owns a separate layout. */
window.Endgame=(()=>{
 const UI=window.GameUI,el=UI.el,img=UI.image;let signature='',lastKey='',draft={},busy=false;
 const symbols=['☀','☾','✧','❄'],names=['Солнце','Луна','Звезда','Иней'];
 const hintNames={whisper1:'Начало фраз',whisper2:'Группы фрагментов',locker:'Позиция шкафчика',traceName:'Имя',tracePlace:'Место'};
 function render(state,parent,host,send){const a=state.endgame,s=state.scene;
 if(lastKey!==a.key){draft={};lastKey=a.key;}
 const call=async(type,data={})=>{if(busy||state.paused)return;busy=true;try{await send({type,key:a.key,nonce:crypto.randomUUID(),...data});}catch(e){window.GameNotice?.show(e.message);}finally{busy=false;}};
 const button=(to,label,type,data={},quiet=false)=>{const b=UI.button(label,()=>call(type,typeof data==='function'?data():data),quiet);b.disabled=!!state.paused;to.append(b);return b;};
 const waiting=()=>{const text=a.kind==='end'?'Спасибо за этот вечер':a.phase==='act4'?'Межгодье':'Полночь';if(parent.querySelector('.act-waiting')?.dataset.title===text)return;const p=UI.waiting(text);p.dataset.title=text;parent.replaceChildren(p);};
 UI.inventory({owner:'endgame',host,key:a.key,items:a.inventory,disabled:state.paused||busy,hidden:['title','black','credits','memorial','end'].includes(a.kind),onUse:item=>{if(item==='lantern'){const p=parent.querySelector('.lantern-target');if(p){p.hidden=false;p.scrollIntoView({block:'center',behavior:'smooth'});}}else void call('use',{item});}});
 if(['line','black','bell','clock','shot','personal'].includes(a.kind)){
  signature='';if(!host){waiting();return;}window.PrologueScene.render(s,parent);window.PrologueScene.sync(s,state.paused);
  const stage=parent.querySelector('.story-stage');const guest=stage?.querySelector('.personal-guest');if(guest&&(a.kind!=='personal'||guest.dataset.player!==a.recipient.id))guest.remove();if(stage&&a.phase==='act4'&&['platform','doorway'].includes(a.location)&&!stage.querySelector('.frozen-snow')){const snow=el('div','frozen-snow');for(let i=0;i<35;i++){const n=el('i');n.style.left=((i*37+11)%100)+'%';n.style.top=((i*19+7)%90)+'%';n.style.opacity=.2+(i%5)/10;snow.append(n);}stage.append(snow);}
  if(stage&&a.id==='platform-reveal'&&!stage.querySelector('.station-paper'))stage.append(el('div','station-paper','31 ДЕКАБРЯ'));
  if(stage&&a.kind==='personal'&&!stage.querySelector('.personal-guest')){const portrait=el('figure','personal-guest');portrait.dataset.player=a.recipient.id;portrait.append(img('/portraits/'+a.recipient.id+'-smile.webp',a.recipient.name,''),el('figcaption','',a.recipient.name));stage.append(portrait);}
  return;
 }
 if(!host&&['title','clue','credits','memorial','end'].includes(a.kind)){waiting();return;}
 const stable=JSON.parse(JSON.stringify(a));stable.remaining=0;stable.locked=!!stable.locked;if(stable.vote)stable.vote.remaining=0;if(stable.lockers)stable.lockers.remaining=0;if(stable.barrier){stable.barrier.remaining=0;stable.barrier.holding=!!stable.barrier.holding;}if(stable.voices){stable.voices.retry=!!stable.voices.retry;stable.voices.locked=!!stable.voices.locked;}
 const sig=JSON.stringify([stable,host,state.paused]);if(signature===sig&&parent.querySelector('.endgame')){for(const n of parent.querySelectorAll('[data-timer]')){const k=n.dataset.timer,ms=k==='lockers'?a.lockers.remaining:k==='barrier'?a.barrier.remaining:k==='decision'?a.remaining:k==='voices'?a.voices.retry:a.vote.remaining;n.textContent=Math.ceil(ms/1000)+' с';}return;}
 signature=sig;window.PrologueScene.release();const frame=UI.activity({host,kind:a.kind,id:a.id,key:a.key,background:a.background,label:a.phase==='act4'?'Акт IV · Межгодье':'Финал · Полночь',kicker:a.phase==='act4'?'АКТ IV · МЕЖГОДЬЕ':'ФИНАЛ · ПОЛНОЧЬ'}),root=frame.root,main=frame.main,copy=frame.copy;root.classList.add('endgame');
 copy.append(el('h1','act-heading',a.text));if(a.instruction)copy.append(el('p','act-instruction',a.instruction));if(a.event)copy.append(el('p','act-event',a.event));
 const timer=(to,key,ms)=>{const n=el('span','act-timer',Math.ceil(ms/1000)+' с');n.dataset.timer=key;to.append(n);};
 const form=(fields,type,label)=>{const f=el('form','act-answer-form');for(const [id,title,options] of fields){const wrap=el('label','act-field',title),input=el(options?'select':'input');input.dataset.field=id;input.setAttribute('aria-label',title);input.required=true;input.maxLength=160;if(options){const blank=el('option','','Выберите');blank.value='';input.append(blank);for(const [value,text]of options){const o=el('option','',text);o.value=value;input.append(o);}}input.value=draft[id]||'';input.oninput=()=>draft[id]=input.value;input.onchange=()=>draft[id]=input.value;input.disabled=!!state.paused;wrap.append(input);f.append(wrap);}const b=el('button','act-button',label);b.type='submit';b.disabled=!!state.paused||!!a.locked;f.append(b);f.onsubmit=e=>{e.preventDefault();void call(type,{...draft});};main.append(f);};
 const docs=()=>{const list=el('div','archive-documents');for(const d of a.documents||[]){const paper=el('details','archive-document');paper.append(el('summary','',d.title),el('p','',d.text),el('p','archive-margin',d.margin));list.append(paper);}main.append(list);};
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
 if(a.kind==='ticket'){
  if(host){main.append(el('div','ticket-initials','Т. М.'),el('p','act-help','Пять фрагментов · две стороны · одно имя'));}
  else{for(const location of a.locations)main.append(el('p','act-hint','Проверь: '+location));if(!a.locations.length)main.append(el('p','act-hint','Помоги собрать найденные части билета.'));form([['front','Фамилия и инициал на лицевой стороне'],['back','Надпись на обороте']],'ticketAnswer','Билет собран');}
 }
 if(a.kind==='trace'){
  if(host){main.append(el('div','archive-seal','✧'),el('p','act-help','Имя · место · уязвимость'));}else{docs();form([['name','Имя',a.options.name],['place','Место',a.options.place],['weakness','Уязвимость',a.options.weakness]],'trace','Проверить выводы');for(const [target,cost]of [['traceName',1],['tracePlace',2]])button(main,'Помощь: '+hintNames[target]+' · '+cost+' мон.','propose',{target},true);}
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

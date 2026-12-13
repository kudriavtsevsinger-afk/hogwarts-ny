/* Act III supplies content to the same stage, controls and inventory as Acts I–II. */
window.ActThree=(()=>{
 const UI=window.GameUI,el=UI.el,img=UI.image,art='/art/act3/';let signature='',draft='',selections={},busy=false,lastKey,latest;
 const directions={up:'Вверх',down:'Вниз',left:'Влево',right:'Вправо',stay:'Стоять'};
 const timer=n=>Math.max(0,Math.ceil(n/1000))+' с';
 const labels={formHint:'Совет Пинс',key:'Ключ к журналу',broomHint:'Совет о Бруме',scarfHint:'Совет о шарфе',candle:'Свеча ясного пламени',invisible:'Пергамент-невидимка',watch:'Тик-так',magnifier:'Лупа Слизнорта'};
 function render(state,parent,host,send){
 const a=state.act3;latest={state,parent,host,send};
 const waiting=title=>{if(parent.querySelector('.act-waiting')?.dataset.act3Title===title)return;const panel=UI.waiting(title);panel.dataset.act3Title=title;parent.replaceChildren(panel);};
 if(lastKey!==a.key){if(a.kind!=='register')draft='';if(a.kind!=='testimony')selections={};lastKey=a.key;}
 const call=async(type,data={})=>{if(busy||state.paused)return;busy=true;try{await send({type,key:a.key,nonce:crypto.randomUUID(),...data});}catch(e){window.GameNotice?.show(e.message);}finally{busy=false;}};
 const button=(to,label,type,data={},quiet=false)=>{const b=UI.button(label,()=>call(type,typeof data==='function'?data():data),quiet);b.disabled=!!state.paused;to.append(b);return b;};
 const useItem=id=>{if(id==='invisible'){const area=parent.querySelector('.patrol-protection');if(area){area.hidden=false;area.scrollIntoView({block:'center',behavior:'smooth'});}return;}void call('use',{item:id});};
 UI.inventory({owner:'act3',host,key:a.key,items:a.inventory,disabled:busy||state.paused,hidden:['title','end','black'].includes(a.kind),onUse:useItem});
 const background=a.location==='corridor'?'/art/act1/corridor.webp':art+(a.location==='restricted'?'restricted':'library')+'.webp';
 if(['line','black','bell'].includes(a.kind)){
  signature='';
  if(host){const actor=a.actor||({'Дамблдор':'dumbledore','Макгонагалл':'mcgonagall','Продавщица':'vendor','Кастор Брум':'broom','Мадам Пинс':'pince'})[a.speaker];const scene={...state.scene,chapter:9,visual:a.kind==='black'?'blackout':a.kind==='bell'?'clock-stopped':'castle-dialogue',backgroundUrl:background,actor,expression:a.speaker==='Дамблдор'?'concerned':'neutral',speaker:a.kind==='bell'?a.text:a.speaker,text:a.text,clock:a.kind==='bell',cast:a.cast};if(a.kind==='bell')scene.text='';window.PrologueScene.render(scene,parent);window.PrologueScene.sync(scene,state.paused);}
  else waiting('Запретный раздел');
  return;
 }
 if(!host&&['title','decision','end'].includes(a.kind)){waiting(a.kind==='end'?'Акт III завершён':'Запретный раздел');return;}
 const stable=JSON.parse(JSON.stringify(a));stable.remaining=0;if(stable.patrol)stable.patrol.remaining=0;if(stable.vote)stable.vote.remaining=0;stable.locked=!!stable.locked;
 const sig=JSON.stringify([stable,host,state.paused]);
 if(signature===sig&&parent.querySelector('.act-three')){for(const t of parent.querySelectorAll('[data-clock]'))t.textContent=timer(t.dataset.clock==='patrol'?a.patrol.remaining:t.dataset.clock==='check'?a.locked:t.dataset.clock==='vote'?a.vote.remaining:a.remaining);return;}
 signature=sig;window.PrologueScene.release();
 const frame=UI.activity({host,kind:a.kind,id:a.id,key:a.key,background,label:'Акт III. Запретный раздел',kicker:'АКТ III · ЗАПРЕТНЫЙ РАЗДЕЛ'}),root=frame.root,main=frame.main,copy=frame.copy;root.classList.add('act-three');
 copy.append(el('h1','act-heading',a.text));if(a.instruction)copy.append(el('p','act-instruction',a.instruction));if(a.event)copy.append(el('p','act-event',a.event));
 const clock=(to,kind,n)=>{const t=el('span','act-timer',timer(n));t.dataset.clock=kind;to.append(t);};
 const ready=label=>{const p=el('p','act-ready','Готовы '+a.ready+' из '+a.total);if(!host){const b=button(main,a.isReady?'Ждём остальных':label,'ready');b.disabled ||=a.isReady||!!a.vote;}main.append(p);};
 if(['title','end'].includes(a.kind)){main.append(el('p','act-title',a.kind==='title'?'АКТ III':'АКТ IV'),el('h1','act-subtitle',a.kind==='title'?'Запретный раздел':'Межгодье'));if(a.kind==='end'){main.append(el('p','act-complete','Третий акт завершён'),el('p','','Получено: '+a.summary.earned+' · Потрачено: '+a.summary.spent));}}
 if(a.kind==='ready')ready(a.button||'Готов');
 if(a.kind==='shop'){const shelf=el('div','act-items');for(const item of a.items){const card=UI.shopItem(item);card.classList.toggle('bought',item.bought);if(!host){const b=button(card,item.bought?'У команды':'Предложить покупку','propose',{target:item.id});b.disabled ||=item.bought||!!a.vote;}shelf.append(card);}main.append(shelf);ready('Продолжить путь');}
 if(a.kind==='signature'){
  if(host){main.append(el('h2','act-subtitle','Журнал выдачи · 23:41 · Э. Г.'));copy.append(el('p','act-help','Смотри в телефон'));}
  else{const fold=el('details','archive-document');fold.append(el('summary','','Перевернуть мой билет'),el('p','','Проверил Э. Грей'));main.append(fold);const field=el('input');field.placeholder='Фамилия посетителя';field.setAttribute('aria-label',field.placeholder);main.append(field);button(main,'Сопоставить подписи','signature',()=>({name:field.value}));}
 }
 if(a.kind==='register'){
  if(host){const book=el('div','ledger-prop');book.append(el('span','quest-eyebrow','ЖУРНАЛ ВЫДАЧИ'),el('h2','','Последняя запись'),el('p','','Расшифруйте строку на распечатанном формуляре.'),el('span','ledger-initials','•••'));main.append(book);}
  else{const form=el('form','act-answer-form'),input=el('textarea','act-answer');input.maxLength=150;input.rows=3;input.placeholder='Расшифровка';input.setAttribute('aria-label','Расшифровка');input.value=draft;input.oninput=()=>draft=input.value;form.append(input);const submit=el('button','act-button','Проверить');submit.type='submit';submit.disabled=state.paused;form.append(submit);form.onsubmit=e=>{e.preventDefault();void call('answer',{answer:draft});};main.append(form,el('p','act-help','Ключ из теплицы — в журнале находок. Цифры и пробелы пропускайте, отсчитывая буквы ключа.'));
   if(a.hints.length<2)button(main,'Совет Пинс · 1 мон.','propose',{target:'formHint'},true);
   if(!a.keyAvailable)button(main,'Узнать ключ · 1 мон.','propose',{target:'key'},true);
  }
  for(const hint of a.hints)main.append(el('p','act-hint',hint));if(a.letters)main.append(el('p','act-hint','Начало: '+a.letters));if(a.keyBought)main.append(el('p','act-hint','Ключ: '+a.foundKey));if(a.nudge)copy.append(el('p','act-instruction',a.nudge));if(a.freeHelp)main.append(el('p','act-help','Ключ повторяется по кругу только для букв. Бесплатная помощь открыта; новые награды этого акта отключены.'));
 }
 if(a.kind==='patrol'){
  const h=a.patrol;const stats=el('div','act-stats');stats.append(el('span','','Ход '+h.turn+' · '+h.cell+' → E4'),el('span','','Попытка '+h.attempt));clock(stats,'patrol',h.remaining);main.append(stats);
  const noise=el('div','patrol-noise');noise.setAttribute('aria-label','Шум: '+h.noise+' из 3');noise.append(el('span','','Шум'));for(let i=0;i<3;i++)noise.append(el('i',i<h.noise?'filled':''));main.append(noise);
  if(host){const board=el('div','patrol-board');board.setAttribute('aria-label','Карта библиотеки, 5 столбцов и 4 ряда');for(let y=1;y<=4;y++)for(const x of 'ABCDE'){const cell=x+y,n=el('div','patrol-cell'+(cell==='E4'?' exit':''));n.dataset.cell=cell;n.append(el('span','patrol-coordinate',cell));if(h.history?.includes(cell))n.classList.add('traversed');if(cell===h.cell){const cart=img('/art/station/bookcart.webp','Тележка возврата книг: '+cell,'map-cart');if(h.mode==='caught'||h.mode==='retry'){cart.classList.add('caught');n.append(el('i','fallen-book'));}n.append(cart);}for(const g of h.guards||[])if(g.cell===cell){const token=el('div','patrol-guard '+g.id);token.append(el('b','',g.id==='filch'?'Ф':g.id==='norris'?'Н':'С'),el('small','',g.name));n.append(token);}board.append(n);}main.append(board);}
  else{
   const intel=el('section','patrol-intel');for(const g of h.assigned||[]){intel.append(el('span','quest-eyebrow','ТВОЙ СТРАЖ'),el('h2','',g.name),el('p','','Сейчас: '+g.current+' · Следующий ход: '+g.next));}main.append(intel);
   for(const f of h.forecast||[]){const detail=el('p','act-hint','Ход '+f.round+': '+f.guards.map(g=>g.name+' — '+g.cell).join(' · '));main.append(detail);}
   if(h.mode==='vote'){const controls=el('div','patrol-controls');for(const dir of ['up','left','stay','right','down']){const b=button(controls,directions[dir],'move',{direction:dir});b.dataset.direction=dir;b.disabled ||=h.voted||!h.legal.includes(dir);}main.append(controls);}
   const protection=el('section','patrol-protection');protection.hidden=true;protection.append(el('h2','','Кто прикроет тележку?'));for(const p of a.cast)button(protection,p.name,'use',{item:'invisible',player:p.id});main.append(protection);
  }
  const status={flash:'Запомните позиции стражей',vote:h.voted?'Твой голос принят':'Обсудите маршрут и выберите ход',tie:'Ничья. Последнее слово за старостой',resolve:'Тележка движется',success:'Полка достигнута',caught:'Филч забрал тележку. Новая попытка…',retry:'Восемь ходов закончились. Попробуйте другой маршрут.'};
  copy.append(el('p','act-instruction',status[h.mode]),el('p','act-help',h.mode==='vote'?'Голоса: '+h.votes+' / '+a.total:''));if(h.invisible)main.append(el('p','act-hint','Тележку прикрывает '+h.invisible));if(h.hint)main.append(el('p','act-hint','Записка Пинс: «'+h.hint+'»'));if(h.guide)main.append(el('p','act-hint','Пинс подсказывает: '+directions[h.guide]));
 }
 if(a.kind==='testimony'){
  if(host){const wall=el('div','testimony-wall'+(a.checking?' checking':''));for(const p of a.portraits){const fig=el('figure');fig.append(window.CharacterArt.create(p.id==='vane'?'leticia':p.id,p.name,a.checking?'concerned':p.falseText?'amused':'neutral','testimony-emotion')||img(p.image,p.name,''),el('figcaption','',p.name));wall.append(fig);}main.append(wall);}
  else{const form=el('form','act-answer-form');for(const [field,label,options] of [['time','Время',[['23:41','23:41'],['23:44','23:44'],['23:52','23:52']]],['scarf','Шарф',[['green','Зелёный'],['red','Красный'],['none','Без шарфа']]],['place','Место',[['broom','Полка Брума'],['neighbor','Соседняя полка'],['fire','Камин']]]]){const wrap=el('label','act-field',label),select=el('select');select.setAttribute('aria-label',label);const prompt=el('option','','Выберите');prompt.value='';select.append(prompt);for(const [value,text]of options){const opt=el('option','',text);opt.value=value;select.append(opt);}select.value=selections[field]||'';select.onchange=()=>selections[field]=select.value;select.required=true;select.disabled=a.checking||state.paused;wrap.append(select);form.append(wrap);}const submit=el('button','act-button',a.checking?'Портреты обсуждают…':'Проверить все три ответа');submit.type='submit';submit.disabled=a.checking||state.paused;form.append(submit);form.onsubmit=e=>{e.preventDefault();void call('testimony',selections);};main.append(form);
   for(const [target,label,cost]of [['broomHint','Совет о Бруме',1],['scarfHint','Совет о шарфе',2]])if(!a.hintIds.includes(target))button(main,label+' · '+cost+' мон.','propose',{target},true);
  }
  copy.append(el('p','act-instruction','У каждого портрета ровно одно утверждение — ложное.'));if(a.checking)clock(copy,'check',a.locked);for(const hint of a.hints)main.append(el('p','act-hint',hint));for(const p of a.portraits)if(p.falseText)main.append(el('p','act-hint',p.name+' · ложь: «'+p.falseText+'»'));
 }
 if(a.kind==='page'){const page=el('article','interyear-page');const [title,...lines]=a.page.split('\n');page.append(el('h2','',title),el('p','',lines.join('\n')));main.append(page);ready('Прочитано');}
 if(a.kind==='choice'){clock(copy,'scene',a.remaining);copy.append(el('p','act-help','Ответили: '+a.votes+' из '+a.total));if(!host&&!a.answered){button(main,'Показать журнал','choice',{choice:'show'});button(main,'Промолчать','choice',{choice:'silent'},true);}else if(!host)main.append(el('p','','Выбор сохранён.'));}
 if(!host&&a.ability){const power=el('section','act-ability');power.append(el('h2','',a.ability.name),el('p','',a.ability.desc));if(a.ability.id==='read_between'){for(const p of a.portraits)if(p.falseIndex==null)button(power,p.name,'ability',{portrait:p.id});}else if(a.ability.id==='leader_word'){for(const d of a.patrol.tied||[])button(power,directions[d],'ability',{direction:d});}else button(power,'Применить способность','ability');main.append(power);}
 if(a.vote){const vote=el('aside','act-vote'+(!host&&a.vote.voted?' vote-answered':''));vote.append(el('h2','vote-title',labels[a.vote.target]+' · '+a.vote.cost+' мон.'),el('p','vote-progress','За: '+a.vote.yes+' из '+a.vote.needed));clock(vote,'vote',a.vote.remaining);if(!host&&!a.vote.voted){const controls=el('div','vote-buttons');button(controls,'За','vote',{voteId:a.vote.id,yes:true});button(controls,'Против','vote',{voteId:a.vote.id,yes:false},true);vote.append(controls);}root.append(vote);}
 // Preserve typing focus and caret when another participant answers or buys a hint.
 const focus=parent.contains(document.activeElement)&&document.activeElement.matches?.('textarea,select')?document.activeElement.getAttribute('aria-label'):null;
 const start=document.activeElement?.selectionStart,end=document.activeElement?.selectionEnd;
 const oldCart=host&&a.kind==='patrol'?parent.querySelector('.act-three .map-cart'):null;
 const oldCell=oldCart?.parentElement.dataset.cell,from=oldCart?.getBoundingClientRect();
 const stage=UI.mount(parent,root);
 const newCart=from&&stage.querySelector('.map-cart');
 if(newCart&&oldCell!==newCart.parentElement.dataset.cell&&!state.paused&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches){
  const to=newCart.getBoundingClientRect();
  newCart.animate([{translate:(from.left-to.left)+'px '+(from.top-to.top)+'px',rotate:'-3deg'},{translate:'0px 0px',rotate:'0deg'}],{duration:680,easing:'ease-in-out'});
 }
 if(focus){const control=[...parent.querySelectorAll('textarea,select')].find(e=>e.getAttribute('aria-label')===focus);control?.focus();if(control?.setSelectionRange&&Number.isInteger(start))control.setSelectionRange(start,end);}
 }
 return{render};
})();
window.GameJournal=(()=>{
 let drawer,signature;
 return{render(notes){if(!notes){if(drawer)drawer.hidden=true;return;}if(!drawer){drawer=document.createElement('details');drawer.className='findings-journal';drawer.innerHTML='<summary>Журнал находок</summary><section class="findings-panel" aria-label="Журнал находок"></section>';document.body.append(drawer);}drawer.hidden=false;const key=JSON.stringify(notes);if(signature===key)return;signature=key;const panel=drawer.querySelector('section');panel.replaceChildren();const close=window.GameUI.button('Закрыть',()=>drawer.open=false,true);panel.append(close);for(const note of notes){const article=window.GameUI.el('article');article.append(window.GameUI.el('h2','',note.title),window.GameUI.el('p','',note.text));panel.append(article);}}};
})();

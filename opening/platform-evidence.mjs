export const signs=['Сова','Месяц','Ель','Колокол','Снежинка','Звезда'];
export const testimony=[
 'Отметка проводника. Билет Марша был действителен. Место оставалось свободным до отправления.',
 'Край колдографии. Юноша стоит спиной к вагону и смотрит на вход в зал ожидания.',
 'Лист из блокнота. «Если разминёмся, дождись меня у третьего вагона». Подпись на сгибе стёрлась.',
 'Запись дежурного. Перед гудком юноша спросил, успеет ли ещё кто-нибудь выйти из зала.',
 'Багажная ведомость. Чемодан остался возле скамьи. В поезд его не сдавали.',
 'Оборот снимка. После отправления Марш всё ещё смотрел в сторону входа.'
];
export const reasons=['Ждал того, с кем договорился встретиться','Его билет оказался недействителен','Искал сданный в багаж чемодан'];
function mix(values){const a=[...values];for(let i=a.length-1;i>0;i--){const j=crypto.getRandomValues(new Uint32Array(1))[0]%(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;}
export function archive() {
 const numbers=mix([127,248,316,459,582,694]), pieces=mix(testimony);
 return {phase:'seals',heard:[],seals:mix(signs.map((sign,i)=>({sign,number:numbers[i],piece:pieces[i],owner:null})))};
}
export function archiveView(a,id,host) {
 if(!a.seals.some(s=>'owner' in s))return legacyView(a,id,host);
 const mine=a.seals.filter(s=>s.owner===id);
 return {phase:a.phase,opened:a.seals.filter(s=>s.owner).length,heard:a.heard.length,
  ...(host?{seals:a.seals.map(({sign,number,owner})=>({sign,number,opened:!!owner}))}:
   {mySigns:mine.map(s=>s.sign),piece:mine.map(s=>s.piece),available:a.seals.filter(s=>!s.owner).map(s=>s.sign),confirmed:a.heard.includes(id)}),
  ...(a.phase==='answer'?{options:reasons}:{})};
}
// Rooms that reached the archive in the previous release already have distributed evidence.
function legacyView(a,id,host){
 return {phase:a.phase==='seals'?'discuss':a.phase,opened:a.seals.length,heard:a.heard.length,...(host?{seals:a.seals}:{piece:a.pieces[id]||[],mySigns:[],confirmed:a.heard.includes(id)}),...(a.phase==='answer'?{options:reasons}:{})};
}
export function archiveAction(a,id,ids,input) {
 const reject=m=>{throw Object.assign(Error(m),{status:409});};
 if(!a.seals.some(s=>'owner' in s)&&a.phase==='seals')a.phase='discuss';
 if(input.op==='open'&&a.phase==='seals'){
  const seal=a.seals.find(s=>String(s.number)===String(input.number).trim());
  if(!seal)reject('Такого номера на листе нет. Сверь номер со своей печатью.');
  if(seal.owner&&seal.owner!==id)reject('Эту печать уже открыл другой участник.');
  seal.owner=id;
  if(a.seals.every(s=>s.owner))a.phase='discuss';
 }else if(input.op==='heard'&&a.phase==='discuss'){
  if(!a.heard.includes(id))a.heard.push(id);
  if(a.heard.length===ids.length)a.phase='answer';
 }else if(input.op==='answer'&&a.phase==='answer'){
  if(input.answer!==0)reject('Сопоставьте билет с записью о встрече.');
  return true;
 }else reject('Архив уже перешёл к следующему шагу.');
 return false;
}

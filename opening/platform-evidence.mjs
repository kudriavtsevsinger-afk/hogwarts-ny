export const signs=['Сова','Месяц','Ель','Колокол','Снежинка','Звезда'];
// Physical box labels are stable. Narrative clues are shuffled per party.
const boxSigns={oleg:'Сова',sima:'Месяц',masha:'Ель',vanya:'Колокол',liza:'Снежинка',amina:'Звезда'};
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
export function archive(ids){
 const numbers=mix([127,248,316,459,582,694]), fragments=mix(testimony),owners=mix(ids);
 return {phase:'seals',opened:[],heard:[],seals:mix(ids.map((id,i)=>({sign:boxSigns[id],number:numbers[i]}))),pieces:Object.fromEntries(owners.map((id,i)=>[id,fragments.filter((_,k)=>k%ids.length===i)]))};
}
export function archiveView(a,id,host){
 return {phase:a.phase,opened:a.opened.length,heard:a.heard.length,...(host?{seals:a.seals}:{
 sign:boxSigns[id],piece:a.opened.includes(id)?a.pieces[id]:null,confirmed:a.heard.includes(id)}),...(a.phase==='answer'?{options:reasons}:{})};
}
export function archiveAction(a,id,ids,input){
 const reject=m=>{throw Object.assign(Error(m),{status:409});};
 if(input.op==='open'&&a.phase==='seals'){
 if(String(input.number).trim()!==String(a.seals.find(x=>x.sign===boxSigns[id]).number))reject('Посмотри номер рядом со своим знаком на телевизоре.');
 if(!a.opened.includes(id))a.opened.push(id);if(a.opened.length===ids.length)a.phase='discuss';
 }else if(input.op==='heard'&&a.phase==='discuss'){if(!a.heard.includes(id))a.heard.push(id);if(a.heard.length===ids.length)a.phase='answer';}
 else if(input.op==='answer'&&a.phase==='answer'){if(input.answer!==0)reject('Сопоставьте билет с записью о встрече.');return true;}
 else reject('Архив уже перешёл к следующему шагу.');return false;
}

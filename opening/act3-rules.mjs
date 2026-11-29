// Authoritative puzzle answers and future routes stay on the server.
export const ALPHABET='АБВГДЕЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ';
export const CIPHER='ЙИДФЧ Ж 23 41 ЦПЙССХГ Ю И',KEY='715294',ANSWER='ВЗЯТО В 23 41 ПОДПИСЬ Э Г';
export function decode(text,key=KEY){let i=0;return [...text].map(c=>ALPHABET.includes(c)?ALPHABET[(ALPHABET.indexOf(c)-Number(key[i++%key.length])+32)%32]:c).join('');}
export const normalize=s=>typeof s==='string'?s.toUpperCase().replace(/[\s\-–—.:,«»"']/g,''):'';
export const GUARDS=[{id:'filch',name:'Филч',cycle:['C1','B1','B2','B3','B4','C4']},{id:'norris',name:'Миссис Норрис',cycle:['C2','C1','D1','C1','D1','E1']},{id:'grey',name:'Серый Страж',cycle:['D3','D4','D3','E3','E4','D4']}];
export const positions=round=>GUARDS.map(g=>({id:g.id,name:g.name,cell:g.cycle[round%6]}));
export const DIRS={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0],stay:[0,0]};
export function move(cell,dir){const d=DIRS[dir];if(!d)return null;const x=cell.charCodeAt(0)-65+d[0],y=Number(cell[1])-1+d[1];return x<0||x>4||y<0||y>3?null:String.fromCharCode(65+x)+(y+1);}
export const PORTRAITS=[
 {id:'broom',name:'Кастор Брум',statements:['Он вошёл в 23:52.','На нём был зелёный шарф.','Он спрятал страницу в книгу на моей полке.']},
 {id:'vane',name:'Летиция Вейн',statements:['Он вошёл раньше, чем за четверть до полуночи.','На нём был зелёный шарф.','Он спрятал страницу в книгу на соседней полке.']},
 {id:'thorn',name:'Сайлас Торн',statements:['Он вошёл в 23:41.','На нём был зелёный шарф.','Он спрятал страницу в камин в конце зала.']}];
export const FALSE_CLAIM={broom:0,vane:2,thorn:2};
export const TESTIMONY={time:'23:41',scarf:'green',place:'broom'};
export const PAGE='ДВЕРЬ МЕЖГОДЬЯ\n\nОтворяется тем, кто не отпустил.\nЗатворяется теми, кто отпустил.\n\nТри удара — голос. Три удара — свет. Три удара — имя.\n\nНазови ушедшего по имени, и год пойдёт дальше.\nПромолчи — и год останется здесь.';
export const ABILITIES={
 'Смельчак':{id:'brave_stand',name:'Не отступать',desc:'Погасить один шум текущего обхода.'},
 'Мудрец':{id:'read_between',name:'Читать между строк',desc:'Отметить ложное утверждение выбранного портрета.'},
 'Стратег':{id:'spy_routes',name:'Расчёт маршрута',desc:'Увидеть всех стражей на два раунда вперёд.'},
 'Хранитель':{id:'care',name:'Забота',desc:'Добавить 20 секунд к текущему голосованию за ход.'},
 'Лидер':{id:'leader_word',name:'Слово старосты',desc:'При ничьей выбрать направление тележки.'},
 'Творец':{id:'maker_touch',name:'Находчивость',desc:'Открыть первые три буквы расшифровки.'}};
export function findings(r){const f=r.flags||{},notes=[];
 if(r.act1?.solved?.length===6||f.wordFound||r.phase==='act2'||['act3','act4','finale'].includes(r.phase))notes.push({title:'Сундук в башне',text:'Слово-ключ: ЗВЕЗДА'});
 if(f.herbSolved||r.act2?.index>15)notes.push({title:'Шкафчик Спраут',text:'Код: 715294'});
 if(f.cluesFound?.includes('scarf'))notes.push({title:'Отражение',text:'Зелёный шарф в поезде, огни платформы.'});
 if(f.registerSolved)notes.push({title:'Журнал выдачи',text:'Взято в 23:41. Подпись: Э. Г. Колонка посетителей.'});
 if(f.pageFound)notes.push({title:'Дверь Межгодья',text:PAGE});
 if(f.stationScent)notes.push({title:'След на странице',text:'Запах вокзального пара и угля.'});
 notes.push({title:'Полночь',text:'Удары: '+(f.strikes??(r.phase==='act1'?3:0))+' из 12'});return notes;
}

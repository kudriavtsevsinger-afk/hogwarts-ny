import json,re
from pathlib import Path
s=json.load(open(Path(__file__).with_name('story.json')));r=json.load(open(Path(__file__).with_name('rules.json')));out=[]
base={'Филч':'[ворчливо] [подозрительно]','Проводник':'[громко] [деловито]','Проводник · за кадром':'[громко] [деловито]','Смотритель':'[тепло] [неторопливо]','Продавщица':'[бодро] [доброжелательно]','Хагрид':'[радостно]','Макгонагалл':'[сдержанно] [строго]','Пивз':'[насмешливо]','Дамблдор':'[спокойно] [вдумчиво]','Профессор Спраут':'[заботливо]','Мадам Пинс':'[сухо] [вполголоса]','Кастор Брум':'[ворчливо]','Летиция Вейн':'[самоуверенно]','Сайлас Торн':'[сдержанно]','Шёпот':'[едва слышно] [печально]','Гость':'[тихо] [отстранённо]','Голос':'[спокойно] [холодно]','Корнелиус Вейн':'[холодно] [уверенно]','Зеркало':'[тихо] [загадочно]','Портрет':'[важно]','Гости':'[радостно] [хором]'}
def tags(x,act):
 id=x['id'];sp=x['speaker'];t=base.get(sp,'[естественно]')
 if id in ['conductor-filch','vendor-soap','voice-20','voice-30','voice-38','voice-39']:t='[с сухой иронией]'
 if id in ['voice-21']:t='[смущённо]'
 if id in ['voice-24']:t='[резко] [строго]'
 if id in ['voice-33','caretaker-friendship','vendor-share']:t='[искренне] [тепло]'
 if id in ['voice-34','voice-40']:t='[торжественно]'
 if id in ['voice-41']:t='[тихо] [озадаченно]'
 if id in ['voice-42','albus','door-2','snow-2']:t='[сдержанно] [тревожно]'
 if id in ['voice-43','mcgonagall-warning','end-mystery']:t='[серьёзно] [с тревогой]'
 if id in ['peeves-six']:t='[с досадой] [пытаясь отшутиться]'
 if id in ['peeves-ten','peeves-result-failed']:t='[обиженно]'
 if id=='peeves-result':t='[нехотя]'
 if id in ['sprout','pince-books','pince-page','station','train','express']:t='[обеспокоенно]'
 if id in ['herb-open','patrol-finish','chime-won','vendor-ready']:t='[с облегчением] [довольно]'
 if id in ['broom-wait','broom-gone']:t='[грустно] [тихо]'
 if act=='act4' and sp=='Проводник':t='[отстранённо] [словно повторяя воспоминание]'
 if act=='act4' and sp=='Продавщица':t='[растерянно]'
 if act=='act4' and sp=='Смотритель':t='[виновато] [сдерживая боль]'
 if id.startswith('farewell-') and sp=='Смотритель':t='[печально] [искренне]'
 if id.startswith(('feast-','toast-','personal-')):t='[тихо] [тепло]' if not id.startswith('toast-') else '[торжественно] [тепло]'
 if id=='laboratory-1':t='[язвительно]'
 if id in ['laboratory-6','stop-now-0']:t='[твёрдо]'
 if id=='stop-end-0':t='[растерянно] [глухо]'
 if id.startswith('deal-'):t='[убеждая] [тихо]'
 if id.startswith('intro-'):t=['[приветливо] [радостно]','[с любопытством]','[уверенно] [дружелюбно]','[сдержанно]'][int(id[-1])-1]
 if id.startswith('castle-question'):t='[удивлённо] [восхищённо]'
 return t

def add(x,act,condition='',number=None,status='Записать',note=''):
 assert x.get('text') and x.get('speaker')
 out.append({'number':number,'part':act,'id':x['id'],'speaker':x['speaker'],'text':x['text'],'tags':tags(x,act),'condition':condition or ('Ветка «'+x['branch']+'»' if x.get('branch') else 'Основная сцена'),'status':status,'note':note})
voiced={x['voiceNumber']:x for x in s['prologue'] if x.get('voiceNumber')}
for n in range(1,44):
 x=voiced.get(n) or {'id':'vendor-home-removed','speaker':'Продавщица','text':'Добро пожаловать домой.'}
 add(x,'prologue',number=n,status='Исключена из игры' if n==13 else 'Запись уже есть',note='Номер сохранён; не записывать и не подключать.' if n==13 else '')
for x in s['prologue']:
 if x.get('speaker') and x.get('text') and not x.get('voiceNumber') and not x['id'].startswith(('introduction-','castle-question')):
  add(x,'prologue',note='Текст интерактива; сейчас без отдельной записи.' if x.get('interactive') else '')
for id,name in s['cast'].items():
 for i,t in enumerate(s['introductions']):add({'id':f'intro-{id}-{i+1}','speaker':name,'text':t},'prologue',f'{name} выбрал вариант {i+1}')
 add({'id':'castle-question-'+id,'speaker':name,'text':'Смотрите… Это он?'},'prologue','Ваня, если участвует; иначе первый участник в составе. Записать шесть голосовых вариантов.')
for act in ['act1','act2','act3','ACT4','FINALE']:
 for x in s[act]:
  if x.get('speaker') and x.get('text'):add(x,act.lower())
extras=[
 ('act1','peeves-result-failed','Пивз','Вы безнадёжны! Записку только за монету, и не просите бесплатно!','Меньше 8 поимок'),
 ('act1','vendor-purchase','Продавщица','Вот, другое дело. Всё, что куплено, уже ваше, сдачи не будет.','Покупка одобрена'),
 ('act1','portrait-talk','Портрет','Ищете слово? Оно не спрятано. Оно просто длинное, а вы торопитесь.','Нажата кнопка разговора с первым портретом'),
 ('act2','pot-retry','Профессор Спраут','Остыл. Бывает. Заново, и на этот раз в нужной очерёдности.','Неудача у котла; сейчас текст сообщения'),
 ('act3','filch-shadows','Филч','Норрис, если это опять тени, я тебя на диету посажу.','Третий ход обхода'),
 ('act3','filch-caught','Филч','Ага! Я знал! Я всегда знал!','Тележка поймана'),
 ('act3','pince-rescue','Мадам Пинс','Ключ повторяется по кругу. Считайте только буквы; цифры и пробелы пропускайте.','10 минут без решения журнала'),
 ('finale','vane-rekindle','Корнелиус Вейн','Вы торопитесь. Это первая ошибка людей, которым не хватает времени.','Вейн вернул огонь'),
 ('finale','vane-wrong-order','Корнелиус Вейн','Нет, нет. Порядок важен. В этой работе порядок — это всё.','Неверный порядок горелок'),
 ('finale','vane-three-out','Корнелиус Вейн','Интересно. Вы работаете слаженно. Редкость.','Три горелки погашены'),
 ('finale','vane-good-answer','Корнелиус Вейн','Хорошая память. Идём дальше.','Верный ответ в Голосах'),
 ('finale','vane-wrong-answer','Корнелиус Вейн','Нет. Ты помнишь хуже, чем думаешь. Или не хочешь помнить.','Неверный ответ в Голосах'),
 ('finale','vane-two-mistakes','Корнелиус Вейн','Два шага. Ещё один — и мне хватит времени.','Две ошибки в Голосах'),
 ('finale','decision-dumbledore','Дамблдор','Я остановлю ритуал. Вам не нужно нести этот выбор одним.','Нет большинства'),
 ('finale','farewell-2-enter','Смотритель','Я сорок лет держал эту дверь. Сегодня вы выбрали за её порогом другую дорогу. Я всё ещё не знаю, сумею ли отпустить.','Ветка enter; замена farewell-2'),
 ('finale','farewell-5-enter','Смотритель','Вы произнесли его имя. Не в журнале, не в протоколе — вслух. Теперь я знаю, что его помню не только я.','Ветка enter; замена farewell-5')]
for act,id,sp,t,c in extras:add({'id':id,'speaker':sp,'text':t},act,c)
for p in r['a3']['PORTRAITS']:
 for i,t in enumerate(p['statements']):add({'id':f"testimony-{p['id']}-{i+1}",'speaker':p['name'],'text':t},'act3','Показание портрета; сейчас текст на карточке',note='Опциональная озвучка карточки; пока не подключена.')
for q in r['end']['QUESTIONS']:add({'id':f"voice-question-{q['id']+1}",'speaker':'Корнелиус Вейн','text':q['text']},'finale','Личный вопрос в Голосах',note='Опциональная озвучка личного вопроса; пока текст на телефоне.')
for i,(role,t) in enumerate(s['personal'].items()):add({'id':'personal-'+str(i+1),'speaker':'Дамблдор','text':t},'finale','Личное обращение к архетипу «'+role+'»')
add({'id':'bag-aside','speaker':'Калининградский пакет','text':'А можно я в этот раз просто для продуктов?'},'act4','После второго Риддикулуса',note='Тихая просьба. До записи используется голос устройства.')
out[-1]['tags']='[тихо] [с надеждой]'
# Keep the recording brief and in-game briefing text in lockstep.
import subprocess
module=(Path(__file__).resolve().parents[2]/'opening/briefings.mjs').as_uri()
rules=json.loads(subprocess.check_output(['node','--input-type=module','-e',f'import {{briefings}} from {json.dumps(module)};console.log(JSON.stringify(briefings))'],text=True))
for key,(number,title,text) in rules.items():
 add({'id':f'rules-{number}','speaker':'Диктор','text':text},key.split('/')[0],title,note='Общий экран перед игрой.')
 out[-1]['tags']='[ясно] [доброжелательно]'
n=44
for x in out:
 if x['number'] is None:x['number']=n;n+=1
 x['file']=str(x['number']).zfill(3)+'.wav'
 if x['part']=='act1' and x['id']=='peeves-six':x['condition']='6 поимок и более'
 if x['part']=='act1' and x['id']=='peeves-ten':x['condition']='10 поимок и более'
 if x['part']=='act1' and x['id']=='peeves-result':x['condition']='8 поимок и более'
 if x['part']=='finale' and x['id'] in ['farewell-2','farewell-5']:x['condition']='Ветка stop; при enter используется отдельная замена'
# Preserve every exact utterance. Delivery cues may sit inside without altering words.
for x in out:
 t=x['text']
 for needle,tag in [('Оказалось, мыло.','[пауза] [с иронией]'),('К ужину.','[с улыбкой]'),('Я сказала «если».','[строже]'),('Наконец.','[с облегчением]')]:
  if needle in t:t=t.replace(needle,tag+' '+needle)
 x['performance']=x['tags']+' '+t
assert len({x['number'] for x in out})==len(out)
assert sorted(x['number'] for x in out)==list(range(1,len(out)+1))
# Once a recording brief has been delivered, numbers are immutable.
manifest=Path(__file__).with_name('voice-lines.json')
if manifest.exists():
 old=json.loads(manifest.read_text())
 seen={(x['part'],x['id'],x['text']) for x in old}
 current={(x['part'],x['id'],x['text']) for x in out}
 for x in old:
  if (x['part'],x['id'],x['text']) not in current:
   x['status']='Исключена из игры'
   x['note']='Номер сохранён. Реплика больше не используется.'
 for x in out:
  k=(x['part'],x['id'],x['text'])
  if k not in seen:
   x['number']=len(old)+1;x['file']=f"{x['number']:03d}.wav";old.append(x);seen.add(k)
 out=old
Path(__file__).with_name('voice-lines.json').write_text(json.dumps(out,ensure_ascii=False,indent=2))
print('Numbered lines:',len(out),'new:',sum(x['status']=='Записать' for x in out))

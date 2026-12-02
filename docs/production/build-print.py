from pathlib import Path
exec(open(Path(__file__).with_name('build-docs.py')).read().split("intro=")[0])
import fitz, shutil
from reportlab.pdfgen import canvas
from reportlab.lib.utils import ImageReader
from PIL import Image
D=OUT/'print';D.mkdir(exist_ok=True)
W,H=A4
ink=colors.HexColor('#27392f');gold=colors.HexColor('#9c773d');paper=colors.HexColor('#f4eddb')
def page(c,kicker,title):
 c.setFillColor(paper);c.rect(0,0,W,H,fill=1,stroke=0);c.setStrokeColor(gold);c.setLineWidth(.7);c.rect(32,32,W-64,H-64);c.setFillColor(ink);c.setFont('Sans',9);c.drawString(50,H-57,kicker);c.setFont('Bold',24);c.drawString(50,H-104,title)
def para(c,text,x,y,width,size=13):
 st=ParagraphStyle('print',fontName='Body',fontSize=size,leading=size*1.6,textColor=ink);p=Paragraph(html.escape(text).replace('\n','<br/>'),st);_,h=p.wrap(width,H);p.drawOn(c,x,y-h);return y-h
# Use the exact production targets, preserving recognition artwork and order.
c=canvas.Canvas(str(D/'01-portraits-act1.pdf'),pagesize=A4)
for i in range(1,7):
 im=Image.open(R/f'avatar-static/opening/art/act1/painting-{i}.webp');c.drawImage(ImageReader(im),14,25,W-28,H-39,preserveAspectRatio=True,anchor='c');c.setFillColor(ink);c.setFont('Sans',9);c.drawCentredString(W/2,12,'КАРТИНА '+str(i));c.showPage()
c.save()
c=canvas.Canvas(str(D/'01-peeves-note.pdf'),pagesize=A4);page(c,'ЧАСОВАЯ БАШНЯ','Записка');para(c,rules['a1']['NOTE'],65,H-175,W-130,20);c.save()
c=canvas.Canvas(str(D/'00-player-tickets.pdf'),pagesize=A4)
cast=json.load(open(Path(__file__).with_name('story.json')))['cast']
for i,(id,name) in enumerate(cast.items()):
 if i%2==0:page(c,'ПРОЛОГ · ИМЕННЫЕ БИЛЕТЫ','Приглашение в путешествие')
 y=H-380-(i%2)*310;c.setFillColor(paper);c.setStrokeColor(gold);c.roundRect(48,y,W-96,240,9,fill=1,stroke=1)
 c.setFillColor(ink);c.setFont('Bold',23);c.drawCentredString(W/2,y+198,'Хогвартс-экспресс');c.setFont('Sans',11);c.drawCentredString(W/2,y+170,'ЛОНДОН — ХОГВАРТС  /  ПЛАТФОРМА 9¾');c.setFont('Bold',26);c.drawCentredString(W/2,y+115,name);c.setFont('Body',14);c.drawCentredString(W/2,y+75,'31 декабря 2026');c.setFont('Sans',10);c.drawCentredString(W/2,y+37,'Именной билет • Новогоднее приглашение')
 if i%2==1:c.showPage()
c.save()
def extract(src,pages,dest):
 a=fitz.open(src);b=fitz.open()
 for n in pages:b.insert_pdf(a,from_page=n-1,to_page=n-1)
 b.save(D/dest,garbage=4,deflate=True)
extract(R/'output/pdf/act2-print-kit.pdf',[2,3,4,5,*range(7,16)],'02-herbarium-and-book.pdf')
extract(R/'output/pdf/act2-print-kit.pdf',[6],'02-shelf-A3.pdf')
a=fitz.open(R/'output/pdf/act2-print-kit.pdf');b=fitz.open();src=a[5]
# Two A4 sheets at exact scale; together recreate the A3 landscape shelf.
for side in range(2):
 p=b.new_page(width=W,height=H);p.show_pdf_page(p.rect,a,5,clip=fitz.Rect(side*W,0,(side+1)*W,H))
b.save(D/'02-shelf-two-A4.pdf')
extract(R/'avatar-static/opening/print/act3-print-kit.pdf',range(1,7),'03-library.pdf')
extract(R/'avatar-static/opening/print/endgame-print-kit.pdf',range(1,8),'04-interyear.pdf')
c=canvas.Canvas(str(D/'05-archive.pdf'),pagesize=A4)
for i,x in enumerate(rules['end']['ARCHIVE']):
 page(c,'АРХИВ ХОГВАРТСА · ДОКУМЕНТ '+str(i+1),x['title']);y=para(c,x['text'],61,H-170,W-122,16);c.setFont('Sans',10);c.drawString(61,y-65,'ПОМЕТКА НА ПОЛЯХ');para(c,x['margin'],61,y-91,W-122,15);c.setStrokeColor(gold);c.circle(W-105,125,30);c.setFont('Bold',16);c.drawCentredString(W-105,119,'Х');c.showPage()
c.save()
# Recognition images delivered separately, exact bytes from current game.
rec=D/'letary-images';rec.mkdir(exist_ok=True)
for i in range(1,7):shutil.copyfile(R/f'avatar-static/opening/art/act1/painting-{i}.webp',rec/f'painting-{i}.webp')
order=['00-player-tickets.pdf','01-portraits-act1.pdf','01-peeves-note.pdf','02-herbarium-and-book.pdf','02-shelf-two-A4.pdf','03-library.pdf','04-interyear.pdf','05-archive.pdf'];b=fitz.open();spans=[]
for f in order:
 a=fitz.open(D/f);start=len(b)+1;b.insert_pdf(a);spans.append((f,start,len(b)))
b.save(D/'ALL-player-materials-A4.pdf',garbage=4,deflate=True)
guide=[P('Комплект рассчитан на 3–6 участников. В папке print находятся только игровые листы — страницы с ответами из старых комплектов убраны. Файл 02-all-game-answers и эту памятку держать отдельно. Всё печатается односторонне, 100%, без подгонки; билет Межгодья собирается из отдельно напечатанных сторон.'),P('Быстрая печать','h'),P(f'ALL-player-materials-A4.pdf — {len(b)} страниц A4, один экземпляр. В него включены шесть именных билетов; ненужные билеты можно не вырезать. Полка уже разделена на два листа A4. Альтернатива — печатать отдельные файлы и заменить два листа полки одним 02-shelf-A3.pdf.'),table([['Файл','Страницы общего PDF']]+[[f,f'{start}–{end}'] for f,start,end in spans],[360,143]),P('Бумага и сборка','h'),P('Для картин и карточек — матовая бумага 160–220 г/м², для книг и записок — 80–120 г/м². Глянцевая плёнка даёт блики при распознавании картин. Книгу и архив можно положить в папки, но шесть листов правил котла должны выниматься для раздачи. Полку из двух A4 склеить по центральному стыку; масштаб не уменьшать.'),P('Пролог','h'),P('Вырезать именные билеты присутствующих. Во время проверки каждый фотографирует свой билет. QR-код на билете не требуется: вход в комнату идёт через QR-код на телевизоре. Если у тебя уже есть оформленные билеты, новые можно не печатать.'),P('Акт I','h'),P('Шесть портретов развесить в комнате. Нумерация в PDF соответствует текущей игре и ссылкам ниже. В Letary заменить изображения распознавания на файлы painting-1.webp … painting-6.webp из letary-images. Картину можно искать по описанию, но распознавание должно быть привязано к правильной ссылке. Записка Пивза необязательна как физический предмет — игра показывает её на экране после получения.'),table([['№','Ссылка Letary']]+[[i+1,x[0]] for i,x in enumerate(rules['a1']['PAINTINGS'])],[28,475]),P('Акт II','h'),P('В файле 02-herbarium-and-book: стр. 1 — каталог, 2 — шесть карточек растений, 3–4 — восемь записок, 5 — обложка книги, 6 — порядок чтения котла, 7–12 — шесть отдельных листов правил, 13 — общая памятка. На игровых страницах может сохраняться старая печатная нумерация; здесь указаны позиции страниц в новом PDF.'),P('Каталог, растения, перемешанные записки и полку положить на общий стол. Записку с колпаком Пивза не подписывать как ложную. Листы книги 1–6 раздать по кругу в порядке участников: для троих — 1/4, 2/5, 3/6; для четверых — 1/5, 2/6, 3, 4; для пятерых — 1/6, 2, 3, 4, 5; для шестерых — по одному. На телефонах листов нет, только ингредиенты. Общие правила и памятка остаются на столе.'),P('Акт III','h'),P('03-library: стр. 1 — журнал, 2–4 — показания трёх портретов, 5 — портрет Брума, 6 — вырванная страница. Под портретом Брума поставить четыре настоящие книги. Во вторую слева вложить страницу в конверте и оставить ленточку-закладку. Не выдавать конверт до решения показаний. Журнал и показания выдаются на своих этапах.'),P('Акт IV','h'),P('04-interyear: стр. 1–2 — две стороны одного билета, 3 — конверт и ярлык Т. М., 4 — указатели, 5 — расписание, 6 — газета, 7 — фотография. Вырезать обе стороны билета по прямоугольнику 180 × 80 мм. Склеить чистыми сторонами внутрь, совместив верх и края. Разрезать по четырём зигзагам на лице, получив пять частей; номера снаружи удалить.'),table([['Часть','Куда спрятать'],['1','В чемодан или коробку с ярлыком Т. М.'],['2','Под сиденье стула или скамьи'],['3','В отдельную пустую корзину у обозначенной колонны'],['4','За расписание в рамке или прозрачном файле'],['5','В карман пальто на вешалке']],[45,458]),P('В чемодан также положить фотографию и конверт «На память». Имена на фото не подписывать. Полное имя раскрывает игра. Места поиска подготовить заранее, держать свободными и безопасными.'),P('Финал','h'),P('05-archive содержит шесть архивных документов из самой игры, с пометками для ритуала. Выдать на этапе «След», по кругу между участниками: 1/4, 2/5, 3/6 для троих и аналогично листам котла. Пометки описывают взаимную защиту и патронусов; старые пометки с порядком горелок больше не используются. Эти листы — физическое дополнение; те же документы уже доступны на телефонах.'),P('Непечатный реквизит','h'),P('Телевизор или монитор с браузером и звуком; телефон каждого участника с камерой; зарядки; четыре книги; конверт и ленточка; небольшой чемодан или коробка; стул; чистая корзина; рамка или файл для расписания; пальто; ножницы, клей, скотч. Физические замки, котлы и монеты не обязательны: их состояние ведёт игра.'),P('Контроль перед гостями','h'),P('Проверить каждую из шести картин через соответствующий Letary. На разных телефонах проверить вход, фотографирование билета и сохранение комнаты после возврата из камеры. Олег управляет переходами и техническим выбором актов со своего телефона. На общем экране включить звук. Не открывать ответы, эту памятку и озвучку на телевизоре при гостях.')]
pdf('04-print-guide.pdf','Печать и подготовка реквизита',guide)
(OUT/'README.txt').write_text('ХОГВАРТС — ПРОИЗВОДСТВЕННЫЙ КОМПЛЕКТ\n\n01-voice-lines.pdf / .txt — все пронумерованные реплики с уникальными номерами и эмоциями.\n01-voice-index.csv — таблица номеров и ID сцен.\n02-all-game-answers.pdf — ответы и алгоритмы; только организатору.\n03-audio-to-upload.pdf — что уже есть и что дозаписать.\n04-print-guide.pdf — подготовка и раскладка реквизита.\nprint/ALL-player-materials-A4.pdf — весь игровой реквизит без ответов.\nprint/ — отдельные комплекты, альтернативная полка A3 и исходные изображения Letary.\n\nНе выдавать игрокам первые четыре документа. PDF с игровыми материалами печатать 100%, односторонне.\n',encoding='utf-8')
print('Player pages:',len(b));print(spans)

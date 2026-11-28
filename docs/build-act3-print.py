"""Act III physical props. Run from any directory; keeps organizer spoilers separate.
Requires reportlab, Pillow, pymupdf and the generated Act III portrait assets.
"""
from pathlib import Path
import math
from io import BytesIO
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import A4
from reportlab.lib.colors import HexColor
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import Paragraph
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.utils import ImageReader
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
ART = ROOT / 'avatar-static/opening/art/act3'
OUT = ROOT / 'avatar-static/opening/print/act3-print-kit.pdf'
OUT.parent.mkdir(parents=True, exist_ok=True)
ALPHABET='АБВГДЕЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ'
CIPHER='ЙИДФЧ Ж 23 41 ЦПЙССХГ Ю И'
KEY=[7,1,5,2,9,4]
def decipher():
    out=[];i=0
    for char in CIPHER:
        if char in ALPHABET:
            out.append(ALPHABET[(ALPHABET.index(char)-KEY[i%6])%32]);i+=1
        else:out.append(char)
    return ''.join(out)
assert len(ALPHABET)==32 and decipher()=='ВЗЯТО В 23 41 ПОДПИСЬ Э Г'

for name, filename in [('Body','NotoSerif-Regular.ttf'),('Italic','NotoSerif-Italic.ttf'),('Bold','NotoSerif-Bold.ttf'),('Sans','NotoSans-Regular.ttf')]:
    pdfmetrics.registerFont(TTFont(name, '/usr/share/fonts/truetype/noto/' + filename))
pdfmetrics.registerFont(TTFont('Title', str(ROOT/'avatar-static/opening/fonts/headings.ttf')))
mm=72/25.4
W,H=A4
paper=HexColor('#f5efdf'); ink=HexColor('#202b34'); gold=HexColor('#9c7b42'); muted=HexColor('#6f7069'); ice=HexColor('#b9cbd1')
c=canvas.Canvas(str(OUT), pagesize=A4, pageCompression=1)
c.setTitle('Хогвартс. Тайна последней полуночи — Акт III. Печатный комплект')
c.setAuthor('Хогвартс. Тайна последней полуночи')
page=0

def text(s,x,y,size=12,font='Body',color=ink):
    c.setFillColor(color);c.setFont(font,size);c.drawString(x,y,s)
def center(s,y,size=22,font='Title',color=ink):
    c.setFillColor(color);c.setFont(font,size);c.drawCentredString(W/2,y,s)
def para(s,x,y,width,size=14,font='Body',color=ink,align=0):
    p=Paragraph(s,ParagraphStyle('p',fontName=font,fontSize=size,leading=size*1.5,textColor=color,alignment=align))
    _,h=p.wrap(width,H);p.drawOn(c,x,y-h);return y-h

def ornament(y):
    c.setStrokeColor(gold);c.setLineWidth(.65)
    c.line(43*mm,y,95*mm,y);c.line(115*mm,y,167*mm,y)
    p=c.beginPath();p.moveTo(W/2,y+4*mm);p.lineTo(W/2+3*mm,y);p.lineTo(W/2,y-4*mm);p.lineTo(W/2-3*mm,y);p.close();c.drawPath(p)
    c.circle(W/2-7*mm,y,1*mm);c.circle(W/2+7*mm,y,1*mm)

def new(label='ЗАПРЕТНЫЙ РАЗДЕЛ',organizer=False,footer=True):
    global page
    if page:c.showPage()
    page+=1
    c.setFillColor(paper);c.rect(0,0,W,H,stroke=0,fill=1)
    c.setStrokeColor(gold);c.setLineWidth(.75);c.rect(13*mm,13*mm,W-26*mm,H-26*mm)
    c.setLineWidth(.25);c.rect(15*mm,15*mm,W-30*mm,H-30*mm)
    # Restrained geometric corner ornaments: printable without relying on generated text.
    for x in [19*mm,W-19*mm]:
        for y in [19*mm,H-19*mm]:
            c.circle(x,y,1.5*mm,stroke=1,fill=0)
    if organizer:
        c.setFillColor(ink);c.rect(15*mm,H-36*mm,W-30*mm,21*mm,stroke=0,fill=1)
        text('ТОЛЬКО ДЛЯ ПОДГОТОВКИ · НЕ ВЫДАВАТЬ ИГРОКАМ',22*mm,H-28*mm,9,'Sans',paper)
    else:
        text('БИБЛИОТЕКА ХОГВАРТСА',23*mm,H-27*mm,9,'Sans',muted)
    if footer:
        text(label,23*mm,22*mm,8,'Sans',muted)
        c.setFont('Sans',8);c.drawRightString(W-23*mm,22*mm,str(page))

def image(name,x,y,w,h):
    # A same-name PNG may be supplied for high-resolution printing, otherwise WebP.
    p=next((ART/(name+ext) for ext in ['.png','.webp'] if (ART/(name+ext)).exists()),None)
    if p is None:raise FileNotFoundError('Missing portrait: '+name)
    im=Image.open(p).convert('RGB')
    encoded=BytesIO();im.save(encoded,format='JPEG',quality=94,subsampling=0,optimize=True);encoded.seek(0)
    c.drawImage(ImageReader(encoded),x,y,w,h,preserveAspectRatio=True,anchor='c')

new('ЖУРНАЛ ВЫДАЧИ · ПОСЛЕДНЯЯ ЗАПИСЬ')
center('Журнал выдачи',H-47*mm,32)
center('КНИГИ ОГРАНИЧЕННОГО ДОСТУПА',H-61*mm,10,'Sans',muted)
ornament(H-71*mm)
text('Последняя строка',25*mm,H-91*mm,12,'Italic',muted)
c.setStrokeColor(gold);c.setLineWidth(.8);c.rect(24*mm,H-135*mm,W-48*mm,32*mm)
center('ЙИДФЧ Ж 23 41 ЦПЙССХГ Ю И',H-122*mm,19,'Bold')
y=H-158*mm
text('Правило чтения',25*mm,y,18,'Bold');y-=9*mm
y=para('Каждую букву сдвиньте <b>назад по алфавиту</b> на соответствующую цифру ключа. Дойдя до «А», продолжайте с «Я».',25*mm,y,W-50*mm,13)-6*mm
y=para('Цифры ключа повторяются по кругу. Цифры и пробелы в строке не шифруются: проходя их, <b>не переходите к следующей цифре ключа</b>.',25*mm,y,W-50*mm,13)-9*mm
text('Алфавит без Ё · 32 буквы',25*mm,y,11,'Sans',muted);y-=8*mm
center('А Б В Г Д Е Ж З И Й К Л М Н О П',y,13,'Bold');y-=8*mm
center('Р С Т У Ф Х Ц Ч Ш Щ Ъ Ы Ь Э Ю Я',y,13,'Bold')

portraits=[
 ('broom','Кастор Брум','Старый архивариус', ['Он вошёл в 23:52.','На нём был зелёный шарф.','Он спрятал страницу в книгу на моей полке.']),
 ('vane','Летиция Вейн','Хранительница светских историй', ['Он вошёл раньше, чем за четверть до полуночи.','На нём был зелёный шарф.','Он спрятал страницу в книгу на соседней полке.']),
 ('thorn','Сайлас Торн','Молодой волшебник', ['Он вошёл в 23:41.','На нём был зелёный шарф.','Он спрятал страницу в камин в конце зала.'])
]
for name,title,subtitle,claims in portraits:
    new('ПОКАЗАНИЯ ПОРТРЕТА')
    center(title,H-46*mm,29)
    para('У каждого портрета ровно одно утверждение<br/>из трёх — ложное.',26*mm,H-56*mm,W-52*mm,12,'Bold',align=1)
    image(name,W/2-40*mm,122*mm,80*mm,99*mm)
    ornament(116*mm)
    y=105*mm
    for n,claim in enumerate(claims,1):
        text(str(n),25*mm,y-5*mm,13,'Sans',gold)
        y=para('«'+claim+'»',36*mm,y,W-63*mm,15,'Body')-7*mm

new('КАСТОР БРУМ · ЛИЧНАЯ КОЛЛЕКЦИЯ')
center('Кастор Брум',H-44*mm,29)
image('broom',23*mm,43*mm,W-46*mm,201*mm)
ornament(35*mm)

# The recovered page is a standalone prop, without print-pack instructions or answers.
new(footer=False)
center('Дверь Межгодья',H-57*mm,33)
ornament(H-71*mm)
page_groups=[
 ('Отворяется тем, кто не отпустил.<br/>Затворяется теми, кто отпустил.',H-94*mm,18,'Body'),
 ('Три удара — голос.<br/>Три удара — свет.<br/>Три удара — имя.',H-142*mm,18,'Italic'),
 ('Назови ушедшего по имени,<br/>и год пойдёт дальше.<br/><br/>Промолчи — и год останется здесь.',H-205*mm,18,'Body')
]
for s,y,sz,font in page_groups:para(s,28*mm,y,W-56*mm,sz,font,align=1)

new('ПАМЯТКА ОРГАНИЗАТОРА',True)
center('До прихода гостей',H-54*mm,30)
y=H-73*mm
for title,body in [
 ('Что напечатать','Страницы 1–6 — игровой реквизит. Страницы 7–8 оставь у себя: в них ответы. Все страницы A4, односторонняя печать, масштаб 100%. Для карточек и портрета подойдёт матовая бумага 160–220 г/м²; для страницы из книги — обычная бумага.'),
 ('Журнал выдачи','Страницу 1 положи на стол как раскрытый журнал. До начала активности 3.1 держи её закрытой. Ключ не напечатан намеренно: игроки берут его из журнала находок на телефоне после теплицы.'),
 ('Показания','Страницы 2–4 разложи рядом только перед активностью 3.2. Три карточки остаются у команды одновременно. Не выдавай решение и не подсказывай, какая фраза ложная.'),
 ('Полка и конверт','Закрепи портрет со страницы 5 над полкой. Поставь под ним четыре книги. Во вторую книгу слева вложи конверт со страницей 6. Из этой книги должна выступать ленточка-закладка. Используй обычную полку, не раму портрета.'),
 ('Когда нашли страницу','Игроки достают конверт сами. После находки продолжается сцена со страницей. Не выкладывай её раньше: её содержание — сюжетная развязка акта.')]:
    text(title,24*mm,y,16,'Bold');y=para(body,24*mm,y-7*mm,W-48*mm,11.5)-10*mm

new('ОТВЕТЫ · ХРАНИТЬ ОТДЕЛЬНО ОТ РЕКВИЗИТА',True)
center('Ключ к проверке',H-54*mm,30)
y=H-75*mm
for title,body in [
 ('Журнал выдачи','Ключ: <b>715294</b>.<br/>Расшифровка: <b>ВЗЯТО В 23 41 ПОДПИСЬ Э Г</b>.<br/>Ключ применяется только к буквам по кругу. Пример начала: Й - 7 = В; И - 1 = З; Д - 5 = Я.'),
 ('Единственное решение портретов','<b>23:41 · зелёный шарф · полка Кастора Брума.</b><br/>Брум ошибается во времени. Вейн ошибается в полке. Торн ошибается в месте: страница не в камине. Каждая оставшаяся пара утверждений истинна.'),
 ('Награды','Формуляр без подсказок: +1 монета. Обход: до +3 монет. Портреты с первой проверки: +2, со второй и далее: +1. Максимум за акт: +6. Подсказки и способности учитывает сервер; вручную монеты не прибавляй.'),
 ('Предметы','Свеча: 4 монеты. Пергамент-невидимка: 2. «Тик-так»: 2. Лупа: 3. Купленный предмет остаётся в инвентаре до использования; одной покупки лупы хватает на одно раскрытие.'),
 ('Выбор без правильного ответа','Показать журнал Макгонагалл или промолчать — два допустимых решения. Не направляй команду к одному из них. Выбор сохраняется для продолжения; он не меняет найденную страницу.')]:
    text(title,24*mm,y,16,'Bold');y=para(body,24*mm,y-7*mm,W-48*mm,11.5)-11*mm
c.save()
print(OUT)
print('Pages:',page)

if __name__=='__main__':
    import fitz
    doc=fitz.open(OUT)
    assert len(doc)==8
    player_text='\n'.join(doc[i].get_text() for i in range(6))
    assert '715294' not in player_text and 'ВЗЯТО В 23 41 ПОДПИСЬ Э Г' not in player_text
    assert CIPHER in doc[0].get_text()
    review=ROOT/'output/act3-print-review';review.mkdir(parents=True,exist_ok=True)
    pictures=[]
    for i,p in enumerate(doc):
        target=review/f'page-{i+1}.png'
        p.get_pixmap(matrix=fitz.Matrix(1,1)).save(str(target))
        im=Image.open(target).convert('RGB');im.thumbnail((298,421));pictures.append(im)
    contact=Image.new('RGB',(4*318,math.ceil(len(pictures)/4)*445),'#aaa')
    for i,im in enumerate(pictures):contact.paste(im,(i%4*318+10,i//4*445+10))
    contact.save(review/'contact.jpg')

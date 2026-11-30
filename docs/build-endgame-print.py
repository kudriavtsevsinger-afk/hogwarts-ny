"""A4 physical props for Act IV. Ticket front/back are exactly aligned.
Run from any directory. Requires reportlab, Pillow, pymupdf and Noto fonts.
"""
from pathlib import Path
from io import BytesIO
import math
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import A4
from reportlab.lib.colors import HexColor, Color
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import Paragraph
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.utils import ImageReader
from PIL import Image

ROOT=Path(__file__).resolve().parents[1]
ART=ROOT/'avatar-static/opening/art/endgame'
OUT=ROOT/'avatar-static/opening/print/endgame-print-kit.pdf'
OUT.parent.mkdir(parents=True,exist_ok=True)
for name,file in [('Body','NotoSerif-Regular.ttf'),('Bold','NotoSerif-Bold.ttf'),('Italic','NotoSerif-Italic.ttf'),('Sans','NotoSans-Regular.ttf')]:
    pdfmetrics.registerFont(TTFont(name,'/usr/share/fonts/truetype/noto/'+file))
pdfmetrics.registerFont(TTFont('Title',str(ROOT/'avatar-static/opening/fonts/headings.ttf')))
mm=72/25.4
W,H=A4
PAPER=HexColor('#f5efdf');INK=HexColor('#202b34');GOLD=HexColor('#96713d');MUTED=HexColor('#6f7069');NAVY=HexColor('#172b3a')
c=canvas.Canvas(str(OUT),pagesize=A4,pageCompression=1)
c.setTitle('Хогвартс. Тайна последней полуночи — Межгодье. Печатный реквизит')
c.setAuthor('Хогвартс. Тайна последней полуночи')
page=0
PHOTO=next((ART/('photo'+ext) for ext in ['.png','.webp'] if (ART/('photo'+ext)).exists()),None)
PLAYER_PAGES=7 if PHOTO else 6

def text(s,x,y,size=12,font='Body',color=INK):
    c.setFillColor(color);c.setFont(font,size);c.drawString(x,y,s)
def center(s,y,size=25,font='Title',color=INK,x=W/2):
    c.setFillColor(color);c.setFont(font,size);c.drawCentredString(x,y,s)
def para(s,x,y,width,size=12,font='Body',color=INK,align=0):
    p=Paragraph(s,ParagraphStyle('p',fontName=font,fontSize=size,leading=size*1.5,textColor=color,alignment=align))
    _,h=p.wrap(width,H);assert y-h>=18*mm,(page,s,y-h)
    p.drawOn(c,x,y-h);return y-h

def rule(y,x=24*mm,w=W-48*mm):
    c.setStrokeColor(GOLD);c.setLineWidth(.6);c.line(x,y,x+w,y)
def diamond(x,y,r=3*mm):
    p=c.beginPath();p.moveTo(x,y+r);p.lineTo(x+r,y);p.lineTo(x,y-r);p.lineTo(x-r,y);p.close();c.drawPath(p,stroke=1,fill=0)
def ornament(y):
    rule(y,35*mm,60*mm);rule(y,115*mm,60*mm);diamond(W/2,y)
def new(title,organizer=False):
    global page
    if page:c.showPage()
    page+=1;c.setFillColor(PAPER);c.rect(0,0,W,H,stroke=0,fill=1)
    c.setStrokeColor(GOLD);c.setLineWidth(.65);c.rect(12*mm,12*mm,W-24*mm,H-24*mm)
    c.setLineWidth(.25);c.rect(14*mm,14*mm,W-28*mm,H-28*mm)
    if organizer:
        c.setFillColor(NAVY);c.rect(14*mm,H-35*mm,W-28*mm,21*mm,stroke=0,fill=1)
        center('ТОЛЬКО ДЛЯ ПОДГОТОВКИ · НЕ ВЫДАВАТЬ ИГРОКАМ',H-27*mm,9,'Sans',PAPER)
    else:text('ХОГВАРТС · ТАЙНА ПОСЛЕДНЕЙ ПОЛУНОЧИ',22*mm,H-26*mm,8,'Sans',MUTED)
    text(title,22*mm,21*mm,8,'Sans',MUTED)
    c.setFont('Sans',8);c.drawRightString(W-22*mm,21*mm,str(page))

def image(path,x,y,w,h):
    im=Image.open(path).convert('RGB');bio=BytesIO();im.save(bio,format='JPEG',quality=94,subsampling=0);bio.seek(0)
    c.drawImage(ImageReader(bio),x,y,w,h,preserveAspectRatio=True,anchor='c')

# Exact same contour on both pages; invariant under long-edge duplex reflection.
TX,TY,TW,TH=15*mm,108.5*mm,180*mm,80*mm
assert abs(TX-(W-(TX+TW)))<1e-6
assert abs(TY-(H-(TY+TH)))<1e-6
# Five pieces, with distinctive zigzags. Cut both glued sheets together from the front.
CUTS=[]
for k in range(1,5):
    bx=TX+k*TW/5
    points=[(bx,TY),(bx+(-1)**k*3*mm,TY+16*mm),(bx-(-1)**k*4*mm,TY+30*mm),(bx+(-1)**k*2*mm,TY+48*mm),(bx-(-1)**k*3*mm,TY+65*mm),(bx,TY+TH)]
    CUTS.append(points)
assert all(TX<px<TX+TW and TY<=py<=TY+TH for cut in CUTS for px,py in cut)
assert all(max(x for x,y in CUTS[i])<min(x for x,y in CUTS[i+1]) for i in range(3))

def ticket(reverse=False):
    c.setFillColor(HexColor('#e6d7b5'));c.rect(TX,TY,TW,TH,stroke=0,fill=1)
    c.setStrokeColor(INK);c.setLineWidth(.8);c.rect(TX,TY,TW,TH,stroke=1,fill=0)
    c.setStrokeColor(GOLD);c.setLineWidth(.6);c.rect(TX+4*mm,TY+4*mm,TW-8*mm,TH-8*mm)
    c.setLineWidth(.25);c.rect(TX+5.5*mm,TY+5.5*mm,TW-11*mm,TH-11*mm)
    for x in [TX+10*mm,TX+TW-10*mm]:
        for y in [TY+10*mm,TY+TH-10*mm]:diamond(x,y,1.7*mm)
    if reverse:
        center('НЕ ОТПУСКАЙ',TY+TH/2-5*mm,35,'Italic')
        rule(TY+22*mm,TX+25*mm,TW-50*mm)
        center('На память',TY+12*mm,11,'Italic',MUTED)
    else:
        center('Хогвартс-экспресс',TY+TH-18*mm,29)
        center('ЛОНДОН · ХОГВАРТС',TY+TH-29*mm,10,'Sans',MUTED)
        rule(TY+TH-34*mm,TX+14*mm,TW-28*mm)
        center('МАРШ Т.',TY+28*mm,43,'Bold')
        center('31 ДЕКАБРЯ     ·     ПЛАТФОРМА 9¾',TY+13*mm,10,'Sans')
        c.setStrokeColor(HexColor('#796b57'));c.setLineWidth(.55);c.setDash(2,2)
        for pts in CUTS:
            p=c.beginPath();p.moveTo(*pts[0])
            for pt in pts[1:]:p.lineTo(*pt)
            c.drawPath(p)
        c.setDash()

for reverse in [False,True]:
    new('БИЛЕТ · ОБОРОТНАЯ СТОРОНА' if reverse else 'БИЛЕТ · ЛИЦЕВАЯ СТОРОНА')
    center('Билет из чемодана',H-48*mm,31)
    center('ОБОРОТ' if reverse else 'ЛИЦО',H-61*mm,10,'Sans',GOLD)
    ticket(reverse)
    if not reverse:
        for i in range(5):center(str(i+1),TY+TH+5*mm,9,'Sans',MUTED,TX+(i+.5)*TW/5)
    y=90*mm
    y=para('Печатать страницы 1 и 2 <b>в масштабе 100%</b>. Вырезать оба прямоугольника по внешнему контуру. Совместить края и склеить чистыми сторонами внутрь.',24*mm,y,W-48*mm,11.5)-6*mm
    para('Затем разрезать обе стороны вместе по четырём пунктирным линиям <b>на лицевой стороне</b>. Получится пять двусторонних фрагментов. Номера над билетом в реквизит не входят.',24*mm,y,W-48*mm,11.5)

# Foldable envelope body 120×65; optional trunk monogram.
new('КОНВЕРТ И ЯРЛЫК ЧЕМОДАНА')
center('На память',H-48*mm,31)
x,y,bw,bh=45*mm,146*mm,120*mm,65*mm
pts=[(x,y),(x-21*mm,y+10*mm),(x-21*mm,y+bh-10*mm),(x,y+bh),(x+12*mm,y+bh+34*mm),(x+bw-12*mm,y+bh+34*mm),(x+bw,y+bh),(x+bw+21*mm,y+bh-10*mm),(x+bw+21*mm,y+10*mm),(x+bw,y),(x+bw-12*mm,y-34*mm),(x+12*mm,y-34*mm)]
c.setFillColor(HexColor('#e6d7b5'));c.setStrokeColor(INK);c.setLineWidth(.7)
p=c.beginPath();p.moveTo(*pts[0])
for pt in pts[1:]:p.lineTo(*pt)
p.close();c.drawPath(p,stroke=1,fill=1)
c.setDash(3,3);c.setStrokeColor(GOLD);c.rect(x,y,bw,bh,stroke=1,fill=0);c.setDash()
center('На память',y+bh/2-4*mm,26,'Italic')
c.setStrokeColor(GOLD);diamond(W/2,y+bh/2+14*mm)
para('Вырежи по внешнему контуру. Согни клапаны по пунктиру. Боковые и нижний клапаны склей; верхний оставь открытым.',25*mm,98*mm,W-50*mm,11.5)
c.setStrokeColor(GOLD);c.setFillColor(HexColor('#e6d7b5'));c.roundRect(70*mm,41*mm,70*mm,30*mm,3*mm,stroke=1,fill=1)
center('Т. М.',51*mm,27,'Bold')

# Simple diegetic signs attach to the corresponding household objects.
new('ОРИЕНТИРЫ НА ПЛАТФОРМЕ')
center('Платформа',H-48*mm,31)
center('9¾',H-59*mm,12,'Sans',GOLD)
for top,label,small in [(233,'Скамья','ОЖИДАНИЕ ПОЕЗДА'),(182,'Урна у колонны','ПЛАТФОРМА 9¾'),(131,'Расписание','ХОГВАРТС-ЭКСПРЕСС'),(80,'Гардероб','ПАЛЬТО НА КРЮЧКЕ')]:
    xx,yy,ww,hh=24*mm,(top-40)*mm,162*mm,40*mm
    c.setFillColor(NAVY);c.setStrokeColor(GOLD);c.setLineWidth(.8);c.rect(xx,yy,ww,hh,stroke=1,fill=1)
    c.setLineWidth(.3);c.rect(xx+2*mm,yy+2*mm,ww-4*mm,hh-4*mm,stroke=1,fill=0)
    center(label,yy+19*mm,27,'Title',PAPER);center(small,yy+9*mm,8,'Sans',HexColor('#d1b882'))

new('РАСПИСАНИЕ · РЕКВИЗИТ ПЛАТФОРМЫ')
center('Расписание',H-54*mm,42)
center('ПЛАТФОРМА 9¾',H-70*mm,12,'Sans',GOLD)
ornament(H-85*mm)
center('Хогвартс-экспресс',H-112*mm,33)
center('ЛОНДОН',H-135*mm,20,'Bold')
center('ХОГВАРТС',H-151*mm,20,'Bold')
rule(H-169*mm)
center('До отправления',H-192*mm,17,'Body')
center('ПЯТЬ МИНУТ',H-211*mm,28,'Bold')
para('Просим пассажиров занять свои места.',27*mm,H-233*mm,W-54*mm,13,'Italic',align=1)

new('ВЕЧЕРНИЙ ЛИСТОК ПЛАТФОРМЫ')
center('31 ДЕКАБРЯ',H-54*mm,39,'Bold')
center('ВЕЧЕРНИЙ ЛИСТОК ПЛАТФОРМЫ',H-67*mm,9,'Sans',MUTED)
rule(H-76*mm)
center('Поезд ждёт',H-96*mm,30,'Bold')
center('ДО ОТПРАВЛЕНИЯ ПЯТЬ МИНУТ',H-109*mm,11,'Sans',GOLD)
platform=ART/'platform.webp'
if platform.exists():image(platform,24*mm,H-199*mm,W-48*mm,78*mm)
else:
    c.setStrokeColor(GOLD);c.setLineWidth(.8);c.rect(24*mm,H-199*mm,W-48*mm,78*mm)
    center('9¾',H-168*mm,70,'Bold',GOLD)
para('Хогвартс-экспресс готов к отправлению. Пассажирам следует занять свои места и держать билеты при себе.',26*mm,H-214*mm,W-52*mm,14,'Body',align=1)
ornament(38*mm)

if PHOTO:
    new('ФОТОГРАФИЯ ИЗ ЧЕМОДАНА')
    center('На память',H-49*mm,30,'Italic')
    c.setFillColor(HexColor('#e7decd'));c.setStrokeColor(GOLD);c.setLineWidth(.7);c.rect(23*mm,77*mm,W-46*mm,130*mm,stroke=1,fill=1)
    image(PHOTO,29*mm,94*mm,W-58*mm,(W-58*mm)*2/3)
    center('На память',84*mm,14,'Italic',MUTED)

new('ПАМЯТКА ОРГАНИЗАТОРА',True)
center('Подготовь Межгодье',H-53*mm,30)
y=H-71*mm
for title,body in [
 ('Печать','A4, масштаб 100%, без «вписать в страницу». Страницы 1–2 — две стороны билета. Основной способ: напечатать их односторонне, вырезать по внешней рамке, склеить чистыми сторонами и разрезать обе вместе по лицевым линиям. Либо напечатать 1–2 двусторонне с переворотом <b>по длинному краю</b>: контуры расположены точно по центру листа.'),
 ('Проверь совмещение','Размер билета после вырезания — <b>180 × 80 мм</b>. До разрезания проверь на просвет, что внешние края совпали. Не выбирай масштаб «подогнать»: он меняет размер и положение. Номера 1–5 над билетом отрезаются.'),
 ('Разложи пять частей','Считай фрагменты слева направо по лицевой стороне: <b>1</b> — в чемодан или коробку; <b>2</b> — под скамью (можно под стул); <b>3</b> — в подготовленную пустую урну или корзину; <b>4</b> — за лист расписания; <b>5</b> — в карман пальто на крючке.'),
 ('Оформи комнату','Страница 3 — конверт «На память» и ярлык «Т. М.» для чемодана. Страница 4 — четыре указателя: вырежи и прикрепи к соответствующим предметам. Страница 5 — расписание. Страница 6 — газета: положи её на скамью.'),
 ('Что остаётся у тебя',('Страница 7 — старая фотография: вырежи по наружной рамке и положи в чемодан рядом с конвертом и фрагментом 1. ' if PHOTO else '')+f'Эту страницу ({PLAYER_PAGES+1}) игрокам не выдавай. До сцены поиска билет не показывай собранным.'),
 ('Что команда должна собрать','Лицевая сторона: <b>МАРШ Т.</b> Оборотная: <b>НЕ ОТПУСКАЙ</b>. Полное имя раскрывается в игре после находки. Не подписывай его на фотографии, конверте или указателях.')]:
    text(title,24*mm,y,14,'Bold');y=para(body,24*mm,y-6*mm,W-48*mm,10.2)-7*mm
c.save()
print(OUT);print('Pages:',page,'Player pages:',PLAYER_PAGES)

if __name__=='__main__':
    import fitz
    doc=fitz.open(OUT);assert len(doc)==PLAYER_PAGES+1
    txt='\n'.join(p.get_text() for p in doc[:PLAYER_PAGES])
    assert 'ТОБИАС' not in txt.upper()
    assert 'МАРШ Т.' in doc[0].get_text() and 'НЕ ОТПУСКАЙ' in doc[1].get_text()
    assert '1986' not in txt and '1988' not in txt
    review=ROOT/'output/endgame-print-review';review.mkdir(parents=True,exist_ok=True)
    ims=[]
    for i,p in enumerate(doc):
        dest=review/f'page-{i+1}.png';p.get_pixmap(matrix=fitz.Matrix(1.1,1.1)).save(str(dest))
        im=Image.open(dest).convert('RGB');im.thumbnail((298,421));ims.append(im)
    contact=Image.new('RGB',(4*318,math.ceil(len(ims)/4)*445),'#aaa')
    for i,im in enumerate(ims):contact.paste(im,(i%4*318+10,i//4*445+10))
    contact.save(review/'contact.jpg')

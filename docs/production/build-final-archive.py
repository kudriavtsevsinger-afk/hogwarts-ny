"""Print the six current archive documents, including updated Patronus notes."""
from pathlib import Path
import json,html
from reportlab.pdfgen import canvas
from reportlab.platypus import Paragraph
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
R=Path(__file__).resolve().parents[2]
for name,file in [('Text','NotoSerif-Regular.ttf'),('Label','NotoSans-Regular.ttf')]:
 pdfmetrics.registerFont(TTFont(name,'/usr/share/fonts/truetype/noto/'+file))
pdfmetrics.registerFont(TTFont('Heading',str(R/'avatar-static/opening/fonts/headings.ttf')))
docs=json.loads(Path(__file__).with_name('rules.json').read_text())['end']['ARCHIVE']
out=R/'avatar-static/opening/print/finale-archive.pdf';out.parent.mkdir(parents=True,exist_ok=True)
c=canvas.Canvas(str(out),pagesize=A4);c.setTitle('Архив Хогвартса · финал');w,h=A4
ink=colors.HexColor('#253e39');gold=colors.HexColor('#a07f45')
def text(value,y,size=16):
 p=Paragraph(html.escape(value),ParagraphStyle('p',fontName='Text',fontSize=size,leading=size*1.65,textColor=ink))
 _,height=p.wrap(w-126,h);p.drawOn(c,63,y-height);return y-height
for i,d in enumerate(docs):
 c.setFillColor(colors.HexColor('#f6f0df'));c.rect(0,0,w,h,fill=1,stroke=0)
 c.setStrokeColor(gold);c.setLineWidth(.65);c.rect(30,30,w-60,h-60);c.rect(36,36,w-72,h-72)
 c.setFont('Label',9);c.setFillColor(gold);c.drawString(63,h-78,'ХОГВАРТС / ЗАКРЫТЫЙ АРХИВ');c.drawRightString(w-63,h-78,f'ДОКУМЕНТ {i+1:02}')
 c.setFont('Heading',30);c.setFillColor(ink);c.drawString(63,h-133,d['title'])
 c.setStrokeColor(gold);c.line(63,h-158,w-63,h-158)
 y=text(d['text'],h-195)
 c.setFont('Label',9);c.setFillColor(gold);c.drawString(63,min(y-70,350),'ПОМЕТКА НА ПОЛЯХ')
 text(d['margin'],min(y-95,325),14)
 c.setStrokeColor(gold);c.circle(w-105,123,30);c.circle(w-105,123,25);c.setFont('Heading',24);c.setFillColor(ink);c.drawCentredString(w-105,115,'Х')
 c.setFont('Label',8);c.setFillColor(gold);c.drawString(63,66,'БИБЛИОТЕКА ХОГВАРТСА');c.showPage()
c.save();print(out)

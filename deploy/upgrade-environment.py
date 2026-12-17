from PIL import Image, ImageDraw
from pathlib import Path
import random,math
root=Path(__file__).resolve().parents[1]/'public/assets'
r=random.Random(150)
im=Image.open(root/'day-rc14.png').convert('RGB')
for x,y,w,palette in [(70,70,170,['#693738','#9a5142','#b66a4e','#cd805a']),(380,55,200,['#393149','#59466b','#765985','#94769f']),(700,75,170,['#713926','#974e2b','#b16338','#c47946']),(75,510,165,['#5b3431','#7d4538','#985a41','#b17052']),(700,510,165,['#2d414d','#3a5360','#4e6971','#667f80'])]:
 mask=Image.new('L',im.size);m=ImageDraw.Draw(mask);mid=x+w//2
 m.polygon([(x-7,y+40),(mid,y-17),(x+w+7,y+40)],fill=255)
 m.rectangle((mid-21,y+10,mid+21,y+42),fill=0);m.rectangle((x+w-42,y-20,x+w-17,y+25),fill=0)
 if w==200:m.ellipse((mid-17,75,mid+17,109),fill=0)
 layer=im.copy();q=ImageDraw.Draw(layer);q.rectangle((x-8,y-18,x+w+8,y+42),fill=palette[0])
 for row,yy in enumerate(range(y-17,y+42,7)):
  for xx in range(x-15+(row%2)*6,x+w+15,12):
   col=r.choice(palette[1:]);q.rectangle((xx+1,yy,xx+10,yy+4),fill=col);q.line((xx+2,yy,xx+9,yy),fill=palette[3]);q.line((xx+1,yy+5,xx+10,yy+5),fill=palette[0])
 im.paste(layer,(0,0),mask)
p=im.load()
for yy in range(720):
 for xx in range(960):
  a,b,c=p[xx,yy]
  if b>a*1.08 and b>c*1.12:
   t=math.sin(xx/91)*math.cos(yy/77)*5;p[xx,yy]=(max(0,min(255,int(a*.93+t))),max(0,min(255,int(b*1.06+t))),int(c*.89))
  elif (320<=xx<640 or 255<=yy<425) and a>b>c and 15<a-c<72 and a>110:
   p[xx,yy]=(min(255,a+7),min(255,b+4),min(255,c+1))
d=ImageDraw.Draw(im)
for cx,cy in [(377,325),(570,325),(377,380),(570,380)]:
 d.polygon([(cx,cy-8),(cx+13,cy),(cx,cy+8),(cx-13,cy)],fill='#817364',outline='#655949');d.polygon([(cx,cy-5),(cx+8,cy),(cx,cy+5),(cx-8,cy)],fill='#cbb58d')
im.save(root/'day.png',optimize=True)
night=Image.blend(im,Image.new('RGB',im.size,(20,35,65)),168/255);p=night.load()
for cx,cy in [(300,235),(660,235),(300,445),(660,445),(415,215),(545,215)]:
 for yy in range(cy-62,cy+62):
  for xx in range(cx-62,cx+62):
   alpha=max(0,1-math.hypot(xx-cx,yy-cy)/62)**1.6*.58
   if alpha:p[xx,yy]=tuple(round(a*(1-alpha)+b*alpha) for a,b in zip(p[xx,yy],(255,194,112)))
night.save(root/'night.png',optimize=True)

"""Deterministic ground detail pass; preserves all obstacle geometry."""
from PIL import Image, ImageDraw
from pathlib import Path
import random, math
root=Path(__file__).resolve().parents[1]/'public/assets'
im=Image.open(root/'day.png').convert('RGB'); r=random.Random(2801)
p=im.load()
# Work on grass pixels only, away from existing structures and paths.
for y in range(720):
 for x in range(960):
  a,b,c=p[x,y]
  if b>a*1.12 and b>c*1.15 and 45<b<150:
   wave=5*math.sin(x/23+y/41)+4*math.cos(y/29-x/61)
   p[x,y]=(max(0,min(255,round(a+wave))),max(0,min(255,round(b+wave))),max(0,min(255,round(c+wave*.6))))
d=ImageDraw.Draw(im)
# Low-profile flowers and grass tufts, no new solid obstacles.
for _ in range(2200):
 x=r.randrange(5,955);y=r.randrange(5,715)
 if not (x<310 or x>650) or 245<y<435:continue
 if not all((lambda q:q[1]>q[0]*1.12 and q[1]>q[2]*1.15 and 55<q[1]<130)(p[x+dx,y+dy]) for dx,dy in [(0,0),(-3,0),(3,0),(0,-3),(0,3)]):continue
 if r.random()<.2:
  d.line((x,y+2,x,y-2),fill='#345f35');d.rectangle((x-1,y-3,x+1,y-2),fill=r.choice(['#e1c58b','#d6a3a1','#bcb8e2','#e4dba9']))
 else:
  d.line((x-2,y-2,x,y+1,x+2,y-3),fill=r.choice(['#648b48','#72994f','#315e3c']))
# Reuse previous day/night color relationship so lamp highlights remain aligned.
old=Image.open(root/'day.png').convert('RGB');night=Image.open(root/'night.png').convert('RGB')
np=night.load();op=old.load()
for y in range(720):
 for x in range(960):
  if p[x,y]!=op[x,y]:np[x,y]=tuple(max(0,min(255,round(n+(a-b)*.42))) for n,a,b in zip(np[x,y],p[x,y],op[x,y]))
im.save(root/'day.png',optimize=True);night.save(root/'night.png',optimize=True)

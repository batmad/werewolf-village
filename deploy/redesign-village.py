"""RC30: material palette zoning and masonry plaza; no obstacle changes.
Run on RC29 assets in source directory, output into a separate destination.
"""
from PIL import Image
from pathlib import Path
import argparse, math
p=argparse.ArgumentParser();p.add_argument('source',type=Path);p.add_argument('destination',type=Path);a=p.parse_args();a.destination.mkdir(parents=True,exist_ok=True)
day=Image.open(a.source/'day.png').convert('RGB'); night=Image.open(a.source/'night.png').convert('RGB'); out=day.copy(); nout=night.copy()
# Treat only stone paving colors, retaining objects, outlines, and furniture.
for y in range(720):
 for x in range(960):
  r,g,b=day.getpixel((x,y)); c=(r,g,b)
  road=(320<=x<640 or 255<=y<425)
  stone=road and 105<=r<=225 and 85<=g<=205 and 65<=b<=185 and 7<=r-g<=37 and 5<=g-b<=32
  if stone:
   # Distinguish the square, north-south avenue and east-west lanes.
   if 320<=x<640 and 255<=y<425:
    edge=min(x-320,639-x,y-255,424-y)
    if edge<10 or 13<=edge<17: delta=(-23,-25,-25)
    else:
     # Broad sandstone bands, not individual noise pixels.
     band=(int((x+y)/43)%2); delta=(7+band*4,5+band*3,-1)
   elif 320<=x<640:
    edge=min(x-320,639-x); delta=(-20,-18,-13) if edge<9 else (-5,-7,-3)
   else:
    edge=min(y-255,424-y);delta=(-18,-20,-17) if edge<9 else (-13,-20,-25)
   # Exclude the hall, fountain and adjacent benches and lamps.
   if (360<=x<=600 and 30<=y<=244) or (410<=x<=532 and 300<=y<=402) or any(abs(x-u)<34 and abs(y-v)<20 for u,v in [(370,275),(590,275),(370,417),(590,417),(370,380),(590,380)]):delta=(0,0,0)
  else:
   delta=(0,0,0)
   # Distinct plaster colors by building; constrain to existing warm wall pixels.
   for bx,by,w,h,d in [(70,70,170,125,(8,13,12)),(380,55,200,145,(9,10,14)),(700,75,170,125,(9,-3,-10)),(75,510,165,130,(-5,9,7)),(700,510,165,130,(-10,5,18))]:
    if bx+7<=x<bx+w-7 and by+49<=y<by+h-14 and 125<=r<=220 and 78<=g<=175 and 40<=b<=125 and r-g>=25 and g-b>=17:
     # Keep illuminated windows and door centers unchanged.
     if not (by+h-50<=y and (bx+18<=x<=bx+42 or bx+w-41<=x<=bx+w-17 or abs(x-(bx+w/2))<16)):
      delta=d
    
  if delta!=(0,0,0):
   new=tuple(max(0,min(255,k+d)) for k,d in zip(c,delta));out.putpixel((x,y),new)
   nout.putpixel((x,y),tuple(max(0,min(255,round(k+d*.40))) for k,d in zip(night.getpixel((x,y)),delta)))
out.save(a.destination/'day.png',optimize=True);nout.save(a.destination/'night.png',optimize=True)

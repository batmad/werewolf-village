"""Original layered hall art; coordinates match public/interior.js. No external assets."""
from pathlib import Path
import random
r=random.Random(29)
parts=['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400" shape-rendering="crispEdges">']
def rect(x,y,w,h,c,extra=''): parts.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{c}" {extra}/>')
def path(d,c,extra=''): parts.append(f'<path d="{d}" fill="{c}" {extra}/>')
rect(0,0,640,400,'#211d22');rect(16,16,608,140,'#4c4a4d');rect(16,156,608,228,'#73543c')
# individually colored masonry and timber floor
for y in range(24,145,16):
 for x in range(24-(y//16%2)*18,616,36):
  a=max(24,x);b=min(x+34,616)
  if b>a:
   rect(a,y,b-a,14,r.choice(['#555359','#5e595b','#625b58','#514d50']));rect(a,y,b-a,2,'#766e65');rect(a,y+12,b-a,2,'#39363c')
for y in range(156,384,12):
 for x in range(16-(y//12%3)*26,624,78):
  a=max(x,16);b=min(x+77,624)
  if b<=a:continue
  rect(a,y,b-a,11,r.choice(['#765238','#80583d','#865e40','#705039','#906548']));rect(a,y,b-a,1,'#ae8257');rect(a,y+10,b-a,1,'#4b352a')
  if b-a>22:
   for _ in range(3):
    xx=r.randrange(a+3,b-12);rect(xx,y+r.randrange(3,9),r.randrange(3,10),1,r.choice(['#6b4934','#a4774d']))
# beams and cornice
for x in [16,151,245,386,478,608]:
 rect(x,16,13,140,'#3a2826');rect(x+2,17,4,137,'#87583a');rect(x+10,17,3,137,'#241f24')
for y in [16,140]:
 rect(16,y,608,12,'#382824');rect(16,y,608,3,'#a4774f');rect(16,y+9,608,3,'#211d22')
# windows with leaded glass, no collision change (wall only)
for x in [170,416]:
 rect(x,39,54,91,'#302a2c');path(f'M{x+5} 124V65L{x+27} 43 {x+49} 65V124Z','#b28c5b');path(f'M{x+10} 119V67L{x+27} 50 {x+44} 67V119Z','#3c5964');rect(x+25,62,4,57,'#af956a');rect(x+10,84,34,4,'#af956a');rect(x+10,102,34,3,'#af956a');rect(x-3,128,60,5,'#ae8663')
# banners, stitched borders
for x in [64,520]:
 rect(x-4,29,64,6,'#be9860');path(f'M{x} 35H{x+56}V107L{x+28} 128 {x} 107Z','#332529');path(f'M{x+4} 37H{x+52}V105L{x+28} 122 {x+4} 105Z','#733d40');path(f'M{x+8} 41H{x+48}V101L{x+28} 116 {x+8} 101Z','none','stroke="#b58353" stroke-width="2"');path(f'M{x+28} 49L{x+43} 72 {x+28} 100 {x+13} 72Z','#e1b56b');path(f'M{x+28} 57L{x+36} 72 {x+28} 89 {x+20} 72Z','#78453c')
# hearth with layered stone blocks and embers
rect(259,52,122,96,'#30272b');rect(263,56,114,90,'#756b62');rect(279,70,82,73,'#241f26');rect(287,79,66,62,'#17181d')
for y in range(60,139,12):
 for x in [265,361]:
  rect(x,y,14,10,r.choice(['#8a7c6d','#9b8b75','#776f65']));rect(x,y,14,2,'#b4a38a')
rect(251,49,138,10,'#433431');rect(251,49,138,3,'#c3a187');rect(253,59,134,4,'#211d22');rect(270,142,100,6,'#a0917e')
path('M292 139L288 119 302 123 309 93 321 115 334 101 347 139Z','#bf5738');path('M302 139L301 125 315 111 320 128 333 116 341 139Z','#ed9548');path('M312 139L320 123 330 139Z','#ffe0a0')
for _ in range(16):rect(r.randrange(291,350),r.randrange(131,141),2,2,r.choice(['#f5a44f','#7b3e31','#f8d78b']))
# rug: extends beneath existing collision geometry; edge remains walkable
rect(154,174,332,172,'#37292a');rect(158,178,324,164,'#8c4945');rect(163,183,314,154,'#b78b5e');rect(168,188,304,144,'#65353d');rect(177,197,286,126,'#78454a')
for x in range(166,477,14):
 for y in [183,333]:path(f'M{x} {y}l4 -3 4 3 -4 3Z','#edc47b')
for y in range(198,325,14):
 for x in [168,464]:path(f'M{x} {y}l4 -3 4 3 -4 3Z','#d4aa71')
# existing bench and table extents
for x,y,w,h in [(194,177,252,24),(194,319,252,24),(160,216,24,84),(456,216,24,84)]:
 rect(x,y,w,h,'#342724');rect(x+3,y+2,w-6,h-5,'#855b3c');rect(x+3,y+2,w-6,3,'#c19361');rect(x+4,y+h-6,w-8,2,'#4b3127')
 for xx in range(x+8,x+w-5,22):rect(xx,y+5,2,2,'#d3a976')
rect(190,208,260,112,'#332624');rect(194,204,252,104,'#5c3829');rect(198,208,244,96,'#a37345')
for y in range(210,303,14):
 rect(198,y,244,12,r.choice(['#9a6940','#a67547','#ad7c4c']));rect(198,y+11,244,1,'#6e492e');rect(200,y+1,240,1,'#c28e58')
 for _ in range(10):rect(r.randrange(200,430),y+r.randrange(3,10),r.randrange(3,10),1,'#8b5d3b')
rect(194,204,252,3,'#d0a16a');rect(194,305,252,4,'#402b25')
# open ledger, ink, cups, plates
path('M288 234L317 237 321 235 351 231V275L321 280 317 278 288 275Z','#684630');path('M291 232L317 235V275L291 272Z','#e4c89b');path('M321 235L348 229V272L321 276Z','#f1d5a3');rect(317,235,4,40,'#af9065')
for y in [242,248,254,260,266]:
 rect(295,y,17,1,'#8f704f');rect(325,y-2,17,1,'#9a7853')
for x in [235,395]:
 rect(x,266,20,14,'#6e665c');rect(x+2,268,16,10,'#c4b79a');rect(x+5,270,10,6,'#92795c');rect(x+26,263,8,13,'#6a4c37');rect(x+27,263,6,3,'#c18b58')
for x in [223,417]:
 rect(x-5,245,12,5,'#74553b');rect(x-2,226,6,19,'#e7c995');rect(x,225,1,4,'#442e2b');path(f'M{x-3} 224L{x} 214 {x+3} 224Z','#f4af51');rect(x,219,1,4,'#fff0b4')
# side chests: exact original collision footprints
for x,y,w,h in [(33,191,72,37),(535,191,72,37),(40,275,55,63),(545,275,55,63)]:
 rect(x,y,w,h,'#302526');rect(x+3,y+2,w-6,h-6,'#765039');rect(x+4,y+3,w-8,4,'#b68153');rect(x+4,y+13,w-8,3,'#392a27')
 for xx in [x+8,x+w-11]:rect(xx,y+2,4,h-6,'#ae8b5d')
 rect(x+w//2-5,y+15,10,9,'#c19b64');rect(x+w//2-1,y+18,2,4,'#47342b')
# wall torches and doorway
for x in [138,502]:
 rect(x-4,68,8,24,'#57402d');rect(x-6,65,12,5,'#ae895d');path(f'M{x-6} 65L{x-2} 51 {x+1} 57 {x+4} 48 {x+6} 65Z','#df873e');path(f'M{x-2} 64L{x} 55 {x+2} 64Z','#ffe5a3')
rect(287,350,66,34,'#342a29');rect(289,350,62,3,'#ae895b');rect(289,382,62,3,'#ae895b');rect(289,354,3,28,'#ae895b');rect(348,354,3,28,'#ae895b');path('M304 368H336L320 378Z','#bf9765')
# RC46.87: engraved heraldry, leaded window diamonds and brass table inlay.
for x in [170,416]:
 for y in [72,92,112]:
  path(f'M{x+11} {y}L{x+27} {y-8} {x+43} {y} {x+27} {y+8}Z','none','stroke="#c0a572" stroke-width="1"')
for x in [64,520]:
 path(f'M{x+14} 77L{x+19} 60 {x+27} 68 {x+37} 60 {x+42} 77 {x+28} 93Z','#302a2d','stroke="#e1b56b" stroke-width="1"')
 rect(x+22,76,3,2,'#ffe0a0');rect(x+32,76,3,2,'#ffe0a0')
for x in range(205,440,12):
 for y in [211,300]:path(f'M{x} {y}l3 -2 3 2 -3 2Z','#d4ab69')
# Inlays and markings stay on existing non-walkable furniture or floor surfaces.
# gentle localized light overlay; no role-dependent visuals
parts.append('<defs><radialGradient id="warm"><stop offset="0" stop-color="#ffc474" stop-opacity=".20"/><stop offset="1" stop-color="#ffc474" stop-opacity="0"/></radialGradient></defs>')
for x,y,rx,ry in [(320,122,124,104),(138,65,65,72),(502,65,65,72),(223,225,64,48),(417,225,64,48)]:parts.append(f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" fill="url(#warm)" shape-rendering="auto"/>')
parts.append('</svg>');out=Path(__file__).resolve().parents[1]/'public/assets/hall-interior.svg';out.write_text(''.join(parts))

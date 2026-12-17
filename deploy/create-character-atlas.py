from PIL import Image, ImageDraw, ImageColor
from pathlib import Path
coats=['#4b78a8','#b54f3f','#8461a7','#b18b43','#347e69','#ae577c','#657d98','#987049']; hairs=['#57362b','#30252d','#bb803b','#6c452e','#292c32','#8e433b','#b7ac9a','#62452f']
def shade(c,n): return tuple(max(0,min(255,int(v*n))) for v in ImageColor.getrgb(c))
def sprite(s,d,f):
 im=Image.new('RGBA',(48,72)); a=ImageDraw.Draw(im); edge='#28232b'; skin='#e3ac81'; light='#f9d2a7'; coat=coats[s]; hair=hairs[s]; bob=[0,-1,0,-1][f]; stride=[0,3,0,-3][f]
 def r(x,y,w,h,c): a.rectangle((x,y+bob,x+w-1,y+bob+h-1),fill=c)
 def p(points,c): a.polygon([(x,y+bob) for x,y in points],fill=c)
 for x,k in [(14,stride),(25,-stride)]:
  r(x,52+k,10,12-k-bob,edge);r(x+2,53+k,6,7-k-bob,'#535369');r(x-1,61-bob,12,5,'#342b2b');r(x,62-bob,8,2,'#795945')
 p([(15,30),(33,30),(39,37),(37,49),(35,55),(13,55),(10,49),(9,37)],edge)
 p([(15,32),(32,32),(35,40),(34,53),(14,53),(12,40)],coat)
 p([(15,33),(20,33),(19,52),(14,52),(13,40)],shade(coat,1.25));p([(30,34),(33,34),(34,51),(28,53)],shade(coat,.66))
 for x,k in [(8,stride//2),(35,-stride//2)]:
  r(x,36+k,6,14,edge);r(x+1,37+k,4,9,coat);r(x+1,45+k,4,4,skin);r(x+2,45+k,2,2,light)
 if d!=3:
  p([(17,32),(24,38),(30,32),(27,44),(21,44)],'#dfd2ac');r(23,38,2,11,'#54403c');r(15,48,18,4,'#47352e');r(22,48,5,4,'#d9b56d');r(23,49,3,2,'#604631');r(17,41,4,1,'#e5c485')
 else: r(23,33,2,18,shade(coat,.7));r(15,48,18,3,'#493a32')
 p([(13,3),(33,3),(39,8),(42,17),(40,26),(34,31),(14,31),(8,26),(6,17),(9,8)],edge)
 p([(12,12),(36,12),(39,21),(35,28),(29,31),(19,31),(12,27),(9,20)],'#ad725b')
 p([(13,12),(35,12),(36,23),(31,28),(17,28),(12,24),(11,17)],skin);p([(14,13),(30,13),(32,18),(30,23),(16,22),(13,18)],light)
 r(7,18,5,6,skin);r(36,18,5,6,'#ad725b')
 p([(13,4),(31,4),(38,9),(40,16),(35,19),(32,13),(26,16),(22,11),(17,17),(11,20),(8,15),(10,8)],hair)
 p([(13,6),(23,5),(20,9),(14,10),(11,15),(10,12)],shade(hair,1.35));p([(25,5),(31,6),(36,10),(35,13),(30,10),(26,10)],shade(hair,1.22))
 if d==3:
  p([(12,9),(35,9),(39,18),(35,28),(14,28),(9,19)],hair);p([(13,10),(20,9),(18,23),(13,25),(11,17)],shade(hair,1.25));p([(30,13),(36,14),(35,26),(28,28)],shade(hair,.7))
 elif d==0:
  for x in (15,28): r(x,19,5,6,edge);r(x+1,20,3,4,'#554e56');r(x+1,19,2,2,'#fff5dc');r(x-1,25,5,1,'#cd8b79')
  r(22,26,4,1,'#995d54')
 else:
  left=d==1;x=13 if left else 30;p(([(27,11),(38,12),(39,23),(34,29),(28,26)] if left else [(10,12),(21,11),(20,26),(14,29),(9,23)]),hair);r(x,19,5,6,edge);r(x+1,19,2,2,'#fff5dc');r(9 if left else 37,23,3,3,skin);r(13 if left else 32,27,3,1,'#995d54')
 if s in (2,7): p([(8,8),(14,1),(33,1),(39,8),(42,10),(6,10)],'#523c31');r(13,3,21,3,'#907052');r(7,9,34,3,'#caab6b');r(29,7,5,4,'#dcca96')
 elif s==4: p([(8,18),(7,8),(13,2),(34,2),(41,8),(40,22),(35,16),(34,8),(15,8),(12,16)],'#285547');r(15,3,19,2,'#73ab83')
 elif s==5: r(34,7,3,9,'#f2c774');r(31,9,9,3,'#f2c774');r(34,9,3,3,'#e9a1b5')
 elif s==6: r(13,11,22,2,'#a5b8cb');r(22,10,4,4,'#e9d49e')
 # Directional footwear: side-facing toes and rear heel highlights.
 if d in (1,2):
  for x in (14,25):
   toe=x-3 if d==1 else x+8
   r(toe,63-bob,5,3,'#342b2b');r(toe,63-bob,4,1,'#795945')
 elif d==3:
  for x in (14,25): r(x+2,64-bob,6,1,'#a17c5a')
 # Costume-specific silhouettes and directional details, independent of secret roles.
 if s in (1,4,7):
  # Mantle, visible behind shoulders with a contrasting hem.
  p([(12,32),(8,37),(6,51),(11,56),(15,50),(16,34)],edge)
  p([(12,35),(10,39),(8,50),(11,53),(13,48)],shade(coat,.72))
  p([(34,32),(40,37),(42,51),(37,56),(33,50),(32,34)],edge)
  p([(35,35),(38,39),(40,50),(37,53),(35,48)],shade(coat,.83))
 if s in (0,3,6):
  # Leather shoulder guards and stitched cuffs.
  for x in (10,32):
   r(x,34,7,5,'#49372e');r(x+1,34,5,2,'#b58b62');r(x+2,38,3,1,'#d4b082')
 if s in (2,5):
  # Long side locks, distinct from short-haired silhouettes.
  for x in (8,36):
   r(x,22,5,11,edge);r(x+1,23,3,8,hair);r(x+1,24,1,5,shade(hair,1.35))
 if d==3:
  if s in (1,4,7):
   p([(15,32),(33,32),(35,48),(30,54),(18,54),(13,48)],shade(coat,.72))
   r(23,34,2,17,shade(coat,1.15));r(18,52,12,1,'#c5a36d')
  else:
   r(17,38,14,10,'#4b3830');r(18,39,12,7,'#936b47');r(19,40,10,2,'#c29a67');r(23,44,2,3,'#d7b879')
 else:
  if s in (0,3,6):
   r(16,43,4,4,'#604331');r(17,43,2,2,'#d2a66c')
  if s in (1,4,7):
   r(22,33,4,3,'#d7bb78');r(23,34,2,1,'#fff1ba')
 # Distinct textile patterns, stitching and fasteners for all eight cosmetics.
 # Draw only on torso interior; preserve cell size, silhouette and anchor.
 trim=['#a7c7dc','#e2ab83','#c6afd9','#e7cf91','#9bc5a3','#e6b0c4','#bacbd8','#d9ad79'][s]
 if d==3:
  for y in (36,40,44):
   r(16,y,2,1,trim);r(30,y,2,1,trim)
  if s in (1,4,7):
   p([(20,40),(24,37),(28,40),(24,44)],trim);r(23,40,2,2,shade(coat,.7))
 else:
  for y in (36,39,42):
   r(14,y,1,2,trim);r(33,y,1,2,trim)
  if s in (2,5):
   for x in (18,28): r(x,45,2,1,trim)
  elif s in (0,3,6):
   r(28,44,3,3,trim);r(29,45,1,1,'#49372e')
  else:
   r(19,46,10,1,trim)
 return im
atlas=Image.new('RGBA',(768,576))
for s in range(8):
 for d in range(4):
  for f in range(4): atlas.paste(sprite(s,d,f),((d*4+f)*48,s*72))
atlas.save(Path(__file__).resolve().parents[1]/'public/assets/characters.png',optimize=True)

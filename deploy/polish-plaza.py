"""Deterministic decorative paving inlay; no geometry or collision changes."""
from pathlib import Path
from PIL import Image, ImageDraw
import sys
src,dst=map(Path,sys.argv[1:3]); assert src.resolve()!=dst.resolve()
dst.mkdir(parents=True,exist_ok=True)
for phase in ('day','night'):
    im=Image.open(src/f'{phase}.png').convert('RGB'); assert im.size==(960,720)
    layer=Image.new('RGBA',im.size); d=ImageDraw.Draw(layer)
    # Flat stone inlays on unobstructed plaza paving, not new obstacles.
    gold=(212,181,124,185) if phase=='day' else (138,130,110,170)
    dark=(77,65,52,165) if phase=='day' else (34,40,55,175)
    for x,y in [(480,475),(480,575),(380,475),(580,475),(380,575),(580,575)]:
        d.polygon([(x,y-8),(x+12,y),(x,y+8),(x-12,y)],fill=dark)
        d.line([(x,y-6),(x+9,y),(x,y+6),(x-9,y),(x,y-6)],fill=gold,width=2)
        d.point((x,y),fill=gold)
    Image.alpha_composite(im.convert('RGBA'),layer).convert('RGB').save(dst/f'{phase}.png',optimize=True)

"""Bake window lighting into unmodified RC45.35 raster assets."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
import sys
src,dst=map(Path,sys.argv[1:3])
assert src.resolve()!=dst.resolve(), 'Use separate input and output directories'
dst.mkdir(parents=True,exist_ok=True)
windows=[(92,148),(207,148),(401,151),(549,151),(722,153),(837,153),(97,593),(207,593),(722,593),(837,593)]
for phase in ('day','night'):
    im=Image.open(src/f'{phase}.png').convert('RGB')
    assert im.size==(960,720)
    if phase=='night':
        mask=Image.new('L',im.size); m=ImageDraw.Draw(mask)
        for x,y in windows: m.rectangle((x-4,y-4,x+15,y+21),fill=110)
        mask=mask.filter(ImageFilter.GaussianBlur(12))
        im=Image.composite(Image.new('RGB',im.size,(219,151,73)),im,mask)
    d=ImageDraw.Draw(im)
    for x,y in windows:
        for dx in (0,7):
            for dy in (0,9):
                d.rectangle((x+dx,y+dy,x+dx+4,y+dy+6),fill=(255,199,111) if phase=='night' else (239,202,139))
                d.line((x+dx,y+dy,x+dx+4,y+dy),fill=(255,231,168) if phase=='night' else (255,231,182))
        d.line((x-3,y+18,x+14,y+18),fill=(126,90,55) if phase=='night' else (187,147,99),width=2)
    im.save(dst/f'{phase}.png',optimize=True)

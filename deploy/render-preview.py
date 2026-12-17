from playwright.sync_api import sync_playwright
from pathlib import Path
import sys,re,base64
root=Path(sys.argv[1]); out=sys.argv[2]
# avoid colors duplicate variable, isolate sprites namespace
parts=[]
for f in ['landmarks.js','interior.js','emotes.js','sprites.js','player-label.js','art.js']:
 s=(root/'public'/f).read_text();s=re.sub(r'^import .*?;\s*','',s,flags=re.M);s=s.replace('export ','')
 if f=='sprites.js': s='const character=(()=>{'+s+';return character;})();'
 parts.append(s)
code='\n'.join(parts)
def data_uri(asset):
 return 'data:image/png;base64,'+base64.b64encode((root/'public/assets'/f'{asset}.png').read_bytes()).decode()
code=code.replace('/assets/hall-interior.svg','data:image/svg+xml;base64,'+base64.b64encode((root/'public/assets/hall-interior.svg').read_bytes()).decode())
code=code.replace('/assets/characters.png',data_uri('characters'))
code=code.replace('`/assets/${key}.png`','({day:'+repr(data_uri('day'))+',night:'+repr(data_uri('night'))+'})[key]')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/lib/chromium/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage'],timeout=5000)
 page=b.new_page(viewport={'width':960,'height':720},device_scale_factor=1);page.set_content('<style>body{margin:0;background:#17231d}canvas{display:block}</style><canvas id="preview" width="960" height="720"></canvas>')
 page.add_script_tag(content=code+'''\nwindow.renderPreview=(phase)=>draw(document.getElementById('preview').getContext('2d'),{phase,me:'a',alive:true,players:[{id:'a',name:'Anda',x:480,y:440,alive:true,skin:0,direction:0},{id:'b',name:'Mira',x:590,y:360,alive:true,skin:1,direction:1},{id:'c',name:'Raka',x:350,y:380,alive:true,skin:2,direction:2},{id:'d',name:'Sinta',x:485,y:250,alive:true,skin:5,direction:3},{id:'e',name:'Dimas',x:190,y:340,alive:true,skin:4,direction:0}]},1000,{effects:true});''')
 page.wait_for_function('Object.values(worldAssets).every(Boolean)',timeout=5000)
 for phase in ['day','night']:
  page.evaluate('phase=>window.renderPreview(phase)',phase);page.locator('#preview').screenshot(path=out+'-'+phase+'.png')
 page.wait_for_function('Boolean(hallImage)',timeout=5000)
 page.evaluate("""()=>draw(document.getElementById('preview').getContext('2d'),{phase:'day',me:'a',alive:true,players:[{id:'a',name:'Anda',zone:'hall',x:320,y:365,alive:true,skin:0},{id:'b',name:'Mira',zone:'hall',x:130,y:290,alive:true,skin:1},{id:'c',name:'Raka',zone:'hall',x:505,y:295,alive:true,skin:2},{id:'d',name:'Outside',x:320,y:365,alive:true,skin:3}]},1000,{effects:true})""")
 page.locator('#preview').screenshot(path=out+'-hall.png')
 b.close()

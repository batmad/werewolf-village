"""Offline UI fixture screenshots: no connection or live gameplay claims."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import base64,re,sys
root=Path(__file__).resolve().parents[1]; out=Path(sys.argv[1]);out.mkdir(parents=True,exist_ok=True)
html=(root/'public/index.html').read_text(); css=(root/'public/style.css').read_text()
svg=base64.b64encode((root/'public/assets/ravenwood.svg').read_bytes()).decode();css=css.replace('./assets/ravenwood.svg','data:image/svg+xml;base64,'+svg)
html=html.replace('<link rel="stylesheet" href="style.css">','<style>'+css+'</style>');html=re.sub(r'<script[^>]*>.*?</script>','',html)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/lib/chromium/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 for name,w,h in [('desktop',1280,800),('mobile',390,844),('small-mobile',320,568),('landscape',844,390)]:
  page=b.new_page(viewport={'width':w,'height':h},has_touch=name!='desktop',is_mobile=name!='desktop',device_scale_factor=1)
  page.set_content(html); page.screenshot(path=str(out/f'home-{name}.png'))
  page.evaluate('''()=>{document.querySelector('#home').hidden=true;document.querySelector('#game').hidden=false;for(const [id,t] of Object.entries({room:'RAV123',role:'Peramal',roleHint:'Cari identitas pemain',phase:'Siang 2',clock:'01:24',population:'8 / 10',connection:'Terhubung'}))document.getElementById(id).textContent=t;for(const id of ['inspect','emoteControl','skill'])document.getElementById(id).hidden=false;}''')
  asset=base64.b64encode((root/'public/assets/day.png').read_bytes()).decode()
  page.evaluate('''async src=>{let i=new Image();i.src=src;await i.decode();let c=document.querySelector('#world');c.width=innerWidth;c.height=innerHeight;let scale=Math.max(c.width/960,c.height/720);c.getContext('2d').drawImage(i,(c.width-960*scale)/2,(c.height-720*scale)/2,960*scale,720*scale)}''','data:image/png;base64,'+asset)
  page.screenshot(path=str(out/f'hud-{name}.png'));assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
  assert page.evaluate("""()=>[...document.querySelectorAll('.controls>button:not([hidden]),#gameOptions summary,#emoteControl')].every(e=>{let r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1&&r.top>=0&&r.bottom<=innerHeight+1})"""), name+' controls outside viewport'
  page.evaluate("document.getElementById('chat').hidden=false")
  assert page.evaluate("""()=>{let r=document.querySelector('#chatForm button').getBoundingClientRect(),p=document.querySelector('#chat').getBoundingClientRect();return r.right<=p.right+1&&r.left>=p.left&&p.top>=0&&p.bottom<=innerHeight}"""), name+' chat overflow'
  page.screenshot(path=str(out/f'chat-{name}.png'));print(name, 'layout checks passed');page.close()
 b.close()

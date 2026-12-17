"""Offline DOM/CSS fixture, not live gameplay acceptance."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os
root=Path(__file__).resolve().parents[1]
html=(root/'public/index.html').read_text().replace('<link rel="stylesheet" href="style.css">','<style>'+(root/'public/style.css').read_text()+'</style>').replace('<script type="module" src="app.js"></script>','')
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or ('/usr/bin/chromium' if Path('/usr/bin/chromium').is_file() else None),args=['--no-sandbox'])
    for w,h in [(320,568),(390,844),(844,390)]:
        page=b.new_page(viewport={'width':w,'height':h},is_mobile=True,has_touch=True)
        page.set_content(html)
        page.evaluate('''() => {document.querySelector('#home').hidden=true; for(const id of ['game','chat','inspect','skill','emoteControl'])document.getElementById(id).hidden=false; document.querySelector('#messages').innerHTML='<p>Message</p>'.repeat(80);}''')
        r=page.evaluate('''() => {const rect=id=>document.getElementById(id).getBoundingClientRect();return {formBottom:rect('chatForm').bottom,chatBottom:rect('chat').bottom,chatTop:rect('chat').top,exitHeight:rect('exit').height,hudTop:document.querySelector('.controls').getBoundingClientRect().top}}''')
        assert r['formBottom']<=r['chatBottom'] and r['chatTop']>=0 and r['exitHeight']>=44 and r['chatBottom']+8<=r['hudTop'],r
        print(f'{w}x{h}: PASS {r}')
        page.close()
    b.close()

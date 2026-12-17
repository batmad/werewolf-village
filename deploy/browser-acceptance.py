"""Five- or fifteen-player Chromium UI acceptance over real HTTP/SSE."""
import argparse, os, subprocess, re, tempfile, time, json
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
p=argparse.ArgumentParser();p.add_argument('--output',default='previews/browser');p.add_argument('--players',type=int,choices=(5,15),default=5);p.add_argument('--require-react',action='store_true');a=p.parse_args()
root=Path(__file__).resolve().parent.parent
out=Path(a.output);out.mkdir(parents=True,exist_ok=True)
status={"players":a.players,"status":"incomplete","stage":"startup"}

# Never use the operator's production storage or bind address.
logs=tempfile.TemporaryFile(mode='w+t')
server=subprocess.Popen(['node','server.js'],cwd=root,env={**os.environ,'NODE_ENV':'test','HOST':'127.0.0.1','PORT':'0','STATE_BACKEND':'json','STATE_FILE':'','NO_COLOR':'1','WEREWOLF_REQUIRE_REACT':'true' if a.require_react else 'false'},stdout=logs,stderr=subprocess.STDOUT,text=True)
try:
 deadline=time.monotonic()+10
 while True:
  logs.seek(0); output=logs.read(); clean_output=re.sub(r'\x1b\[[0-9;]*m','',output); match=re.search(r'Werewolf listening (\d+)',clean_output)
  if match: break
  if server.poll() is not None or time.monotonic()>=deadline: raise RuntimeError('Server startup failed: '+output)
  time.sleep(.1)
 status["stage"]="browser navigation"
 port=int(match.group(1)); origin=f'http://127.0.0.1:{port}'
 with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM') or None,headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
  pages=[];errors=[]
  for i in range(a.players):
   context=browser.new_context(viewport={'width':390,'height':844} if i else {'width':1280,'height':800},has_touch=bool(i),is_mobile=bool(i))
   page=context.new_page();page.on('pageerror',lambda error:errors.append(str(error)));pages.append(page)
   page.goto(origin,timeout=10000,wait_until='domcontentloaded')
   if a.require_react:
    for selector in ('#sessionReactHost','#entry','#chatForm','.controls','#home h1','.home-features','#lobby h2','#lobby .split','#gameOptions','#saveHost'):
     expect(page.locator(selector)).to_have_attribute('data-renderer','react',timeout=10000)
    status['reactShell']='verified'
   page.locator('#name').fill(f'Player {i+1}')
   if i==0: page.locator('#create').click()
   else: page.locator('#code').fill(code);page.locator('#entry button[type=submit]').click()
   page.locator('#game').wait_for(state='visible',timeout=10000)
   if i==0:
    code=page.locator('#room').inner_text()
    if a.players==5:
     page.locator('#f_witch').fill('')
     expect(page.locator('#save')).to_be_disabled()
     page.locator('#f_witch').fill('0')
     expect(page.locator('#save')).to_be_enabled()
     for field,value in {'villager':3,'wolf':1,'seer':0,'doctor':1,'night':20,'day':20,'vote':20}.items():
      page.locator('#f_'+field).fill(str(value))
    else:
     page.locator('#fields .role-presets button').filter(has_text='Semua role').click()
     expect(page.locator('#save')).to_be_enabled()
    with page.expect_response(lambda r: r.url.endswith('/api/action') and r.request.post_data_json.get('action')=='configure') as response:
     page.locator('#save').click()
    assert response.value.ok, response.value.text()
    expected_villagers=3 if a.players==5 else 5
    deadline_config=time.monotonic()+15
    while True:
     raw=page.locator('#fields').get_attribute('data-config',timeout=5000)
     if raw and json.loads(raw).get('counts',{}).get('villager')==expected_villagers: break
     if time.monotonic()>=deadline_config: raise AssertionError(f'Lobby configuration not synchronized: {raw}')
     time.sleep(.1)
   page.locator('#ready').click()
  if a.require_react:
   for page in pages:
    expect(page.locator('#roster')).to_have_attribute('data-renderer','react',timeout=10000)
    expect(page.locator('#roster .player')).to_have_count(a.players,timeout=10000)
   expect(pages[0].locator('#fields')).to_have_attribute('data-renderer','react',timeout=10000)
   status["reactLobby"]="verified"
   status["reactRoster"]="verified"
  status["stage"]="game start"
  host=pages[0];expect(host.locator('#start')).to_be_enabled(timeout=15000)
  host.locator('#start').click()
  for page in pages: expect(page.locator('#phase')).to_contain_text('Malam',timeout=15000)
  if a.require_react:
   for page in pages:
    for field in ('role','phase','population','roleHint','clock','connection'):
     expect(page.locator('#'+field)).to_have_attribute('data-renderer','react',timeout=5000)
   status["reactHud"]="verified"
  roles=[page.locator('#role').inner_text().strip() for page in pages]
  expected_roles=({'Werewolf':1,'Dokter':1,'Warga':3} if a.players==5 else
   {'Warga':5,'Werewolf':3,'Peramal':1,'Dokter':1,'Penyihir':1,'Pemburu':1,'Pengawal':1,'Cupid':1,'Jester':1})
  for role,count in expected_roles.items():
   assert roles.count(role)==count, f'unexpected {role} distribution: {roles}'
  assert sum(roles.count(role) for role in expected_roles)==a.players, f'unknown or missing role assignment: {roles}'
  # Catch horizontal overflow on the narrow mobile viewport after the game HUD is visible.
  mobile=pages[1]
  overflow=mobile.evaluate('({scroll:document.documentElement.scrollWidth, viewport:window.innerWidth})')
  assert overflow['scroll'] <= overflow['viewport'], f'mobile horizontal overflow: {overflow}'
  out=Path(a.output);out.mkdir(parents=True,exist_ok=True)
  host.screenshot(path=str(out/'desktop.png'));pages[1].screenshot(path=str(out/'mobile.png'))
  if a.players==15:
   assert not errors, errors
   print('PASS 15 browser contexts: create, join, ready, start, exact nine-role distribution, mobile overflow; no uncaught JS errors')
   print('MODE: direct HTTP/SSE')
   browser.close()
   status.update(status="passed",stage="complete")
   raise SystemExit(0)
  status["stage"]="five-player match"
  wolf=pages[roles.index('Werewolf')]; doctor=pages[roles.index('Dokter')]
  victim=f'Player {roles.index("Warga")+1}'
  wolf_name=f'Player {roles.index("Werewolf")+1}'
  def choose(page,name):
   if page.locator('#actionPanel').is_hidden(): page.locator('#skill').click()
   if a.require_react: expect(page.locator('#targets')).to_have_attribute('data-renderer','react',timeout=5000)
   with page.expect_response(lambda r:r.url.endswith('/api/action') and r.request.post_data_json.get('action')=='act') as response:
    page.locator('#targets').get_by_role('button',name=name,exact=True).click()
   assert response.value.ok, response.value.text()
   expect(page.locator('#targets').get_by_role('button',name='✓ '+name,exact=True)).to_be_visible(timeout=5000)
  choose(wolf,victim); choose(doctor,victim)
  for page in pages:
   expect(page.locator('#phase')).to_have_text('Siang 1',timeout=30000)
   expect(page.locator('#population')).to_have_text(f'{a.players}/{a.players} hidup')
  host.locator('#chatToggle').click(); host.locator('#message').fill('Acceptance day chat');host.locator('#chatForm button').click()
  receiver=pages[1]
  if receiver.locator('#chat').is_hidden(): receiver.locator('#chatToggle').click()
  expect(receiver.locator('#messages')).to_contain_text('Acceptance day chat',timeout=5000)
  if a.require_react:
   expect(receiver.locator('#messages')).to_have_attribute('data-renderer','react',timeout=5000)
   status['reactChat']='verified'
  host.screenshot(path=str(out/'day.png'))
  for page in pages:
   if page.locator('#chat').is_visible(): page.locator('#chatToggle').click()
   expect(page.locator('#phase')).to_have_text('Voting 1',timeout=30000)
  for page in pages:
   if page is not wolf: choose(page,wolf_name)
  for page in pages:
   expect(page.locator('#phase')).to_have_text(re.compile(r'^Game selesai'),timeout=30000)
   expect(page.locator('#actionTitle')).to_have_text('Warga menang!')
   expect(page.locator('#targets')).to_contain_text(wolf_name+' · Werewolf')
  host.screenshot(path=str(out/'winner.png'))
  host.locator('#targets').get_by_role('button',name='Main lagi',exact=True).click()
  for page in pages:
   expect(page.locator('#phase')).to_have_text('Lobby',timeout=10000)
   expect(page.locator('#role')).to_have_text('Belum dibagi')
   expect(page.locator('#ready')).to_have_text('Siap')
   expect(page.locator('#population')).to_have_text(f'{a.players}/{a.players} hidup')
  expect(host.locator('#start')).to_be_disabled()
  assert not errors, errors
  print('PASS 5 browser contexts: create, join, ready, start, exact role distribution, mobile overflow, protected victim, day chat, voting, victory, rematch; no uncaught JS errors')
  print('MODE: direct HTTP/SSE')
  browser.close()
  status.update(status="passed",stage="complete")
except Exception as exc:
 status.update(status="failed",error_type=type(exc).__name__,error=str(exc))
 raise
finally:
 if server.poll() is None:
  server.terminate()
  try: server.wait(timeout=8)
  except subprocess.TimeoutExpired: server.kill(); server.wait(timeout=3)
 logs.seek(0)
 (out/"server.log").write_text(logs.read(),encoding="utf-8")
 (out/"acceptance-summary.json").write_text(json.dumps(status,indent=2)+"\n",encoding="utf-8")
 logs.close()

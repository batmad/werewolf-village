import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const css=()=>readFileSync(path.join(root,'public/style.css'),'utf8');
const html=()=>readFileSync(path.join(root,'public/index.html'),'utf8');

test('keyboard users receive a visible focus indicator on interactive controls',()=>{
  const source=css();
  assert.match(source,/:where\(button, input, select, textarea, summary, a, \[tabindex\]\):focus-visible/);
  assert.match(source,/outline:\s*3px solid/);
  assert.match(source,/outline-offset:\s*3px/);
});

test('reduced-motion preference limits animation and transition durations',()=>{
  const source=css();
  assert.match(source,/@media\s*\(prefers-reduced-motion:\s*reduce\)/);
  assert.match(source,/animation-duration:\s*0\.01ms\s*!important/);
  assert.match(source,/animation-iteration-count:\s*1\s*!important/);
  assert.match(source,/transition-duration:\s*0\.01ms\s*!important/);
  assert.match(source,/scroll-behavior:\s*auto\s*!important/);
});

test('game canvas retains an accessible name for assistive technology',()=>{
  assert.match(html(),/<canvas[^>]*aria-label="Peta desa"[^>]*id="world"/);
});

test('live game phase and connection status remain announced accessibly',()=>{
  const source=html();
  assert.match(source,/id="phase"[^>]*aria-live="polite"/);
  assert.match(source,/id="connection" role="status"/);
});


test('chat composer stays outside the shrinking scrollable message area',()=>{
  const source=css();
  assert.match(source,/#game #chat \{[^}]*flex-direction:column[^}]*overflow:hidden/);
  assert.match(source,/#messages \{[^}]*min-height:0[^}]*overscroll-behavior:contain/);
  assert.match(source,/#chatForm \{ flex:0 0 auto/);
});
test('mobile lobby and exit controls retain touch targets',()=>{
  const source=css();
  assert.match(source,/#lobby button \{ min-height:44px/);
  assert.match(source,/#lobby \.fields input \{ min-height:44px; font-size:16px/);
  assert.match(source,/#game #exit \{ min-height:44px/);
  assert.match(source,/@media\(max-width:360px\) \{\s*#lobby \.fields \{ grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
});

test('canvas render loop reads current reduced-motion preference',()=>{const app=readFileSync(path.join(root,'public/app.js'),'utf8');assert.match(app,/matchMedia\('\(prefers-reduced-motion: reduce\)'\)/);assert.match(app,/renderQuality\(quality,motionPreference.matches\)/);});

test('action panel exposes its accessible name and initial collapsed state',()=>{
 assert.match(html(),/id="actionPanel" aria-labelledby="actionTitle"/);
 assert.match(html(),/id="skill" aria-controls="actionPanel" aria-expanded="false"/);
});
test('action panel state changes synchronize aria and manual opening and closure manage focus',()=>{
 const app=readFileSync(path.join(root,'public/app.js'),'utf8');
 assert.match(app,/setActionPanelHidden\(panel.hidden\)/);
 assert.match(app,/updateControls\(\{skillExpanded:!hidden\}\)/);
 assert.match(app,/setAttribute\('aria-expanded',String\(patch.skillExpanded\)\)/);
 const shell=readFileSync(path.join(root,'react/shell.jsx'),'utf8');assert.match(shell,/aria-expanded=\{view.skillExpanded\}/);
 assert.match(app,/if\(opening\)\$\('closeAction'\).focus\(\)/);
 assert.match(app,/if\(hidden&&\(restoreFocus\|\|hadFocus\)&&!trigger.hidden\)trigger.focus\(\)/);
 assert.match(app,/gameShortcut\(e\)==='escape'/);
});

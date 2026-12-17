import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {readFileSync} from 'node:fs';

const html=await readFile(new URL('../public/index.html',import.meta.url),'utf8');
const css=await readFile(new URL('../public/style.css',import.meta.url),'utf8');

test('important dynamic game notices are announced accessibly',()=>{
  assert.match(html,/<div id="notice"[^>]*role="status"[^>]*aria-live="polite"/);
  assert.match(html,/<strong id="phase"[^>]*aria-live="polite"/);
  assert.match(html,/<div id="messages" role="log" aria-live="polite"/);
});

test('touch joystick has a meaningful accessible description',()=>{
  assert.match(html,/<div id="joystick" role="img" aria-label="Kontrol gerak sentuh\./);
});

test('keyboard focus is visible for buttons, inputs, selects and summaries',()=>{
  assert.match(css,/button:focus-visible,input:focus-visible,select:focus-visible,summary:focus-visible/);
  assert.match(css,/outline:3px solid/);
});

test('mobile controls retain touch-friendly minimum target size',()=>{
  assert.match(css,/#inspect,#skill,#chatToggle[^{}]*\{[^}]*min-height:48px/);
});

test('high contrast and reduced motion preferences are respected',()=>{
  assert.match(css,/@media\s*\(prefers-contrast:\s*more\)/);
  assert.match(css,/@media\s*\(prefers-reduced-motion:\s*reduce\)/);
});

test('lobby start readiness guidance is announced to assistive technology',()=>{
  const html=readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
  assert.match(html,/<p id="startHint"[^>]*role="status"[^>]*aria-live="polite"/);
  assert.match(readFileSync(new URL('../public/app.js',import.meta.url),'utf8'),/lobbyStartGuidance\(s\)/);
});

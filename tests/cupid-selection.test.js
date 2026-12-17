import {test} from 'node:test';
import assert from 'node:assert/strict';
import {CupidSelection} from '../public/cupid-selection.js';
test('Cupid selection survives a rerender and duplicate first click',()=>{const c=new CupidSelection();c.sync('match1',true,['a','b']);assert.equal(c.choose('a'),null);c.sync('match1',true,['a','b']);assert.equal(c.choose('a'),null);const pair=c.choose('b');assert.deepEqual(pair.targets,['a','b']);assert.equal(c.choose('a'),null);c.complete(pair.generation,true);assert.equal(c.first,null);});
test('Cupid selection resets on match change and ignores stale completion',()=>{const c=new CupidSelection();c.sync('m1',true,['a','b']);c.choose('a');const old=c.choose('b');c.sync('m2',true,['a','b']);c.choose('b');c.complete(old.generation,true);assert.equal(c.first,'b');});
test('Cupid selection clears on invalid target or loss of eligibility',()=>{const c=new CupidSelection();c.sync('m1',true,['a','b']);c.choose('a');c.sync('m1',true,['b']);assert.equal(c.first,null);c.choose('b');c.sync('m1',false,['b']);assert.equal(c.first,null);});
test('Cupid failed request permits retry without losing first target',()=>{const c=new CupidSelection();c.sync('m1',true,['a','b']);c.choose('a');const pair=c.choose('b');c.complete(pair.generation,false);assert.deepEqual(c.choose('b').targets,['a','b']);});

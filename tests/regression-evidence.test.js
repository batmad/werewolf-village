import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseRegressionEvidence as parse} from '../deploy/regression-evidence.js';
const tap='# tests 2\n# pass 2\n# fail 0\n# cancelled 0\n# skipped 0\n# todo 0\n';
test('complete positive regression evidence accepted',()=>assert.equal(parse(tap,0,null).ok,true));
test('empty or duplicate summaries rejected',()=>{for(const t of [tap.replaceAll(' 2',' 0'),tap+tap,tap.replace('# todo 0\n','')])assert.equal(parse(t,0,null).ok,false);});
test('todo and interrupted regression rejected',()=>{assert.equal(parse(tap.replace('# todo 0','# todo 1'),0,null).ok,false);assert.equal(parse(tap,0,'SIGTERM').ok,false);assert.equal(parse(tap,1,null).ok,false);});

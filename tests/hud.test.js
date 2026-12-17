import test from 'node:test';
import assert from 'node:assert/strict';
import {actionPanelState,actionGuidance,interactionLabel} from '../public/hud.js';
const s={matchId:'a',phase:'night',round:1,me:'p'};
test('HUD opens for new action phase, respects dismissal on same phase',()=>{const first=actionPanelState(s,true,'',true);assert.equal(first.hidden,false);assert.equal(actionPanelState(s,true,first.context,true).hidden,true);assert.equal(actionPanelState({...s,round:2},true,first.context,true).hidden,false);});
test('HUD hides unavailable actions and allows reopening match results',()=>{assert.equal(actionPanelState(s,false,'',false).available,false);const result=actionPanelState({...s,phase:'end'},false,'',true);assert.equal(result.available,true);assert.equal(result.hidden,false);});

test('HUD shows selected vote and protects eliminated player instructions',()=>{const v={phase:'vote',alive:true,selected:'b',players:[{id:'b',name:'Budi'}]};assert.match(actionGuidance(v),/Suara Anda: Budi/);assert.match(actionGuidance({...v,alive:false}),/gugur/);});
test('HUD explains role-specific actions and remaining potions',()=>{assert.match(actionGuidance({phase:'night',alive:true,role:'bodyguard'}),/mengorbankan diri/);assert.match(actionGuidance({phase:'night',alive:true,role:'witch',potions:{heal:false,poison:true}}),/tidak ada pelindung, racun/);assert.match(actionGuidance({phase:'night',alive:true,role:'cupid'}),/dua pemain berbeda/);});
test('interaction labels distinguish hall entry and exit and block invalid phases',()=>{const day={phase:'day',alive:true};assert.equal(interactionLabel(day,false,{id:'hall'}),'Masuk balai');assert.equal(interactionLabel(day,true,null),'Keluar balai');assert.equal(interactionLabel({...day,phase:'night'},true,null),null);assert.equal(interactionLabel({...day,alive:false},true,null),null);});

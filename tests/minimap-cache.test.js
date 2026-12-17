import {test} from 'node:test';
import assert from 'node:assert/strict';

test('minimap static geometry is rasterized once and reused at the same DPR',async()=>{
  let created=0,staticRects=0,staticEllipses=0,draws=0,playerMarks=0;
  const noop=()=>{};
  const makeContext=(canvas)=>new Proxy({canvas,fillRect(){staticRects++},ellipse(){staticEllipses++},drawImage(){draws++},createRadialGradient(){return {addColorStop:noop}},save:noop,restore:noop},{get(t,k){return k in t?t[k]:noop},set(t,k,v){t[k]=v;return true}});
  globalThis.document={createElement(){created++;const canvas={width:0,height:0};canvas.getContext=()=>makeContext(canvas);return canvas;}};
  const outputCanvas={width:960,height:720};
  const output=new Proxy({canvas:outputCanvas,fillRect:noop,ellipse(){playerMarks++},drawImage(){draws++},save:noop,restore:noop},{get(t,k){return k in t?t[k]:noop},set(t,k,v){t[k]=v;return true}});
  try{
    const {drawMinimap}=await import('./../public/art.js');
    const createdBefore=created,drawsBefore=draws;
    const state={phase:'day',me:'local',players:[{id:'local',x:400,y:300}]};
    drawMinimap(output,state);const rectsAfterFirst=staticRects,ellipsesAfterFirst=staticEllipses;
    drawMinimap(output,state);
    assert.equal(created-createdBefore,1,'one offscreen layer at 1x DPR');
    assert.equal(staticRects,rectsAfterFirst,'static geometry is not redrawn');
    assert.equal(staticEllipses,ellipsesAfterFirst,'static landmark is not redrawn');
    assert.equal(playerMarks,2,'local marker remains dynamic');
    assert.equal(draws-drawsBefore,2,'each frame composites the cached layer once');
  }finally{delete globalThis.document;}
});

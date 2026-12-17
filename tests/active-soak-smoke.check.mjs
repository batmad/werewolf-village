import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';

for (const backend of ['json','sqlite']) {
  test(`active-load smoke: 3 isolated rooms × 10 players on ${backend}`, {timeout:30000}, async () => {
    const child=spawn(process.execPath,[
      '--expose-gc','deploy/soak-active-load.mjs',
      '--rooms=3','--players=10','--duration=5000','--sample-interval=3000',
      `--backend=${backend}`
    ],{
      cwd:process.cwd(),
      env:{...process.env,NO_COLOR:'1',FORCE_COLOR:'0'},
      stdio:['ignore','pipe','pipe']
    });
    let stdout='',stderr='';
    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');
    child.stdout.on('data',chunk=>stdout+=chunk);
    child.stderr.on('data',chunk=>stderr+=chunk);
    const timeout=setTimeout(()=>child.kill('SIGKILL'),25000);
    let code,signal;
    try {
      [code,signal]=await once(child,'exit');
    } finally {
      clearTimeout(timeout);
      if(child.exitCode===null&&child.signalCode===null)child.kill('SIGKILL');
    }
    assert.equal(code,0,`soak runner failed (${signal}):\n${stdout}\n${stderr}`);
    const start=stdout.indexOf('{\n  "runtime"');
    assert.notEqual(start,-1,`soak runner did not emit a JSON report:\n${stdout}\n${stderr}`);
    const report=JSON.parse(stdout.slice(start));
    assert.equal(report.backend,backend);
    assert.equal(report.rooms,3);
    assert.equal(report.playersPerRoom,10);
    assert.equal(report.totalPlayers,30);
    assert.equal(report.sseStreams,30);
    assert.equal(report.uniquePlayersWithSseSnapshot,30);
    assert.equal(report.allPlayersConnected,true);
    assert.equal(report.roomIsolation,'passed');
    assert.equal(report.rolePrivacy,'passed');
    assert.ok(report.movementRequests>0);
    assert.equal(report.movementsWithCoordinateChange,report.movementRequests);
    assert.ok(Number.isFinite(report.movementLatencyP95Ms));
    assert.ok(report.heapSamples.length>=2);
    assert.ok(report.heapSamples.every(sample=>sample.gcExecuted));
  });
}

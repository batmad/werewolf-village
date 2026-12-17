import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {analyzeHeapSamples} from './soak-metrics.js';
export function verifyEndurance(report,expectedVersion){
 if(!report||typeof expectedVersion!=='string'||!expectedVersion||report.releaseVersion!==expectedVersion)throw Error('Release identity mismatch');
 if(report.status!=='passed'||report.backend!=='sqlite'||report.requestedMatches!==125||report.completedMatches!==125||report.players!==5||report.sameServer!==true||report.sameSessions!==true)throw Error('Incomplete endurance report');
 if(!Number.isFinite(report.elapsedMs)||report.elapsedMs<3600000)throw Error('Endurance duration below 60 minutes');
 if(!Array.isArray(report.ssePackets)||report.ssePackets.length!==5||report.ssePackets.some(n=>!Number.isSafeInteger(n)||n<125))throw Error('Missing SSE evidence');
 const matches=report.matchEvidence;
 if(!Array.isArray(matches)||matches.length!==125||matches.some(m=>!m||typeof m.matchId!=='string'||!m.matchId||!Array.isArray(m.packets)||m.packets.length!==5||m.packets.some(n=>!Number.isSafeInteger(n)||n<1))||new Set(matches.map(m=>m.matchId)).size!==125)throw Error('Missing per-match SSE evidence');
 if(report.ssePackets.some((n,i)=>n<matches.reduce((sum,m)=>sum+m.packets[i],0)))throw Error('Inconsistent SSE totals');
 const samples=report.heapSamples;
 if(!Array.isArray(samples)||samples.length!==126||samples.some(s=>!s||!Number.isFinite(s.rssMiB)||s.rssMiB<=0)||samples.at(-1).elapsedMs>report.elapsedMs+1)throw Error('Missing memory evidence');
 const trend=analyzeHeapSamples(samples);
 if(samples.at(-1).elapsedMs-samples[0].elapsedMs<3600000)throw Error("Memory observation below 60 minutes");
 // Candidate budget: bound retained heap growth and peak RSS, not a leak certification.
 if(samples.at(-1).heapAfterGcMiB-samples[0].heapAfterGcMiB>32||Math.max(...samples.map(s=>s.rssMiB))>384)throw Error('Endurance memory budget exceeded');
 return trend;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const report=JSON.parse(await readFile(process.argv[2],'utf8'));
 const expectedVersion=JSON.parse(await readFile(new URL('../package.json',import.meta.url),'utf8')).version;
 console.log(JSON.stringify({status:'passed',...verifyEndurance(report,expectedVersion)},null,2));
}

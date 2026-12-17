import {writeFile,link,unlink} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
// Publish immutable partial evidence without replacing previous runs.
export async function writeSoakCheckpoint(reportPath, report){
 const n=report.completedMatches,total=report.requestedMatches;
 if(report.status!=='partial'||!Number.isSafeInteger(n)||!Number.isSafeInteger(total)||n<1||n>total||total>240)throw new Error('Invalid partial soak checkpoint');
 const target=`${reportPath}.match-${String(n).padStart(3,'0')}.json`;
 await publishImmutable(target,report);
 return target;
}

export async function writeSoakFinal(reportPath,report){
 const n=report.completedMatches,total=report.requestedMatches;
 if(report.status!=='passed'||!Number.isSafeInteger(n)||!Number.isSafeInteger(total)||n!==total||total<2||total>240)throw new Error('Invalid final soak report');
 await publishImmutable(reportPath,report);
 return reportPath;
}

async function publishImmutable(target,report){
 const temp=`${target}.${randomUUID()}.tmp`;
 await writeFile(temp,JSON.stringify(report,null,2)+'\n',{flag:'wx',mode:0o600});
 try{await link(temp,target);}finally{await unlink(temp);}
}

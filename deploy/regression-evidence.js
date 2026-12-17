// Reject incomplete or misleading TAP summaries, including zero-test runs.
export function parseRegressionEvidence(text, code, signal) {
  const names=['tests','pass','fail','cancelled','skipped','todo'];
  const counts=Object.fromEntries(names.map(name=>{
    const matches=[...text.matchAll(new RegExp(`^# ${name} (\\d+)$`,'gm'))];
    return [name,matches.length===1?Number(matches[0][1]):null];
  }));
  const valid=Object.values(counts).every(n=>Number.isSafeInteger(n)&&n>=0);
  return {tests:counts.tests,passed:counts.pass,failed:counts.fail,cancelled:counts.cancelled,skipped:counts.skipped,todo:counts.todo,ok:valid&&code===0&&!signal&&counts.tests>0&&counts.tests===counts.pass&&counts.fail===0&&counts.cancelled===0&&counts.skipped===0&&counts.todo===0};
}

// Descriptive post-GC heap trend metrics; these are diagnostics, not a leak certification.
export function analyzeHeapSamples(samples){
  if(!Array.isArray(samples)||samples.some((s,i)=>!s||!Number.isFinite(s.elapsedMs)||s.elapsedMs<0||!Number.isFinite(s.heapAfterGcMiB)||s.heapAfterGcMiB<0||(i>0&&s.elapsedMs<=samples[i-1].elapsedMs))) {
    throw new Error('Invalid post-GC heap samples');
  }
  const values=samples.map(s=>s.heapAfterGcMiB);
  const range=values.length?Math.max(...values)-Math.min(...values):0;
  const first=samples[0],last=samples.at(-1);
  const drift=first&&last?last.heapAfterGcMiB-first.heapAfterGcMiB:0;
  const minutes=first&&last?(last.elapsedMs-first.elapsedMs)/60000:0;
  return {
    postGcHeapRangeMiB:Number(range.toFixed(2)),
    postGcHeapDriftMiB:Number(drift.toFixed(2)),
    postGcHeapSlopeMiBPerMinute:minutes>0?Number((drift/minutes).toFixed(3)):null
  };
}

// This harness exercises movement in a single 300-second daytime phase.
export function validateSoakDuration(value){
  const duration=Number(value);
  if(!Number.isSafeInteger(duration)||duration<5000||duration>240000)throw new RangeError('Single-day soak duration must be 5000–240000 ms; longer tests require a multi-match harness');
  return duration;
}

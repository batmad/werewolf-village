const cues={click:[440],night:[220,164,110],day:[330,440,550],vote:[330,330],end:[392,494,587],eliminated:[220,147],confirmed:[523,659]};
export function matchCue(previous,next){
 if(!previous||previous.code!==next.code||previous.me!==next.me)return null;
 if(previous.matchId!==next.matchId)return next.phase==='night'?'night':null;
 if(next.phase==='end'&&previous.phase!=='end')return 'end';
 if(previous.alive===true&&next.alive===false)return 'eliminated';
 if(previous.phase!==next.phase)return next.phase==='lobby'?null:next.phase;
 if(next.selected&&next.selected!==previous.selected)return 'confirmed';
 return null;
}
let ctx,master,enabled=false,phase='lobby',pending=false,volume=35;
try{const saved=globalThis.localStorage?.getItem('wolfVolume');if(saved!==null&&saved!==undefined&&saved.trim()!==''&&Number.isFinite(Number(saved)))volume=Math.max(0,Math.min(100,Math.round(Number(saved))));}catch{}
export function getVolume(){return volume;}
export function setVolume(value){if(typeof value!=='number'||!Number.isFinite(value))return volume;volume=Math.max(0,Math.min(100,Math.round(value)));try{globalThis.localStorage?.setItem('wolfVolume',String(volume));}catch{}if(master)master.gain.setTargetAtTime(enabled?volume/100:0,ctx.currentTime,.03);return volume;}
export function sound(kind='click'){
 if(!enabled||ctx?.state!=='running'||!volume)return;
 const notes=cues[kind]||cues.click;
 notes.forEach((hz,i)=>{const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime+i*.12;o.frequency.value=hz;g.gain.setValueAtTime(.08,t);g.gain.exponentialRampToValueAtTime(.001,t+.25);o.connect(g);g.connect(master);o.onended=()=>{o.disconnect?.();g.disconnect?.();};o.start(t);o.stop(t+.26);});
}
export function setPhase(next){if(next===phase)return;phase=next;sound(next);}
export async function toggleAudio(){
 if(pending)return enabled;
 if(enabled){enabled=false;master.gain.setTargetAtTime(0,ctx.currentTime,.03);return false;}
 pending=true;
 try{const Audio=globalThis.window?.AudioContext||globalThis.window?.webkitAudioContext;if(!Audio)return false;ctx??=new Audio();await ctx.resume();if(ctx.state!=='running')return false;if(!master){master=ctx.createGain();master.connect(ctx.destination);}master.gain.setTargetAtTime(volume/100,ctx.currentTime,.03);enabled=true;sound('click');return true;}catch{return false;}finally{pending=false;}
}

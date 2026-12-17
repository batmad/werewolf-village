// One owner for preference controls; native fallback uses the same callbacks.
export function mountPreferences({document,quality,volume,onQuality,onVolume,onAudio,reactMount}) {
 const initial={quality,volume,audio:false,busy:false};
 if(reactMount)return reactMount(document.getElementById('gameOptions'),initial,{onQuality,onVolume,onAudio});
 const get=id=>document.getElementById(id);
 get('quality').value=quality;get('volume').value=volume;get('volumeValue').textContent=volume+'%';
 get('quality').onchange=()=>onQuality(get('quality').value);
 get('volume').oninput=()=>{get('volumeValue').textContent=onVolume(Number(get('volume').value))+'%';};
 get('audioToggle').onclick=async()=>{const b=get('audioToggle');b.disabled=true;try{const on=await onAudio();b.textContent=on?'Suara: aktif':'Suara: mati';b.setAttribute('aria-pressed',String(on));}finally{b.disabled=false;}};
}

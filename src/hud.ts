interface HudState {matchId?: string|null; phase?: string; round?: number; me?: string; alive?: boolean; selected?: string|null; players?: {id?: string; name?: string; ready?: boolean}[]; role?: string|null; potions?: {heal?: boolean;poison?: boolean}; config?: {n?: number}}
// Keep a manually dismissed action panel closed until a new action phase.
export function actionPanelState(state: HudState, eligible: boolean, previousContext: string, wasHidden: boolean) {
  const context = JSON.stringify([state.matchId,state.phase,state.round,state.me]);
  const available = Boolean(eligible || state.phase === 'end');
  return {context, available, hidden: !available || (context === previousContext && wasHidden)};
}

export function actionGuidance(s: HudState) {
  if(s.phase==='end') return 'Seluruh role dibuka.';
  if(!s.alive) return 'Anda telah gugur dan tidak dapat melakukan aksi.';
  const selected=s.players?.find(p=>p.id===s.selected)?.name;
  if(s.phase==='vote') return selected?`Suara Anda: ${selected}. Dapat diubah sebelum waktu habis.`:'Pilih pemain yang dicurigai. Suara dapat diubah sebelum waktu habis.';
  if(s.role==='witch') return `Ramuan tersisa: ${s.potions?.heal?'pelindung':'tidak ada pelindung'}, ${s.potions?.poison?'racun':'tidak ada racun'}. Masing-masing hanya sekali per pertandingan.`;
  const hints: Record<string,string>={wolf:'Pilih korban bersama kawanan.',seer:'Periksa kubu seorang pemain.',doctor:'Lindungi satu pemain dari serangan Werewolf.',bodyguard:'Lindungi pemain lain dengan risiko mengorbankan diri.',cupid:'Pilih dua pemain berbeda untuk dijadikan pasangan.',hunter:'Tetapkan target tembakan terakhir jika Anda gugur.'};
  const hint=hints[s.role??'']||'Tunggu fase berikutnya.';
  return selected?`Pilihan Anda: ${selected}. ${hint}`:hint;
}
export function interactionLabel(s: HudState|null,inside: boolean,item: {id:string;name?:string}|null){
  if(s?.phase!=='day'||!s.alive) return null;
  return inside?'Keluar balai':item?.id==='hall'?'Masuk balai':item?`Interaksi · ${item.name}`:null;
}

// Give every player a clear reason when the host cannot start the match.
export function lobbyStartGuidance(state: HudState|null) {
  if (!state || state.phase !== 'lobby') return '';
  const players = Array.isArray(state.players) ? state.players : [];
  const expected = Number(state.config?.n || 0);
  if (players.length < expected) {
    return `Menunggu ${expected - players.length} pemain bergabung (${players.length}/${expected}).`;
  }
  if (players.length > expected) return 'Jumlah pemain melebihi kapasitas room.';
  const waiting = players.filter(player => !player.ready).length;
  if (waiting) return `Menunggu ${waiting} pemain menyatakan siap.`;
  return 'Semua pemain siap. Host dapat memulai pertandingan.';
}

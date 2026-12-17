// Decorative only: never infer roles or reveal information beyond the snapshot.
const timers=new WeakMap();
export function clearPhaseEffect(game){clearTimeout(timers.get(game));timers.delete(game);delete game.dataset.effect;}
export function showPhaseEffect(game,transition){
 if(transition.matchChanged)clearPhaseEffect(game);
 const effect=transition.winnerChanged?'victory':transition.eliminatedIds.length?'elimination':transition.phaseChanged?transition.phase:null;
 if(!effect)return;
 clearPhaseEffect(game);void game.offsetWidth;game.dataset.effect=effect;
 timers.set(game,setTimeout(()=>clearPhaseEffect(game),900));
}

import {mountLobbyForm} from './lobby-form.js';
let adapter=null;
const active=new Set();
export function mountLobbyView(options){
 let controller=adapter?adapter(options):mountLobbyForm(options);
 let destroyed=false;
 const view={upgrade(){if(destroyed)return;const draft=Object.fromEntries([...options.roleKeys,...options.timerKeys].map(k=>[k,options.root.querySelector('#f_'+k)?.value??'']));controller.destroy();controller=adapter({...options,draft});}};
 if(!adapter)active.add(view);
 return {readConfig:()=>controller.readConfig(),refresh:()=>controller.refresh(),destroy(){if(destroyed)return;destroyed=true;active.delete(view);controller.destroy();}};
}
export function installLobbyAdapter(next){if(adapter)throw Error('Lobby adapter already installed');adapter=next;for(const view of active)view.upgrade();active.clear();}

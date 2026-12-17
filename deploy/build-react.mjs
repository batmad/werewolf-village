import {build} from 'esbuild';
import {rename,rm,mkdir} from 'node:fs/promises';
const output='public/react-roster.bundle.js';
const temporary=output+'.tmp';
await mkdir("public",{recursive:true});
try {
 await build({entryPoints:['react/roster.jsx'],bundle:true,minify:true,format:'esm',outfile:temporary,external:['./roster-view.js','./chat-panel.js','./hud-view.js','./action-view.js','./lobby-react-view.js','./game-session.js'],define:{'process.env.NODE_ENV':'"production"'}});
 await rename(temporary,output);
} finally {await rm(temporary,{force:true});}

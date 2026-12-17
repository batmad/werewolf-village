import {test} from 'node:test';
import assert from 'node:assert/strict';
test('cosmetic sprite animation validates skin and direction and cycles four frames',async()=>{
 globalThis.document={createElement:()=>({getContext:()=>({fillRect(){}})})};
 try{const {character}=await import('../public/sprites.js');let args;const ctx={drawImage(...a){args=a}};
 for(let d=0;d<4;d++)for(let f=0;f<4;f++){character(ctx,{skin:7,direction:d,moving:true},100,120,f*115);assert.deepEqual(args.slice(1),[(d*4+f)*24,7*36,24,36,82,70,36,54]);}
 character(ctx,{skin:99,direction:-1,moving:true},100,120,NaN);assert.deepEqual(args.slice(1,5),[0,0,24,36]);
 character(ctx,{skin:2,direction:3,moving:false},100,120,345);assert.deepEqual(args.slice(1,5),[12*24,2*36,24,36]);
 }finally{delete globalThis.document}
});

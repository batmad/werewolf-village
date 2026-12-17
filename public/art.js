import {zoneOf,sameZone} from './interior.js';
import {emotes,visibleEmote} from './emotes.js';
import {character} from './sprites.js';
import {drawPlayerLabel} from './player-label.js';
// Original procedural pixel-art prototype. All drawing runs locally in Canvas.
const W=960,H=720;const base=document.createElement('canvas');base.width=W;base.height=H;const b=base.getContext('2d');b.imageSmoothingEnabled=false;
let seed=42;function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}function rect(c,x,y,w,h,col){c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h)}function poly(c,pts,col){c.fillStyle=col;c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill()}function ellipse(c,x,y,rx,ry,col){c.fillStyle=col;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill()}
rect(b,0,0,W,H,'#3d5838');for(let y=0;y<H;y+=8)for(let x=0;x<W;x+=8){let v=Math.sin(x/87)*Math.cos(y/73)+Math.sin((x+y)/41)*.4;rect(b,x,y,8,8,v>.5?'#496c40':v<-.5?'#385b36':'#41643c');}for(let i=0;i<23000;i++){let x=rand()*W,y=rand()*H;rect(b,x,y,2+Math.floor(rand()*5),2,['#537445','#59794a','#2e4833','#476940'][i%4])}function road(x,y,w,h){rect(b,x-6,y-6,w+12,h+12,'#5d7049');rect(b,x-3,y-3,w+6,h+6,'#8a795b');rect(b,x,y,w,h,'#746658');for(let yy=y;yy<y+h;yy+=13){let xx=x-((yy-y)/13%2)*10;while(xx<x+w){let ww=18+Math.floor(rand()*9),a=Math.max(x,xx),z=Math.min(x+w,xx+ww-2),hh=Math.min(11,y+h-yy);if(z-a>4&&hh>3){let col=['#b9a58a','#a99277','#c8b294','#ad9e87','#b4a18a','#9e907d'][Math.floor(rand()*6)];rect(b,a+1,yy+1,z-a-2,hh,col);rect(b,a,yy+3,z-a,hh-4,col);rect(b,a+2,yy+1,z-a-4,1,'#e0c9a580');rect(b,a+2,yy+hh-1,z-a-4,1,'#564b3e80');if(rand()<.25)rect(b,a+3,yy+5,3,1,'#6b5e4c55');}xx+=ww;}}}road(0,255,960,170);road(320,0,320,720);road(120,195,65,65);road(775,195,65,65);road(125,425,65,90);road(775,425,65,90);
function house(x,y,w,h,roof){ellipse(b,x+w/2+12,y+h+5,w*.64,20,'#20332255');ellipse(b,x+w/2,y+h,w*.62,15,'#263f2b');rect(b,x,y+40,w,h-40,'#60442f');rect(b,x+7,y+45,w-14,h-52,'#b38a59');for(let i=x+12;i<x+w-10;i+=25)rect(b,i,y+45,5,h-52,'#735136');rect(b,x+5,y+h-13,w-10,8,'#46362e');for(let xx=x+8;xx<x+w-12;xx+=16){rect(b,xx,y+h-12,13,5,'#82766a');rect(b,xx,y+h-12,12,1,'#b2a08a');}rect(b,x+7,y+49,w-14,3,'#e2bc82');for(let yy=y+54;yy<y+h-15;yy+=7){rect(b,x+8,yy,w-16,1,'#70503540');for(let xx=x+10;xx<x+w-12;xx+=21)rect(b,xx,yy+2,4,1,'#dfb98755');}poly(b,[[x-12,y+48],[x+w/2,y-24],[x+w+12,y+48]],'#332b35');poly(b,[[x-8,y+42],[x+w/2,y-18],[x+w+8,y+42]],roof);for(let j=0;j<7;j++){let yy=y-12+j*8,half=(yy-y+18)*(w/2+8)/60;for(let xx=x+w/2-half;xx<x+w/2+half-8;xx+=13){rect(b,xx,yy,10,3,'#00000024');rect(b,xx+2,yy+3,8,2,'#ffffff12');}}rect(b,x+w/2-12,y+h-38,24,30,'#4a3024');rect(b,x+w/2-9,y+h-35,18,27,'#805536');for(let xx=x+w/2-7;xx<x+w/2+8;xx+=5)rect(b,xx,y+h-34,1,25,'#513729');rect(b,x+w/2-9,y+h-31,18,3,'#b58b55');rect(b,x+w/2+5,y+h-22,3,3,'#e4b766');for(let xx of [x+20,x+w-39]){rect(b,xx,y+h-49,20,23,'#4b3225');rect(b,xx+3,y+h-46,14,17,'#efc67a');rect(b,xx+4,y+h-45,5,5,'#ffe5a3');rect(b,xx+12,y+h-45,4,5,'#ffdc98');rect(b,xx+9,y+h-46,2,17,'#8b5738');rect(b,xx+3,y+h-39,14,2,'#8b5738');}rect(b,x-8,y+42,w+16,5,'#4a3430');rect(b,x-8,y+42,w+16,1,'#d3a074');rect(b,x+w-36,y-14,13,32,'#61514c');rect(b,x+w-39,y-17,19,5,'#86736a');}
for(const [x,y,w,h,r] of [[70,70,170,125,'#854c43'],[380,55,200,145,'#655267'],[700,75,170,125,'#a25b42'],[75,510,165,130,'#825148'],[700,510,165,130,'#69536b']])house(x,y,w,h,r);rect(b,432,124,96,20,'#49382e');b.fillStyle='#f1d7a1';b.font='bold 12px Georgia';b.textAlign='center';b.fillText('BALAI DESA',480,138);
function tree(x,y){ellipse(b,x+5,y+17,22,9,'#263f2b');rect(b,x-5,y-1,10,24,'#62462c');rect(b,x-2,y-1,4,24,'#9a6a40');for(const [dx,dy,r] of [[-13,-12,18],[13,-12,18],[0,-30,23],[0,-9,25]]){ellipse(b,x+dx,y+dy,r,r*.8,'#254b34');ellipse(b,x+dx-3,y+dy-4,r*.83,r*.66,'#397044');ellipse(b,x+dx-5,y+dy-7,r*.54,r*.43,'#65934e');}for(let i=0;i<66;i++){let a=rand()*Math.PI*2,r=Math.sqrt(rand())*20;rect(b,x+Math.cos(a)*r-3,y-20+Math.sin(a)*r,3,2,['#79a25a','#457849','#9bb16a','#285a3b'][i%4]);}}
for(let i=0;i<80;i++){let x=15+rand()*930,y=25+rand()*675;if((x<55||x>905||y<42||y>670)||((x>250&&x<300||x>650&&x<690)&&(y<225||y>450)))tree(x,y)}for(let i=0;i<140;i++){let x=rand()*W,y=rand()*H;if((y<245||y>445)&&(x<315||x>645)&&![[70,45,170,150],[700,50,170,150],[75,480,165,160],[700,480,165,160]].some(([a,c,w,h])=>x>a&&x<a+w&&y>c&&y<c+h)){rect(b,x,y,2,5,'#315e32');rect(b,x-2,y-2,5,3,['#e5ad79','#d887a1','#f4d77a'][i%3])}}
ellipse(b,477,365,58,34,'#504b4360');ellipse(b,470,362,54,34,'#746c60');ellipse(b,470,352,52,33,'#d3c5a8');ellipse(b,470,351,43,25,'#5c9fa9');ellipse(b,470,350,35,20,'#377b8f');for(let i=0;i<35;i++){let a=rand()*Math.PI*2,r=Math.sqrt(rand())*30;rect(b,470+Math.cos(a)*r,350+Math.sin(a)*r*.53,2+i%4,1,'#b0e1dd70');}ellipse(b,470,349,17,10,'#b5d9d5');rect(b,465,329,10,23,'#c9c4b2');ellipse(b,470,328,19,7,'#d5d0bd');ellipse(b,470,325,12,4,'#6db4bd');rect(b,469,312,2,13,'#b8e7e2');
const lamps=[[300,235],[660,235],[300,445],[660,445],[415,215],[545,215]];for(let [x,y] of lamps){rect(b,x-2,y,5,28,'#4c3830');rect(b,x-7,y-10,15,13,'#3d3230');rect(b,x-4,y-7,9,8,'#ffd27b');rect(b,x-9,y-12,19,3,'#544034')}
// Decorative gardens, stone edges, and small scenery; all outside main walkways.
function flowerBed(x,y){rect(b,x,y,44,22,'#433a29');rect(b,x+2,y+2,40,18,'#6f533b');for(let i=0;i<12;i++){let xx=x+5+(i%6)*6,yy=y+6+Math.floor(i/6)*8;rect(b,xx,yy,2,5,'#3d7446');rect(b,xx-2,yy-1,5,3,['#e2bd68','#c57083','#eee0ac'][i%3]);}}
for(let [x,y] of [[82,213],[190,213],[721,214],[815,214],[84,482],[190,482],[710,482],[815,482]])flowerBed(x,y);
function bench(x,y){rect(b,x,y+7,38,4,'#513e31');rect(b,x+3,y+10,4,8,'#46382d');rect(b,x+31,y+10,4,8,'#46382d');rect(b,x,y,38,5,'#ba915b');rect(b,x,y+5,38,2,'#825b3c');}
bench(350,287);bench(565,287);bench(350,408);bench(565,408);
for(let [x,y] of [[270,215],[680,215],[270,470],[680,470]]){ellipse(b,x,y+3,10,4,'#243e2a');rect(b,x-7,y-12,14,15,'#8a6037');rect(b,x-8,y-11,16,3,'#5b4834');rect(b,x-8,y-2,16,3,'#5b4834');ellipse(b,x,y-12,7,3,'#c59b60');}
function fence(x,y,n){for(let i=0;i<n;i++){let xx=x+i*14;rect(b,xx,y,4,17,'#61452f');rect(b,xx+1,y,2,15,'#ac8255');if(i<n-1){rect(b,xx+4,y+4,10,3,'#997045');rect(b,xx+4,y+10,10,3,'#765338');}}}
for(const [x,y,n] of [[78,52,12],[705,55,12],[80,655,12],[705,655,12]])fence(x,y,n);
function crate(x,y){rect(b,x,y,18,17,'#49382b');rect(b,x+2,y+2,14,13,'#a7814e');rect(b,x+3,y+7,12,2,'#6e4e32');rect(b,x+4,y+3,2,10,'#d1a46b');rect(b,x+12,y+3,2,10,'#d1a46b');}
for(const [x,y] of [[252,194],[252,213],[681,189],[681,208],[251,494],[683,494]])crate(x,y);
// Painted shutters and roof ridge trim, baked into the existing base layer.
for(const [x,y,w,h] of [[70,70,170,125],[380,55,200,145],[700,75,170,125],[75,510,165,130],[700,510,165,130]]){
 for(const xx of [x+20,x+w-39]){for(const side of [-6,21]){rect(b,xx+side,y+h-46,5,18,'#493d37');rect(b,xx+side+1,y+h-45,3,15,'#98764e');for(let k=0;k<3;k++)rect(b,xx+side+1,y+h-42+k*5,3,1,'#564438');}}
 poly(b,[[x+w/2-4,y-17],[x+w/2,y-21],[x+w/2+4,y-17],[x+w/2,y-13]],'#d0a16e');
}
// Static world details and cached nighttime lighting.
for(const [x,y,w,h] of [[70,70,170,125],[380,55,200,145],[700,75,170,125],[75,510,165,130],[700,510,165,130]]){
 for(let i=5;i<w-5;i+=12){rect(b,x+i,y+h-6,10,5,'#605b53');rect(b,x+i,y+h-6,9,1,'#b5a58a');}
 rect(b,x+w/2-16,y+h,32,4,'#82796c');rect(b,x+w/2-20,y+h+4,40,3,'#a99a80');
 for(const xx of [x+20,x+w-39]){rect(b,xx-3,y+h-52,26,3,'#674533');rect(b,xx-3,y+h-25,26,3,'#d0a36d');}
}
for(let i=0;i<650;i++){let x=12+rand()*936,y=12+rand()*696;if(!(x<55||x>905||y<35||y>680))continue;rect(b,x,y,2,5,['#72934f','#91a45a','#294c35'][i%3]);}
// A stone border and small flower planters around the central square.
for(const [x,y] of [[325,269],[603,269],[325,400],[603,400]]){rect(b,x,y,22,16,'#493c30');rect(b,x+2,y+2,18,12,'#765b42');for(let i=0;i<8;i++){let xx=x+3+rand()*16,yy=y+3+rand()*9;rect(b,xx,yy,1,4,'#315e32');rect(b,xx-1,yy-1,3,2,['#df9c9e','#f5d28a','#eee5ca'][i%3]);}}
// Original hand-authored decorative roof and garden details, cached in the world layer.
for(const [x,y,w,h] of [[70,70,170,125],[380,55,200,145],[700,75,170,125],[75,510,165,130],[700,510,165,130]]){
 const mid=x+w/2;
 // Follow the existing roof triangle, leaving its outline and chimney intact.
 for(let row=0;row<8;row++){const yy=y-15+row*7,half=(yy-y+18)*(w/2+8)/60;for(let xx=mid-half+3+(row%2)*5;xx+10<mid+half-2;xx+=11){if(xx>x+w-40&&xx<x+w-17&&yy<y+20)continue;rect(b,xx,yy,9,1,'#ffdbac38');rect(b,xx+9,yy+1,1,4,'#30223350');rect(b,xx,yy+5,9,1,'#30223350');}}
 // Timber braces, shutters, planters, brass door hardware.
 for(const xx of [x+20,x+w-39]){rect(b,xx-7,y+h-46,5,16,'#4e392b');rect(b,xx+22,y+h-46,5,16,'#4e392b');for(let j=0;j<3;j++){rect(b,xx-6,y+h-44+j*5,3,1,'#b28a5a');rect(b,xx+23,y+h-44+j*5,3,1,'#b28a5a');}rect(b,xx-3,y+h-23,26,6,'#5c3829');for(let j=0;j<6;j++){rect(b,xx+j*4,y+h-25,2,4,'#467744');rect(b,xx+j*4-1,y+h-27,3,2,['#efb5ad','#f1cf79','#e7e5b5'][j%3]);}}
 rect(b,mid-13,y+h-41,26,3,'#d0a36d');rect(b,mid-11,y+h-10,22,2,'#bd9664');
}
// Distinct public hall banner; visual only, no role information.
for(const xx of [392,550]){rect(b,xx,107,18,29,'#422d36');rect(b,xx+2,109,14,24,'#884345');poly(b,[[xx+2,133],[xx+9,140],[xx+16,133]],'#884345');rect(b,xx+8,113,2,13,'#ebcd91');rect(b,xx+5,117,8,2,'#ebcd91');}
// Path-edge tufts and clustered wildflowers outside the crossing.
for(const [gx,gy] of [[48,218],[284,186],[678,160],[895,221],[45,471],[285,560],[675,561],[902,479]]){for(let j=0;j<19;j++){const xx=gx+Math.floor(rand()*24)-12,yy=gy+Math.floor(rand()*18)-9;rect(b,xx,yy,2,4,'#2e5331');rect(b,xx-1,yy-1,3,2,['#e4b867','#d88fa2','#e5ddac'][j%3]);}}
// Landmark-specific architectural silhouettes, cached with the world.
for(const [x,y,w,h] of [[70,70,170,125],[700,75,170,125],[75,510,165,130],[700,510,165,130]]){
 const mid=x+w/2;poly(b,[[mid-19,y+35],[mid,y+12],[mid+19,y+35]],'#3e3030');poly(b,[[mid-14,y+31],[mid,y+16],[mid+14,y+31]],'#a47857');rect(b,mid-8,y+26,16,14,'#4a332b');rect(b,mid-5,y+29,10,8,'#f6cd83');rect(b,mid-1,y+29,2,8,'#805a3b');
}
ellipse(b,480,92,15,15,'#3f3032');ellipse(b,480,92,12,12,'#c7a46c');ellipse(b,480,92,9,9,'#f6dfaf');rect(b,479,86,2,7,'#5b4738');rect(b,480,92,5,2,'#5b4738');
const nightBase=document.createElement('canvas');nightBase.width=W;nightBase.height=H;const nb=nightBase.getContext('2d');nb.imageSmoothingEnabled=false;nb.drawImage(base,0,0);rect(nb,0,0,W,H,'#142341a8');
for(const [x,y] of lamps){const g=nb.createRadialGradient(x,y,2,x,y,62);g.addColorStop(0,'#ffd38f99');g.addColorStop(.35,'#ffba6555');g.addColorStop(1,'#ffcc7a00');nb.fillStyle=g;nb.fillRect(x-62,y-62,124,124);}
// Prefer replaceable PNG assets; preserve the existing layer if loading fails.
const worldAssets={day:null,night:null};
if(typeof Image!=='undefined')for(const key of ['day','night']){const image=new Image();image.onload=()=>{if(image.naturalWidth===W&&image.naturalHeight===H)worldAssets[key]=image};image.src=`/assets/${key}.png`;}
// Cached transparent ornament layer: works over both PNG assets and fallback.
const ornaments={};
for(const night of [false,true]){
 const layer=document.createElement('canvas');layer.width=W;layer.height=H;
 const oc=layer.getContext('2d');oc.imageSmoothingEnabled=false;
 const stone=night?'#778798':'#c4b28d', shadow=night?'#26394c':'#6e6251';
 // Decorative paving inlays, not physical obstacles.
 for(const [x,y] of [[385,320],[555,320],[385,385],[555,385]]){
  poly(oc,[[x,y-8],[x+12,y],[x,y+8],[x-12,y]],shadow);
  poly(oc,[[x,y-5],[x+8,y],[x,y+5],[x-8,y]],stone);
  rect(oc,x-2,y-1,4,2,shadow);
 }
 // Fine highlights around the existing fountain.
 for(let i=0;i<12;i++){const a=i*Math.PI/6;rect(oc,470+Math.cos(a)*49,352+Math.sin(a)*29,3,2,stone);}
 // Small ornamental pavement studs: cached, non-interactive, outside player layer.
 for(const x of [340,620])for(const y of [285,410]){
  rect(oc,x-5,y-2,10,4,shadow);rect(oc,x-3,y-1,6,2,stone);
 }
 // Fountain rim accents with a restrained night palette.
 for(const x of [438,502]){rect(oc,x,350,4,2,night?'#88aab7':'#d0e5cf');rect(oc,x+1,352,2,1,shadow);}
 // Engraved stone compass details and weathered seams, no collision changes.
 for(const [x,y] of [[385,320],[555,320],[385,385],[555,385]]){
  rect(oc,x-1,y-5,2,3,shadow);rect(oc,x-1,y+2,2,3,shadow);
  rect(oc,x-7,y,3,1,shadow);rect(oc,x+4,y,3,1,shadow);
 }
 for(const x of [340,620])for(const y of [285,410]){
  rect(oc,x-4,y-2,2,1,night?'#a0b4bd':'#e8d5ac');
  rect(oc,x+2,y+1,2,1,shadow);
 }
 ornaments[night?'night':'day']=layer;
}
let hallImage=null;if(typeof Image!=='undefined'){const im=new Image();im.onload=()=>hallImage=im;im.src='/assets/hall-interior.svg';}
function atmosphere(c,t,night){for(let i=0;i<24;i++){const x=(i*137+Math.sin(t/2200+i)*12+960)%960,y=(i*83+Math.cos(t/1800+i)*9+720)%720;let a=.25+.2*Math.sin(t/400+i);rect(c,x,y,night?2:1,2,night?`rgba(255,222,134,${a})`:`rgba(255,245,204,${a})`);}for(let i=0;i<8;i++){let a=t/480+i*.785;rect(c,470+Math.cos(a)*29,351+Math.sin(a)*15,3,1,night?'#83b9c4':'#c3eeeb');}}
const colors=['#537ab5','#a95d45','#9271af','#b18a40','#4c8e72','#a85571','#717c91','#9a713d'];
export function draw(c,state,t,options={effects:true}){c.clearRect(0,0,c.canvas.width,c.canvas.height);c.save();const cw=c.canvas.width,ch=c.canvas.height,me=state?.players.find(p=>p.id===state.me);const inside=zoneOf(me)==='hall', ww=inside?640:W, hh=inside?400:H;const scale=Math.max(cw/ww,ch/hh,Math.min(cw/650,ch/420));const vw=cw/scale,vh=ch/scale;const cx=Math.max(0,Math.min(ww-vw,(me?.rx??me?.x??480)-vw/2));const cy=Math.max(0,Math.min(hh-vh,(me?.ry??me?.y??360)-vh/2));c.imageSmoothingEnabled=false;c.scale(scale,scale);c.translate(-cx,-cy);let night=state?.phase==='night';if(inside){if(hallImage)c.drawImage(hallImage,0,0,640,400);else rect(c,0,0,640,400,'#76513b');}else {c.drawImage(night?(worldAssets.night||nightBase):(worldAssets.day||base),0,0);c.drawImage(ornaments[night?'night':'day'],0,0);}if(!inside&&!night&&options.effects){for(let i=0;i<5;i++){let a=t/600+i*1.25;rect(c,469+Math.sin(a)*25,350+Math.cos(a)*12,4,2,'#b8e5df');}}
if(!inside&&options.effects)atmosphere(c,t,night);
for(const p of [...(state?.players||[])].sort((a,b)=>(a.ry??a.y)-(b.ry??b.y))){if(!sameZone(me,p)||(!p.alive&&state.alive))continue;let x=Math.round(p.rx??p.x),y=Math.round(p.ry??p.y);c.save();if(!p.alive)c.globalAlpha=.4;ellipse(c,x,y+2,12,5,'#18281d90');if(p.id===state.me){c.strokeStyle='#9ff5db';c.lineWidth=2;c.beginPath();c.ellipse(x,y+2,14,6,0,0,Math.PI*2);c.stroke();}character(c,p,x,y,t);drawPlayerLabel(c,p.name,x,y,{self:p.id===state.me,online:p.online!==false});const emote=visibleEmote(state.phase,p);if(emote){c.font='bold 12px system-ui';c.strokeText(emotes[emote.id],x,y-72);c.fillStyle='#ffe3a0';c.fillText(emotes[emote.id],x,y-72);}c.restore();}c.restore();if(!inside)drawMinimap(c,state);}

// Minimap reveals only the local player's position. Static geometry is rasterized once
// per DPR and reused; only the local-player marker is drawn on each animation frame.
let minimapLayer=null;
function getMinimapLayer(dpr){if(typeof document==='undefined'||!document.createElement)return null;const key=Math.round(dpr*1000);if(minimapLayer?.key===key)return minimapLayer.canvas;const canvas=document.createElement('canvas');canvas.width=Math.round(108*dpr);canvas.height=Math.round(81*dpr);const ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false;const sx=canvas.width/W,sy=canvas.height/H;rect(ctx,0,0,canvas.width,canvas.height,'#365340');rect(ctx,0,255*sy,canvas.width,170*sy,'#9b8b71');rect(ctx,320*sx,0,320*sx,canvas.height,'#9b8b71');for(const [a,b,ww,hh] of [[70,70,170,125],[380,55,200,145],[700,75,170,125],[75,510,165,130],[700,510,165,130]])rect(ctx,a*sx,b*sy,ww*sx,hh*sy,'#67464a');ellipse(ctx,470*sx,350*sy,5*dpr,3*dpr,'#6db4bd');minimapLayer={key,canvas};return canvas;}
export function drawMinimap(c,state){if(!state||state.phase==='lobby'||(c.canvas.clientWidth||c.canvas.width)<600||(c.canvas.clientHeight||c.canvas.height)<350)return;const dpr=c.canvas.clientWidth?c.canvas.width/c.canvas.clientWidth:1;const w=108*dpr,h=81*dpr,x=c.canvas.width-w-14*dpr,y=115*dpr,sx=w/W,sy=h/H;c.save();rect(c,x-4,y-4,w+8,h+8,'#171b26ee');const layer=getMinimapLayer(dpr);if(layer)c.drawImage(layer,x,y,w,h);else{rect(c,x,y,w,h,'#365340');rect(c,x,y+255*sy,w,170*sy,'#9b8b71');rect(c,x+320*sx,y,320*sx,h,'#9b8b71');for(const [a,b,ww,hh] of [[70,70,170,125],[380,55,200,145],[700,75,170,125],[75,510,165,130],[700,510,165,130]])rect(c,x+a*sx,y+b*sy,ww*sx,hh*sy,'#67464a');ellipse(c,x+470*sx,y+350*sy,5*dpr,3*dpr,'#6db4bd');}const me=state.players.find(p=>p.id===state.me);if(me)ellipse(c,x+me.x*sx,y+me.y*sy,3*dpr,3*dpr,'#f9df91');c.restore();}

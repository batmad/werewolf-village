// Original pixel sprites: eight outfits, four directions, four walking frames.
const colors=['#527eae','#b45b49','#8b70b0','#b99549','#46866d','#a85a80','#77889c','#996b43'];
const hair=['#51332d','#322a29','#c18b49','#594035','#342c32','#813e35','#c2b4a0','#624936'];
const sheet=document.createElement('canvas');sheet.width=24*16;sheet.height=36*8;const c=sheet.getContext('2d');
for(let s=0;s<8;s++)for(let d=0;d<4;d++)for(let f=0;f<4;f++){
const ox=(d*4+f)*24,oy=s*36;const R=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(ox+x,oy+y,w,h)};let step=[0,2,0,-2][f],bob=f%2;const r=(x,y,w,h,col)=>R(x,y+bob,w,h,col);let edge='#28232d',skin='#e9b88a',coat=colors[s];
R(6,25+step,5,7,edge);R(13,25-step,5,7,edge);R(7,25+step,3,4,'#63534e');R(14,25-step,3,4,'#63534e');R(5,30+step,6,2,'#302c30');R(13,30-step,6,2,'#302c30');
r(5,14,14,12,edge);r(6,15,12,10,coat);r(7,15,10,2,'#ffffff35');r(7,16,2,7,'#ffffff30');r(15,16,2,8,'#00000035');r(6,23,12,2,'#4b3932');r(11,23,2,2,'#d7b773');r(7,16,4,1,'#d3b486');r(13,16,4,1,'#d3b486');r(10,17,1,5,'#e0c39380');r(13,17,1,5,'#e0c39380');r(11,17,2,5,'#30262e55');r(8,19,2,2,'#e0c393');r(15,20,1,2,'#382b2d66');r(3,16,4,8,edge);r(4,17,2,5,coat);r(4,22,2,3,skin);r(17,16,4,8,edge);r(18,17,2,5,coat);r(18,22,2,3,skin);
// Larger, rounded chibi head, distinctive hair silhouette and expressive eyes.
r(6,1,12,2,edge);r(3,3,18,10,edge);r(5,13,14,3,edge);r(4,5,16,8,skin);r(6,13,12,2,skin);r(6,5,10,3,'#f4c99e');r(5,2,14,4,hair[s]);r(4,4,16,3,hair[s]);r(4,6,3,4,hair[s]);r(17,6,3,4,hair[s]);r(6,3,9,1,'#ffffff38');
if(s%3===0){r(8,5,4,3,hair[s]);}else if(s%3===1){r(14,5,4,4,hair[s]);}else{r(7,5,3,4,hair[s]);r(11,5,5,2,hair[s]);}
if(d===3){r(5,5,14,9,hair[s]);r(7,5,3,7,'#ffffff22');r(15,8,3,6,'#00000025');}else if(d===1||d===2){const left=d===1;r(left?13:5,6,6,8,hair[s]);r(left?6:15,9,2,3,edge);r(left?6:15,9,1,1,'#fff3df');r(left?4:19,11,1,2,skin);}else{for(const x of [7,15]){r(x,9,2,3,edge);r(x,9,1,1,'#fff3df');r(x-1,13,3,1,'#ce907d');}r(11,13,2,1,'#995d54');}
// Accessories are cosmetic only, never tied to roles.
if(s===2||s===7){r(5,1,14,3,'#524034');r(3,4,18,2,'#c9ab73');}if(s===4){r(3,4,3,8,'#285847');r(18,4,3,8,'#285847');r(6,1,12,3,coat);}if(s===5){r(17,3,3,3,'#f5d48a');r(18,2,1,5,'#e6a0a7');}}
let atlas=sheet,frameW=24,frameH=36;
if(typeof Image!=='undefined'){const image=new Image();image.onload=()=>{if(image.naturalWidth===768&&image.naturalHeight===576){atlas=image;frameW=48;frameH=72}};image.src='/assets/characters.png';}
// Validate cosmetic indices before selecting the sprite cell.
export function character(ctx,p,x,y,t){
 const d=Number.isInteger(p.direction)&&p.direction>=0&&p.direction<4?p.direction:0;
 const skin=Number.isInteger(p.skin)&&p.skin>=0&&p.skin<8?p.skin:0;
 const f=p.alive!==false&&p.moving?(Number.isInteger(p.walkFrame)&&p.walkFrame>=0&&p.walkFrame<4?p.walkFrame:Number.isFinite(t)?Math.floor(Math.max(0,t)/115)%4:0):0;
 ctx.drawImage(atlas,(d*4+f)*frameW,skin*frameH,frameW,frameH,x-18,y-50,36,54);
}

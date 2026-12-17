import {zoneOf,hallBlocked} from './public/interior.js';
// Authoritative movement: bounded elapsed time, finite numeric inputs and swept collision.
export const obstacles=Object.freeze([[70,70,170,125],[380,55,200,145],[700,75,170,125],[75,510,165,130],[700,510,165,130],[420,310,100,80]].map(Object.freeze));
export function validDirection(dx,dy){return typeof dx==='number'&&typeof dy==='number'&&Number.isFinite(dx)&&Number.isFinite(dy)&&Math.abs(dx)<=2&&Math.abs(dy)<=2;}
export function blocked(x,y){return obstacles.some(([a,b,w,h])=>x>a-10&&x<a+w+10&&y>b-10&&y<b+h+10);}
export function movePlayer(p,dx,dy,now){if(!validDirection(dx,dy))throw new TypeError('Invalid direction');const dt=Math.max(0,Math.min(.25,(now-p.moveAt)/1000||0)),mag=Math.max(1,Math.hypot(dx,dy));const sx=dx/mag*150*dt,sy=dy/mag*150*dt;const steps=Math.max(1,Math.ceil(Math.hypot(sx,sy)/4));let {x,y}=p;const hall=zoneOf(p)==='hall', obstacle=hall?hallBlocked:blocked;for(let i=0;i<steps;i++){const nx=Math.max(24,Math.min(hall?608:936,x+sx/steps)),ny=Math.max(hall?168:24,Math.min(hall?376:696,y+sy/steps));if(!obstacle(nx,y))x=nx;if(!obstacle(x,ny))y=ny;}return {x,y,moveAt:Math.max(now,p.moveAt)};}

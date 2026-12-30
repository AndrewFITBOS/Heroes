// Walls, floors and bullets: what is solid and where
import {V3,clamp} from './util.js';import {terrain} from './land.js';
/* ---------- collision ---------- */
const GC=16,GRID=new Map();export const BOXES=[];
const key=(i,j)=>(i+512)*1024+(j+512);
export function addBox(x0,x1,y0,y1,z0,z1,o){const b={x0,x1,y0,y1,z0,z1,...o,id:BOXES.length,q:0};BOXES.push(b);
  for(let i=Math.floor(x0/GC);i<=Math.floor(x1/GC);i++)for(let j=Math.floor(z0/GC);j<=Math.floor(z1/GC);j++){const k=key(i,j);let c=GRID.get(k);if(!c)GRID.set(k,c=[]);c.push(b);}return b;}
let QID=0;
export function near(x,z,r,out){out.length=0;QID++;for(let i=Math.floor((x-r)/GC);i<=Math.floor((x+r)/GC);i++)for(let j=Math.floor((z-r)/GC);j<=Math.floor((z+r)/GC);j++){const c=GRID.get(key(i,j));if(c)for(const b of c)if(b.q!==QID&&!b.off){b.q=QID;out.push(b);}}return out;}
/* the stone bridge over the Alder */
export const BRG={x0:92,x1:150,z:0,w:4.2};export const bridgeY=x=>{const t=(x-BRG.x0)/(BRG.x1-BRG.x0);return 4.6+3.4*Math.sin(Math.PI*clamp(t,0,1));};
function bridgeAt(x,z){return x>BRG.x0-1&&x<BRG.x1+1&&Math.abs(z-BRG.z)<BRG.w?bridgeY(x):null;}
export function ground(x,z,y=1e9){let h=terrain(x,z);const b=bridgeAt(x,z);if(b!==null&&b<=y+1.2&&b>h)h=b;return h;}
const tmp=[];
/** top of whatever is under a point, not higher than y+step */
export function floorAt(x,z,y,step=.55,r=.28){let h=ground(x,z,y);near(x,z,r,tmp);for(const b of tmp)if(x>b.x0-r&&x<b.x1+r&&z>b.z0-r&&z<b.z1+r&&b.y1<=y+step&&b.y1>h)h=b.y1;return h;}
/** push a standing cylinder out of walls */
export function collide(p,r,h,step=.55){let hit=false;near(p.x,p.z,r+.5,tmp);for(let k=0;k<2;k++)for(const b of tmp){if(b.y1<=p.y+step||b.y0>=p.y+h)continue;const cx=clamp(p.x,b.x0,b.x1),cz=clamp(p.z,b.z0,b.z1);let dx=p.x-cx,dz=p.z-cz,d=dx*dx+dz*dz;if(d>=r*r)continue;hit=true;
    if(d>1e-8){d=Math.sqrt(d);const m=(r-d)/d;p.x+=dx*m;p.z+=dz*m;}else{const a=p.x-b.x0,c=b.x1-p.x,e=p.z-b.z0,f=b.z1-p.z,m=Math.min(a,c,e,f);if(m===a)p.x=b.x0-r;else if(m===c)p.x=b.x1+r;else if(m===e)p.z=b.z0-r;else p.z=b.z1+r;}}return hit;}
export function ceilAt(x,z,y,r=.25){let c=1e9;near(x,z,r,tmp);for(const b of tmp)if(x>b.x0-r&&x<b.x1+r&&z>b.z0-r&&z<b.z1+r&&b.y0>=y&&b.y0<c)c=b.y0;return c;}
const RN=new V3();
/** ray against boxes and ground; returns distance (max if clear); RAYN holds the normal */
export const RAYN=RN;
export function ray(o,d,max,noGround){let best=max;RN.set(0,1,0);QID++;const q=QID;let i=Math.floor(o.x/GC),j=Math.floor(o.z/GC);const si=d.x>0?1:-1,sj=d.z>0?1:-1,tx=Math.abs(d.x)<1e-9?1e9:GC/Math.abs(d.x),tz=Math.abs(d.z)<1e-9?1e9:GC/Math.abs(d.z);
  let mx=Math.abs(d.x)<1e-9?1e9:((d.x>0?(i+1)*GC:i*GC)-o.x)/d.x,mz=Math.abs(d.z)<1e-9?1e9:((d.z>0?(j+1)*GC:j*GC)-o.z)/d.z,t=0;const ix=1/(d.x||1e-9),iy=1/(d.y||1e-9),iz=1/(d.z||1e-9);
  while(t<best){const c=GRID.get(key(i,j));if(c)for(const b of c){if(b.q===q||b.off)continue;b.q=q;const a0=(b.x0-o.x)*ix,a1=(b.x1-o.x)*ix,b0=(b.y0-o.y)*iy,b1=(b.y1-o.y)*iy,c0=(b.z0-o.z)*iz,c1=(b.z1-o.z)*iz;
      const nx=Math.min(a0,a1),ny=Math.min(b0,b1),nz=Math.min(c0,c1),n=Math.max(nx,ny,nz),f=Math.min(Math.max(a0,a1),Math.max(b0,b1),Math.max(c0,c1));if(n<=f&&f>0&&n>0&&n<best){best=n;n===nx?RN.set(-si,0,0):n===ny?RN.set(0,d.y>0?-1:1,0):RN.set(0,0,-sj);}}
    if(mx<mz){t=mx;mx+=tx;i+=si;}else{t=mz;mz+=tz;j+=sj;}}
  if(!noGround&&(d.y<.3||o.y<120)){let s=0,st=2;const lim=best;while(s<lim){s=Math.min(lim,s+st);const y=o.y+d.y*s;if(y<ground(o.x+d.x*s,o.z+d.z*s,y+.8)){let a=s-st,b=s;for(let k=0;k<7;k++){const m=(a+b)/2,yy=o.y+d.y*m;yy<ground(o.x+d.x*m,o.z+d.z*m,yy+.8)?b=m:a=m;}if(b<best){best=b;RN.set(0,1,0);}break;}st=Math.min(9,st*1.12);if(y>450&&d.y>0)break;}}
  return best;}
const _a=new V3(),_d=new V3();
export function los(ax,ay,az,bx,by,bz){_a.set(ax,ay,az);_d.set(bx-ax,by-ay,bz-az);const L=_d.length();if(L<.01)return true;_d.divideScalar(L);return ray(_a,_d,L)>=L-.05;}
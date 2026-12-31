// Playing with friends. The party leader's game runs the soldiers and the mission; everyone else sees them and fights them.
import * as THREE from 'three';
import {V3,clamp,lerp,ang,ss} from './util.js';
import {floorAt} from './collide.js';
import {Human,Horse} from './actors.js';
import {GUNS,SKINS,HORSES,CAMOS} from './defs.js';
import {SND,EXT} from './fx.js';
import * as GM from './game.js';import {G,P,HOOK} from './game.js';
import * as N from './net.js';
let scene,fx,SV,cam;const f2=v=>Math.round(v*100)/100,h=(n,...a)=>HOOK[n]&&HOOK[n](...a),v3=a=>new V3(+a[0]||0,+a[1]||0,+a[2]||0),A=new V3();
export function init(o){({scene,fx,SV,cam}=o);}
export const cast=m=>N.cast(m);
let sT=0,bT=0,gm=new Map(),known=new Set(),shots=[],hzT=0;
/* ---------- the other players ---------- */
class Mate{constructor(p){Object.assign(this,{code:p.c,name:p.n,isP:1,team:0,pos:P.pos.clone(),to:P.pos.clone(),vel:new V3(),yaw:0,ty:0,pitch:0,cr:0,dead:false,on:null,aim:0,rl:0,air:0,tw:0,gk:'rifle',fd:0,alive:true});this.h=new Human(p.k&&p.k.s);this.camo=p.k&&p.k.m;this.h.hold('rifle',this.camo);scene.add(this.h.root);this.hz={h:new Horse(p.k&&p.k.h),pos:P.pos.clone(),to:P.pos.clone(),yaw:0,ty:0,sp:0,tn:0,air:0};scene.add(this.hz.h.root);this.hz.h.root.visible=false;}
  read(m){this.seen=1;this.to.copy(v3(m.p));if(this.to.distanceTo(this.pos)>14)this.pos.copy(this.to);this.vel.set(+m.v[0]||0,0,+m.v[1]||0);this.ty=+m.y||0;this.pitch=+m.i||0;this.tw=+m.w||0;const f=m.q|0,on=!!(f&1),d=!!(f&2);if(d!==this.dead){this.dead=d;this.fd=0;}this.crT=f&4?1:0;this.air=f&8;this.aim=f&16;this.rl=f&32;if(GUNS[m.g]&&m.g!==this.gk){this.gk=m.g;this.h.hold(m.g,this.camo);}
    const q=this.hz;if(m.h){q.to.copy(v3(m.h));if(q.to.distanceTo(q.pos)>16)q.pos.copy(q.to);q.ty=+m.h[3]||0;q.sp=+m.h[4]||0;q.air=m.h[5]|0;q.tn=+m.h[6]||0;q.h.root.visible=true;}
    if(on&&!this.on){this.on=q;scene.remove(this.h.root);q.h.body.add(this.h.root);this.h.root.position.set(0,.75,.06);this.h.root.rotation.set(0,0,0);}else if(!on&&this.on)this.off();}
  off(){this.on.h.body.remove(this.h.root);scene.add(this.h.root);this.on=null;}
  tick(dt){const k=1-Math.exp(-dt*12),q=this.hz,s=Math.sin(q.yaw),c=Math.cos(q.yaw);q.to.x+=s*q.sp*dt;q.to.z+=c*q.sp*dt;q.pos.lerp(q.to,k);q.yaw+=ang(q.ty-q.yaw)*k;q.h.update(dt,{v:q.sp,turn:q.tn*.8,air:q.air,pitch:0});q.h.lod(q.pos.distanceTo(cam.position));q.h.root.position.copy(q.pos);q.h.root.rotation.set(0,q.yaw,0);const b=(q.h.ph*4)|0;if(b!==this.bt&&Math.abs(q.sp)>.6&&!q.air){this.bt=b;const v=GM.vol(q.pos,90);if(v>.03)EXT.hoof(v,GM.side(q.pos));}
    this.cr=lerp(this.cr,this.crT||0,k);const d=this.pos.distanceTo(cam.position);if(this.on){this.pos.copy(q.pos);this.h.root.position.set(0,.75,.06);this.h.root.rotation.set(0,0,0);this.h.update(dt,{vx:0,vz:0,pose:'ride',aim:this.aim,tw:this.tw,gal:q.h.gal,gp:q.h.ph,pitch:this.aim?-this.pitch:0});this.h.lod(d);return;}
    if(this.dead){this.fd+=dt;this.pos.lerp(this.to,k);const u=ss(0,.6,this.fd);this.h.update(dt,{vx:0,vz:0,pose:'dead'});this.h.root.position.copy(this.pos);this.h.root.position.y+=.16*u;this.h.root.rotation.set(-1.48*u,this.yaw,0,'YXZ');return;}
    this.to.x+=this.vel.x*dt;this.to.z+=this.vel.z*dt;this.pos.lerp(this.to,k);this.yaw+=ang(this.ty-this.yaw)*k;const cs=Math.cos(this.yaw),sn=Math.sin(this.yaw);this.h.update(dt,{vx:this.vel.x*cs-this.vel.z*sn,vz:this.vel.x*sn+this.vel.z*cs,aim:this.aim&&!this.rl,pitch:-this.pitch,crouch:this.crT,air:this.air,reload:this.rl?.5:0});this.h.root.position.copy(this.pos);this.h.root.rotation.set(0,this.yaw,0);this.h.lod(d);this.st=(this.st||0)+this.vel.length()*dt;if(this.st>1.7){this.st=0;if(d<22)SND.step(.5*GM.vol(this.pos,24),GM.side(this.pos));}}
  gone(){if(this.on)this.off();this.dead=true;this.alive=false;this.h.dispose();this.hz.h.dispose();for(const b of G.bots)if(b.tg===this)b.tg=null;}}
export function begin(cfg){G.ix=cfg.ix||0;sT=bT=0;gm=new Map();known=new Set();shots=[];if(G.ix){const p=GM.clear(P.pos.x-G.ix*1.6,P.pos.z+G.ix*1.8);P.pos.copy(p);P.fy=p.y;}for(const p of N.NET.party)if(p.c!==N.NET.code)G.rem.push(new Mate(p));}
export function end(){for(const r of G.rem)r.gone();G.rem=[];gm.clear();G.ix=0;}
export function left(c){const i=G.rem.findIndex(r=>r.code===c);if(i>=0){h('hint',G.rem[i].name+' left',3);G.rem[i].gone();G.rem.splice(i,1);}}
const mate=c=>G.rem.find(r=>r.code===c);
/* ---------- telling the others ---------- */
export const hurtR=(e,d,o)=>N.to(e.code,{t:'hurt',d:f2(d),o:o?[f2(o.x),f2(o.y),f2(o.z)]:0});
export const died=()=>N.toHost({t:'died'}),use=()=>N.toHost({t:'use',n:G.step}),hit=(b,d,hd)=>N.toHost({t:'bh',i:b.i,d:f2(d),h:hd?1:0}),horseHit=(b,d)=>N.toHost({t:'hh',i:b.i,d:f2(d)});
export const lives=()=>{if(G.net)cast({t:'lives',n:G.lives});};
export function shot(who,m,e){if(who===P)cast({t:'sh',g:GM.cur().k,m:[f2(m.x),f2(m.y),f2(m.z)],e:[f2(e.x),f2(e.y),f2(e.z)]});else if(G.net==='host'&&who&&who.i!==undefined&&shots.length<16)shots.push([who.i,f2(e.x),f2(e.y),f2(e.z)]);}
export function grenade(p,v,team){if(G.net==='client'&&team!==0)return;cast({t:'gr',p:[f2(p.x),f2(p.y),f2(p.z)],v:[f2(v.x),f2(v.y),f2(v.z)],m:team});}
export function killed(b,mine,head,who,blast){cast({t:'bk',i:b.i,h:head?1:0,b:blast?1:0,k:mine?N.NET.code:who&&who.isP?who.code:'',w:mine?SV.name:who?who.name:'Blast'});}
/* ---------- every frame ---------- */
export function update(dt){for(const r of G.rem)r.tick(dt);sT-=dt;if(sT<=0){sT=.08;const q=P.on||G.horses.find(q=>q.mine),aim=P.ads>.3||P.shot<.6;cast({t:'p',p:[f2(P.pos.x),f2(P.pos.y),f2(P.pos.z)],v:[f2(P.vel.x),f2(P.vel.z)],y:f2(P.on?P.yaw:P.dead?P.h.root.rotation.y:P.by||P.yaw),i:f2(P.pitch),w:P.on?f2(clamp(ang(P.yaw-P.on.yaw),-1.9,1.9)):0,q:(P.on?1:0)|(P.dead?2:0)|(P.crouch?4:0)|(P.air?8:0)|(aim?16:0)|(P.rl?32:0),g:GM.cur().k,h:q?[f2(q.pos.x),f2(q.pos.y),f2(q.pos.z),f2(q.yaw),f2(q.sp),q.air?1:0,f2(q.tn)]:0});}
  if(G.net!=='host')return;bT-=dt;if(bT>0)return;bT=.1;const nw=[],L=[];for(const b of G.bots){if(!known.has(b.i)){known.add(b.i);nw.push([b.i,b.o]);}if(!b.alive&&b.dead>.6)continue;L.push([b.i,f2(b.pos.x),f2(b.pos.y),f2(b.pos.z),f2(b.yaw),f2(b.on?b.on.sp:b.vx),f2(b.vz),(b.alive?1:0)|(b.aN?2:0)|(b.cr>.4?4:0)|(b.on?8:0)|(b.safe?16:0)|(b.rl>0?32:0)|(b.pose&&!b.tg?64:0)|(b.tg||b.alert>G.t?128:0)|(b.on&&b.on.air?256:0),f2(b.pit||0),f2(b.tw||0),b.boss?Math.round(b.hp):0]);}
  if(nw.length)cast({t:'bn',L:nw});cast({t:'b',L,l:G.left,s:shots.splice(0)});}
/* ---------- soldiers on a friend's screen ---------- */
function born(i,o){if(gm.has(i)||!o)return;const b=GM.addBot({ghost:1,team:o.tm?1:0,skin:SKINS.some(s=>s.id===o.s)?o.s:'foe',gun:GUNS[o.k]?o.k:'rifle',x:0,z:0,name:N.cleanText(o.nm||'').slice(0,20),boss:o.bs,pose:o.ps==='idle'?'idle':'',horse:o.hr&&HORSES.some(q=>q.id===o.hr)?o.hr:''});b.i=i;b.to=new V3();b.ny=0;b.first=1;b.fv=0;if(b.on)b.on.bot=b;if(o.bs){G.boss=b;b.mhp=b.hp;}gm.set(i,b);}
function snap(m){const on=new Set();for(const q of m.L){const b=gm.get(q[0]);if(!b)continue;on.add(q[0]);b.to.set(q[1],q[2],q[3]);if(b.first||b.to.distanceTo(b.pos)>12){b.pos.copy(b.to);b.yaw=q[4];b.first=0;if(b.on)b.on.pos.copy(b.to);}b.ny=q[4];const f=q[7]|0;if(f&8){b.sp=q[5];b.vx=b.vz=0;}else{b.vx=q[5];b.vz=q[6];}b.fv=f;b.safe=f&16;b.pit=q[8];b.tw=q[9];b.tg=f&128?b:null;if(b.boss&&q[10]){b.hp=q[10];if(b.hp>b.mhp)b.mhp=b.hp;}if(!(f&1)&&b.alive)GM.drop(b);
    if(b.alive&&b.on&&!(f&8)){const h=b.on;b.on=null;h.rider=null;h.h.body.remove(b.h.root);scene.add(b.h.root);b.pos.copy(b.to);h.alive=false;h.fall=0;}}
  G.left=m.l|0;for(const [i,b] of gm)if(!on.has(i)){if(b.alive){if(b.on){b.on.h.dispose();G.horses.splice(G.horses.indexOf(b.on),1);b.on=null;}b.h.dispose();G.bots.splice(G.bots.indexOf(b),1);}gm.delete(i);}
  for(const s of (m.s||[]).slice(0,16)){const b=gm.get(s[0]);if(!b)continue;b.h.root.updateWorldMatrix(true,true);const mz=GM.muz(b.h,new V3()),e=v3(s.slice(1));const d=A.copy(e).sub(mz).normalize().clone();if(cam.position.distanceTo(mz)<170||cam.position.distanceTo(e)<120)fx.tracer(mz.clone(),e,0xffd9a0,.012);if(cam.position.distanceTo(mz)<160)fx.muzzle(mz,d,1);fx.impact(e,d.clone().negate(),false);b.h.kick=1;SND.shot(b.gk,GM.vol(b.pos,420)*.8,GM.side(b.pos));}}
export function ghosts(dt){const k=1-Math.exp(-dt*11);for(const b of G.bots.slice()){if(!b.to)continue;if(!b.alive){GM.updBot(b,dt);continue;}if(b.fl>0){b.fl-=dt;if(b.fl<=0)b.h.flash(0);}const d=b.pos.distanceTo(cam.position),f=b.fv;b.yaw+=ang(b.ny-b.yaw)*k;b.cr=lerp(b.cr,f&4?1:0,k);b.h.root.visible=d<420&&!b.first;
    if(b.on){const q=b.on;b.to.x+=Math.sin(b.yaw)*b.sp*dt;b.to.z+=Math.cos(b.yaw)*b.sp*dt;q.pos.lerp(b.to,k);q.yaw=b.yaw;q.sp=b.sp;q.air=f&256;b.pos.copy(q.pos);if(d<260)b.h.update(dt,{vx:0,vz:0,pose:'ride',aim:f&2,tw:b.tw,gal:q.h.gal,pitch:b.pit||0});b.h.lod(d);b.h.root.visible=true;continue;}
    b.to.x+=b.vx*dt;b.to.z+=b.vz*dt;b.pos.lerp(b.to,k);const r=b.h.root;r.position.copy(b.pos);r.rotation.set(0,b.yaw,0);if(d<260&&(d<90||(G.fr+b.i)%2===0)){const c=Math.cos(b.yaw),s=Math.sin(b.yaw);b.h.update(d<90?dt:dt*2,{vx:b.vx*c-b.vz*s,vz:b.vx*s+b.vz*c,aim:f&2,pitch:b.pit||0,crouch:f&4,reload:f&32?.5:0,pose:f&64?b.pose:'',noGun:f&64&&b.pose==='idle'});b.h.lod(d);}}}
/* ---------- what comes in ---------- */
export function recv(m,f){if(!G.on||!G.net)return;const r=mate(f),host=f===N.NET.host;
  if(r)switch(m.t){case'p':if(Array.isArray(m.p)&&Array.isArray(m.v))r.read(m);return;
    case'sh':{if(!GUNS[m.g]||!Array.isArray(m.m)||!Array.isArray(m.e))return;const a=v3(m.m),e=v3(m.e),d=e.clone().sub(a).normalize();if(cam.position.distanceTo(a)<200)fx.tracer(a.clone(),e,0xffd9a0,.012);fx.muzzle(a,d,1);r.h.kick=1;SND.shot(m.g,GM.vol(a,420)*.9,GM.side(a));if(G.net==='host')for(const b of G.bots)if(b.alive&&b.team===1&&b.pos.distanceTo(r.pos)<140)b.alert=G.t+12;return;}
    case'gr':if(Array.isArray(m.p)&&Array.isArray(m.v)&&!(m.m===1&&!host))GM.throwN(v3(m.p),v3(m.v),m.m===1?1:0,m.m===1?null:r,1);return;}
  if(G.net==='host'){if(!r)return;const b=m.i!==undefined?G.bots.find(b=>b.i===m.i):null;switch(m.t){case'bh':if(b)GM.hurtBot(b,clamp(+m.d||0,0,400),false,!!m.h,r);return;case'hh':if(b&&b.on)GM.hurtHorse(b.on,clamp(+m.d||0,0,300),1);return;case'died':if(G.cfg.diff)G.lives--;lives();h('hint',r.name+' is down',2);if(G.cfg.diff&&G.lives<=0&&G.cfg.mode!=='free')GM.finish(false,'Mission failed','Greywatch has no one left to send');return;case'use':if(G.use&&m.n===G.step){const u=G.use;G.use=null;cast({t:'used',n:G.step});u.act();}return;}return;}
  if(!host)return;switch(m.t){case'bn':for(const q of m.L||[])born(q[0],q[1]);return;case'b':if(Array.isArray(m.L))snap(m);return;case'hurt':GM.hurt(clamp(+m.d||0,0,200),m.o?v3(m.o):null);return;case'lives':G.lives=m.n|0;return;
    case'bk':{const b=gm.get(m.i);if(!b)return;if(b.alive)GM.drop(b);const me=m.k===N.NET.code;if(me)GM.credit(b,m.h,m.b);h('feed',me?'You':N.cleanText(m.w||'').slice(0,20),b.name,b.team,m.h);return;}
    case'step':for(let i=0;i<30&&G.step<m.n;i++)GM.next(1);return;case'used':G.use=null;if(m.n===G.step&&G.useA){const a=G.useA;G.useA=null;a();}return;case'shell':GM.shellAt(+m.x||0,+m.y||0,+m.z||0);return;case'fort':h('title','Raider Fort cleared','+150 Creed Coins');G.score.coins+=150;h('coins',150);SND.win();return;case'fin':GM.finish(!!m.win,String(m.title||'').slice(0,40),String(m.sub||'').slice(0,80));return;}}

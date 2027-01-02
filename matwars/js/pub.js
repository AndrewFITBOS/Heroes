// Anybody can watch: a shared list of who is wrestling right now, and a one-way picture of their match.
// Strangers can only watch. They never get your friend code, and there is no chat or voice here.
// One player's game keeps the list for everybody. If that player leaves, another game takes over by itself.
import {NET} from './net.js';
const DIR='matwars-v1-tvlist-',WID='matwars-v1-tvcam-',SLOTS=3,MAXV=12,rid=()=>[...crypto.getRandomValues(new Uint8Array(8))].map(b=>'abcdefghjkmnpqrstuvwxyz23456789'[b%31]).join('')+(Math.random()*1e6|0).toString(36);
export const okId=s=>/^[a-z0-9]{8,14}$/.test(s||'');
let O=null,me=null,up=false,slot=0,dc=null,D=null,ent=new Map(),busy=false,fails=0,idle=0,view=false,L=[],n=0,heard=0,lt=0;const my=rid(),fans=new Set(),W=new Map();
export const myId=()=>my,list=()=>L.filter(e=>e.i!==my),viewers=()=>fans.size;
/** o: info() what I am wrestling or null, hello(send) for a new viewer, got(id,msg), gone(id), clean(entry), changed() */
export function initPub(o){O=o;setInterval(beat,2000);}
export function setView(on){view=on;if(on)beat();}
/** to everybody watching me */
export function send(m){for(const c of fans)try{if(c.open)c.send(m);}catch(e){}}
const kill=p=>{try{p&&p.destroy();}catch(e){}},shut=c=>{try{c&&c.close();}catch(e){}};
const again=(p,ok)=>setTimeout(()=>{if(ok()&&!p.destroyed)try{p.reconnect();}catch(e){}},5000+Math.random()*3000);
function beat(){const T=Date.now();/* a closed game does not always say goodbye, so listen for silence */
  if(dc&&T-heard>9000){const c=dc;dc=null;shut(c);setTimeout(link,Math.random()*900);}if(!D&&L.length&&T-lt>25000){L=[];O.changed();}
  for(const c of [...fans])if(T-(c.hb||0)>12000){fans.delete(c);shut(c);O.changed();}else try{c.send({t:'hb'});}catch(e){}
  for(const [id,c] of [...W]){if(T-(c.hb||0)>12000)lose(id);else if(c.open)try{c.send({t:'hb'});}catch(e){}}
  const v=O.info(),PC=window.__FakePeer||window.Peer;/* keep the list going while other players still need it */const need=D&&[...ent.values()].some(e=>!e.me);if(!v&&!view&&!fans.size&&!need){if(++idle>8&&me){kill(D);kill(me);D=me=dc=null;up=busy=false;ent.clear();L=[];}else if(!me)return;}else idle=0;if(!PC||NET.why==='blocked'||idle>8)return;
  if(!me){const p=me=new PC(WID+my,{debug:0});p.on('open',()=>{if(me===p){up=true;link();}});p.on('connection',seat);p.on('disconnected',()=>again(p,()=>me===p));p.on('error',e=>{const t=e&&e.type;if(t==='peer-unavailable'){const x=String(e.message||'');if(x.includes(DIR))claim();else for(const [id] of W)if(x.includes(id))lose(id);}else if(t!=='network'&&t!=='disconnected'&&me===p&&!up){kill(p);me=null;}});return;}
  if(!up)return;n++;/* come back to the main list when it is free again */if(slot&&n%25===0){kill(D);D=null;shut(dc);dc=null;slot=0;busy=false;ent.clear();}
  const row=v?{...v,i:my}:null;if(D){if(row)ent.set(my,{v:row,t:Date.now(),me:1});else ent.delete(my);share();}else if(dc&&dc.open)try{dc.send({t:'up',v:row,sub:view?1:0});}catch(e){}else link();}
function link(){if(busy||D||!me||!up||dc&&dc.open)return;busy=true;const c=me.connect(DIR+slot,{reliable:true});if(!c){busy=false;return;}let ok=false;const late=setTimeout(()=>{if(!ok){shut(c);claim();}},7000);
  c.on('open',()=>{ok=true;clearTimeout(late);busy=false;fails=0;dc=c;heard=Date.now();const v=O.info();try{c.send({t:'up',v:v?{...v,i:my}:null,sub:view?1:0});}catch(e){}});
  c.on('data',m=>{if(!m||dc!==c)return;heard=Date.now();if(m.t==='list'&&Array.isArray(m.L))take(m.L);else if(m.t==='full'){dc=null;shut(c);slot=(slot+1)%SLOTS;}});const end=()=>{clearTimeout(late);if(dc===c){dc=null;setTimeout(link,300+Math.random()*1500);}};c.on('close',end);c.on('error',end);}
/* nobody is keeping the list, so this game does */
function claim(){if(D||!me)return;busy=true;const PC=window.__FakePeer||window.Peer,p=new PC(DIR+slot,{debug:0});p.on('open',()=>{if(!me){kill(p);return;}D=p;busy=false;fails=0;ent.clear();beat();});p.on('connection',c=>{if(ent.size>90){c.on('open',()=>{try{c.send({t:'full'});}catch(e){}setTimeout(()=>shut(c),800);});return;}const id=String(c.peer||'').startsWith(WID)?String(c.peer).slice(WID.length):'';if(!okId(id)){shut(c);return;}let k=0,sec=0;
      c.on('data',m=>{const s=Date.now()/5000|0;if(s!==sec){sec=s;k=0;}if(++k>8||!m||m.t!=='up')return;const v=O.clean(m.v);if(v)v.i=id;const was=ent.get(id);ent.set(id,{v,c,sub:!!m.sub,t:Date.now()});if(m.sub&&!(was&&was.sub))try{c.send({t:'list',L:rows()});}catch(e){}});const bye=()=>{const q=ent.get(id);if(q&&q.c===c)ent.delete(id);};c.on('close',bye);c.on('error',bye);});
  p.on('disconnected',()=>again(p,()=>D===p));p.on('error',()=>{if(D===p)return;kill(p);busy=false;if(++fails>=3){fails=0;slot=(slot+1)%SLOTS;}});}
const rows=()=>[...ent.values()].map(e=>e.v).filter(Boolean).sort((a,b)=>b.rt-a.rt).slice(0,40);
function share(){const now=Date.now();for(const [id,e] of ent)if(!e.me&&now-e.t>15000){shut(e.c);ent.delete(id);}const R=rows();take(R);for(const e of ent.values())if(e.c&&e.c.open)try{e.c.send(e.sub?{t:'list',L:R}:{t:'hb'});}catch(x){}}
function take(A){lt=Date.now();L=A.slice(0,40).map(O.clean).filter(e=>e&&okId(e.i));O.changed();}
/* somebody opened my match */
function seat(c){c.on('data',m=>{c.hb=Date.now();if(!m||m.t!=='watch'||fans.has(c))return;if(!O.info()||fans.size>=MAXV){try{c.send({t:'bye'});}catch(e){}return;}fans.add(c);O.hello(x=>{try{c.send(x);}catch(e){}});O.changed();});const bye=()=>{if(fans.delete(c))O.changed();};c.on('close',bye);c.on('error',bye);}
const lose=id=>{const c=W.get(id);if(!c)return;W.delete(id);shut(c);O.gone(id);};
/** start or stop watching a player from the list */
export function watch(id,on){if(!on){const c=W.get(id);W.delete(id);shut(c);return;}if(W.has(id)||!me||!up)return;const c=me.connect(WID+id,{reliable:true});if(!c)return;W.set(id,c);c.hb=Date.now();c.on('open',()=>{try{c.send({t:'watch'});}catch(e){}});c.on('data',m=>{c.hb=Date.now();if(W.get(id)===c&&m&&typeof m==='object'&&m.t!=='hb')O.got(id,m);});const end=()=>{if(W.get(id)===c)lose(id);};c.on('close',end);c.on('error',end);}
export const peekPub=()=>({my,up,slot,dir:!!D,linked:!!(dc&&dc.open),list:L,fans:fans.size,ent:ent.size});

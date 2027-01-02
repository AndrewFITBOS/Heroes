// The commentary booth: two announcers who keep talking to each other, and break off when something happens
import {audio,VOL} from './fx.js';
let J=null,B=null,A=null,out=null,cur=null,q=[],free=0,want=null,last={},cache=new Map(),run_=0,busy=false,stop=0;const NB={};
const b64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer,rnd=a=>a[Math.random()*a.length|0];
export async function loadVoice(){if(J)return;try{if(window.__V){B=b64(window.__VB);J=window.__V;return;}const [j,b]=await Promise.all([fetch('data/voice2.json?v=7').then(r=>r.json()),fetch('data/voice2.bin?v=7').then(r=>r.arrayBuffer())]);J=j;B=b;}catch(e){}}
export const nicks=()=>J?J.nick:[];
/** which recorded name fits this wrestler, if any */
export function nameOf(w){if(!J||!w)return null;if(w.call&&J.N[w.call])return w.call;const p=String(w.n||'').split(' '),t=s=>{s=s.toLowerCase();return Object.keys(J.N).find(k=>k.toLowerCase()===s);};return(p.length>1&&t(p[p.length-1]))||t(p[0])||null;}
/** fetch the recordings that say these wrestlers' names */
export async function names(ws){await loadVoice();if(!J)return;for(const w of ws){const n=nameOf(w);if(!n||NB[n])continue;try{NB[n]=window.__VN?b64(window.__VN[n]):await fetch('data/names/'+n.replace(/ /g,'-')+'.bin?v=7').then(r=>{if(!r.ok)throw 0;return r.arrayBuffer();});}catch(e){}}}
function clip(r,n){const k=(n||'')+r[0];if(cache.has(k))return cache.get(k);const p=A.decodeAudioData((n?NB[n]:B).slice(r[0],r[0]+r[1]));cache.set(k,p);p.catch(()=>cache.delete(k));if(cache.size>60)cache.delete(cache.keys().next().value);return p;}
/* What has been said lately, kept even after the game is closed. Nobody says the same thing twice until a good while later.
   need: the call has to be made, so if everything is recent take the one from longest ago. Otherwise it is better to say nothing */
let SD={};try{SD=JSON.parse(localStorage.getItem('matwars_said_v1'))||{};}catch(e){}let sT=0;
const note=k=>{SD[k]=Math.round(Date.now()/1000);if(!sT)sT=setTimeout(()=>{sT=0;const now=Date.now()/1000;for(const q in SD)if(now-SD[q]>7200)delete SD[q];try{localStorage.setItem('matwars_said_v1',JSON.stringify(SD));}catch(e){}},1500);};
const RARE={fast:45,upset:40,rally:40,shut:30,buzz:25,flurry:20,rank:25,under:20,fav:20,agree:12,tv:10};
const pick=(id,L,need,mins)=>{const now=Date.now()/1000,age=L.map((_,i)=>now-(SD[id+i]||0)),rest=(mins||12)*60;let f=age.map((a,i)=>i).filter(i=>age[i]>rest);if(!f.length){if(!need)return null;/* from the longest ago third */f=age.map((a,i)=>i).sort((a,b)=>age[b]-age[a]).slice(0,Math.max(1,Math.ceil(L.length/3)));}const i=rnd(f);note(id+i);return L[i];};
function setup(){A=audio();if(!A||!J||!VOL.voice)return false;if(!out){out=A.createGain();out.connect(A.destination);}out.gain.value=Math.min(1,VOL.sfx*1.25);return true;}
const NC={lead:'ld',esc:'es',back:'bk',lock:'lk',ank:'shot',hic:'shot',dbl:'shot',sgl:'shot',thr:'shot',td:'td',bigtd:'td',sprawl:'def',counter:'def'};
/* the same goes for lines with a name in them: how many minutes before this one about this wrestler can come back */
const NR={c1:25,c2:25,win:8},fresh=(n,c)=>{const k='n'+n+c;if(Date.now()/1e3-(SD[k]||0)<(NR[c]||3)*60)return false;note(k);return true;};
function line(who,k,w){const n=w&&nameOf(w);if(who==='P'&&n&&NB[n]&&NC[k]&&J.N[n][NC[k]]&&Math.random()<(k==='lead'?.7:.42)&&fresh(n,NC[k]))return{r:J.N[n][NC[k]],n};if(!J[who][k])return null;const r=pick(who+k,J[who][k],who==='P'&&!RARE[k],RARE[k]||(who==='P'?6:15));return r&&{r};}
/** something happened. who: P caller, C analyst. then: what comes after it */
export function say(who,k,pri=2,w=null,then=null){call([{who,k,w},then&&then.win&&{c:'win',w,p:3},then&&{who:'C',k:then.k}],pri);}
/** several lines in a row, like a real call. Each: {who,k,w} a kind of line, or {c,w} a line with the wrestler's name. Anything missing is skipped.
   Whoever is talking always gets to finish the sentence. pri says how much the news matters: 5 the match is over, 4 points, 3 big moments, 2 the rest.
   Big news takes the next turn, and small news that would come too late is let go */
const LATE={2:1.1,3:2.6,4:5.5,5:9};
export function call(L,pri=2){if(!setup())return;const t=A.currentTime,o=[];for(const x of L){if(!x)continue;const who=x.who||'P';let l=null;if(x.c){const n=x.w&&nameOf(x.w);if(n&&NB[n]&&J.N[n][x.c]&&fresh(n,x.c))l={r:J.N[n][x.c],n};}else if(J[who][x.k])l=line(who,x.k,x.w);if(l)o.push({...l,who,pri:o.length?x.p||1:pri,at:t});}
  if(!o.length)return;clip(o[0].r,o[0].n).catch(()=>{});
  /* a line that has not started yet can simply be swapped */
  const wait=busy?soon:cur&&t<cur.t-.02?cur:null,on=cur&&t<cur.end-.04;if(wait){if(wait.pri>=pri&&wait.pri>1){hold(o,pri,t,.5);return;}drop();q=o;next();return;}
  if(!on&&!busy){if(q.length&&q[0].pri>pri)return;q=o;next();return;}
  if(q.length&&q[0].pri>pri)return;
  /* somebody is talking: they stop at the end of this sentence, not before */
  const end=pri>cur.pri&&pri>2||pri>=4?sentence(t):cur.end;hold(o,pri,t,end-t);}
function hold(o,pri,t,left){if(left>LATE[pri])return;if(want&&want.pri>pri&&t-want.at<LATE[want.pri])return;want={q:o,pri,at:t};q=[];}
/** the end of the sentence being said now. If the same person was going to go on with another one, they leave it there */
function sentence(t){const e=(cur.r[2]||[]).map(x=>cur.t+x).find(x=>x>t+.06);if(!e||e>cur.end-.25)return cur.end;cur.g.gain.setValueAtTime(1,Math.max(t,e-.02));cur.g.gain.linearRampToValueAtTime(0,e+.03);try{cur.s.stop(e+.05);}catch(x){}cur.end=free=e;return e;}
/* take back a line before its first word */
function drop(){run_++;busy=false;if(cur&&A.currentTime<cur.t){try{cur.s.stop();}catch(e){}free=Math.max(A.currentTime,cur.from||0);cur=null;}}
/** silence at once: the match was closed, or another one was picked */
export function hush(){run_++;busy=false;q=[];want=null;if(!A||!cur)return;const t=A.currentTime;if(t<cur.end){try{cur.g.gain.setValueAtTime(1,t);cur.g.gain.linearRampToValueAtTime(0,t+.12);cur.s.stop(t+.14);}catch(e){}}free=t+.1;cur=null;}
let soon=null;
async function next(){if(busy||!q.length)return;busy=true;const id=run_,j=soon=q.shift();let b;try{b=await clip(j.r,j.n);}catch(e){if(id===run_)busy=false;return;}if(id!==run_)return;busy=false;const prev=cur,from=free,t=Math.max(A.currentTime+.01,free+(j.pri>=3?.04:prev&&prev.who===j.who?.15:.08));const s=A.createBufferSource(),g=A.createGain();s.buffer=b;s.connect(g).connect(out);s.start(t);cur={...j,s,g,b,t,from,end:t+b.duration};free=cur.end;if(q.length)clip(q[0].r,q[0].n).catch(()=>{});}
/** every frame. mood: which kinds of small talk fit right now (null for none). ws: who is on the mat */
export function booth(mood,ws){if(!A||!J||!VOL.voice)return;const t=A.currentTime;if(busy||t<free-.25)return;if(cur&&t<cur.t)return;let said=null;
  if(want){const w=want;want=null;if(t-w.at<LATE[w.pri]+.3){q=w.q;next();return;}}
  if(!q.length&&mood){const ok=ws.filter(w=>{const n=nameOf(w);return n&&NB[n];});if(ok.length&&Math.random()<.10){const n=nameOf(rnd(ok)),a=(SD['talk'+n]||0)<Date.now()/1e3-1500&&pick('Cagree',J.C.agree,0,RARE.agree);if(a){note('talk'+n);q=[{r:J.N[n].talk,n,who:'P',pri:0},{r:a,who:'C',pri:0}];}}
    if(!q.length){mood=mood.filter(k=>J.B[k]);const m=mood.filter(k=>k==='f'||k==='m'||t-(last['@'+k]||-99)>(k==='g'?14:50)),k=rnd(m.length?m:['g']);last['@'+k]=t;const c=pick('B'+k,J.B[k],0,25);/* run out of new things to talk about: let the crowd have a moment */if(!c){free=t+2.5+Math.random()*3;return;}said=k;q=c.map(x=>({r:x.slice(1),who:x[0]?'C':'P',pri:0}));}}
  next();return said;}
export const talking=()=>A&&cur&&A.currentTime<free;

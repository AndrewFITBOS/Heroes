// The commentary booth: two announcers who keep talking to each other, and break off when something happens
import {audio,VOL} from './fx.js';
let J=null,B=null,A=null,out=null,cur=null,q=[],free=0,want=null,last={},cache=new Map(),run_=0,busy=false,stop=0;const NB={};
const b64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer,rnd=a=>a[Math.random()*a.length|0];
export async function loadVoice(){if(J)return;try{if(window.__V){B=b64(window.__VB);J=window.__V;return;}const [j,b]=await Promise.all([fetch('data/voice2.json?v=5').then(r=>r.json()),fetch('data/voice2.bin?v=5').then(r=>r.arrayBuffer())]);J=j;B=b;}catch(e){}}
export const nicks=()=>J?J.nick:[];
/** which recorded name fits this wrestler, if any */
export function nameOf(w){if(!J||!w)return null;if(w.call&&J.N[w.call])return w.call;const p=String(w.n||'').split(' '),t=s=>{s=s.toLowerCase();return Object.keys(J.N).find(k=>k.toLowerCase()===s);};return(p.length>1&&t(p[p.length-1]))||t(p[0])||null;}
/** fetch the recordings that say these wrestlers' names */
export async function names(ws){await loadVoice();if(!J)return;for(const w of ws){const n=nameOf(w);if(!n||NB[n])continue;try{NB[n]=window.__VN?b64(window.__VN[n]):await fetch('data/names/'+n.replace(/ /g,'-')+'.bin?v=5').then(r=>{if(!r.ok)throw 0;return r.arrayBuffer();});}catch(e){}}}
function clip(r,n){const k=(n||'')+r[0];if(cache.has(k))return cache.get(k);const p=A.decodeAudioData((n?NB[n]:B).slice(r[0],r[0]+r[1]));cache.set(k,p);p.catch(()=>cache.delete(k));if(cache.size>60)cache.delete(cache.keys().next().value);return p;}
/* never the same line again until most of the others have been used */
const pick=(id,L)=>{const u=last[id]=last[id]||[];const f=L.map((_,i)=>i).filter(i=>!u.includes(i)),i=rnd(f.length?f:L.map((_,i)=>i));u.push(i);while(u.length>Math.max(1,Math.floor(L.length*.75)))u.shift();return L[i];};
function setup(){A=audio();if(!A||!J||!VOL.voice)return false;if(!out){out=A.createGain();out.connect(A.destination);}out.gain.value=Math.min(1,VOL.sfx*1.25);return true;}
const NC={lead:'ld',esc:'es',back:'bk',lock:'lk',ank:'shot',hic:'shot',dbl:'shot',sgl:'shot',thr:'shot',td:'td',bigtd:'td',sprawl:'def',counter:'def'};
function line(who,k,w){const n=w&&nameOf(w);if(who==='P'&&n&&NB[n]&&NC[k]&&J.N[n][NC[k]]&&Math.random()<(k==='lead'?.7:.42))return{r:J.N[n][NC[k]],n};return J[who][k]?{r:pick(who+k,J[who][k])}:null;}
const wins=w=>{const n=w&&nameOf(w);return n&&NB[n]?{r:J.N[n].win,n}:null;};
/** something happened. who: P caller, C analyst. pri 3 cuts in on anything, 2 breaks off small talk, 1 only if it can wait. then: what the analyst adds */
export function say(who,k,pri=2,w=null,then=null){if(!setup()||!J[who][k])return;const t=A.currentTime,l=line(who,k,w);if(!l)return;const job={...l,who,pri,at:t},tail=[];if(then&&then.win){const x=wins(w);if(x)tail.push({...x,who:'P',pri:3,at:t});}if(then&&J.C[then.k])tail.push({r:pick('C'+then.k,J.C[then.k]),who:'C',pri:1,at:t});
  const on=cur&&t<cur.end;if(!on||!cur||cur.pri<pri&&pri>1||pri>=3){cut(pri>=3?.3:.6);q=[job,...tail];next();}else if(pri>=2)want={job,tail,at:t};}
/** several lines in a row, like a real call. Each: {who,k,w} a kind of line, or {c,w} a line with the wrestler's name. Anything missing is skipped */
export function call(L,pri=2){if(!setup())return;const t=A.currentTime,o=[];for(const x of L){if(!x)continue;const who=x.who||'P';let l=null;if(x.c){const n=x.w&&nameOf(x.w);if(n&&NB[n]&&J.N[n][x.c])l={r:J.N[n][x.c],n};}else if(J[who][x.k])l=line(who,x.k,x.w);if(l)o.push({...l,who,pri:o.length?x.p||1:pri,at:t});}
  if(!o.length)return;const on=cur&&t<cur.end;if(!on||!cur||cur.pri<pri&&pri>1||pri>=3){cut(pri>=3?.3:.6);q=o;next();}else if(pri>=2)want={job:o[0],tail:o.slice(1),at:t};}
/* the nearest gap between words, so nobody is chopped off in the middle of one */
function gap(b,at,max){const d=b.getChannelData(0),n=b.sampleRate*.02|0;let best=9,p=at+.05;for(let i=Math.max(0,(at+.03)*b.sampleRate|0);i<(at+max)*b.sampleRate&&i+n<d.length;i+=n>>1){let s=0;for(let j=0;j<n;j+=2)s+=d[i+j]*d[i+j];s=Math.sqrt(s*2/n);if(s<best-.004){best=s;p=(i+n/2)/b.sampleRate;}if(s<.008)break;}return Math.max(at+.02,p);}
function cut(max){run_++;busy=false;q=[];want=null;if(!cur)return;const t=A.currentTime;if(t>=cur.end){cur=null;return;}if(t<cur.t){try{cur.s.stop();}catch(e){}free=t;cur=null;return;}const e=cur.t+gap(cur.b,t-cur.t,max);cur.g.gain.setValueAtTime(1,Math.max(t,e-.03));cur.g.gain.linearRampToValueAtTime(0,e+.02);try{cur.s.stop(e+.05);}catch(x){}free=e;cur=null;}
export function hush(){if(A){cut(.05);if(free>A.currentTime+.05)free=A.currentTime;}q=[];want=null;}
async function next(){if(busy||!q.length)return;busy=true;const id=run_,j=q.shift();let b;try{b=await clip(j.r,j.n);}catch(e){if(id===run_)busy=false;return;}if(id!==run_)return;busy=false;const prev=cur;const t=Math.max(A.currentTime+.01,free+(j.pri>=2?.03:prev&&prev.who===j.who?.16:.09));const s=A.createBufferSource(),g=A.createGain();s.buffer=b;s.connect(g).connect(out);s.start(t);cur={...j,s,g,b,t,end:t+b.duration};free=cur.end;if(q.length)clip(q[0].r,q[0].n).catch(()=>{});}
/** every frame. mood: which kinds of small talk fit right now (null for none). ws: who is on the mat */
export function booth(mood,ws){if(!A||!J||!VOL.voice)return;const t=A.currentTime;if(busy||t<free-.25)return;if(cur&&t<cur.t)return;let said=null;
  if(want){const w=want;want=null;if(t-w.at<1.3){q=[w.job,...w.tail];next();return;}}
  if(!q.length&&mood){const ok=ws.filter(w=>{const n=nameOf(w);return n&&NB[n];});if(ok.length&&Math.random()<.16){const n=nameOf(rnd(ok));if(last.tk!==n){last.tk=n;q=[{r:J.N[n].talk,n,who:'P',pri:0},{r:pick('Cagree',J.C.agree),who:'C',pri:0}];}}
    if(!q.length){mood=mood.filter(k=>J.B[k]);const m=mood.filter(k=>k==='f'||k==='m'||t-(last['@'+k]||-99)>(k==='g'?14:50)),k=rnd(m.length?m:['g']);last['@'+k]=t;said=k;q=pick('B'+k,J.B[k]).map(x=>({r:x.slice(1),who:x[0]?'C':'P',pri:0}));}}
  next();return said;}
export const talking=()=>A&&cur&&A.currentTime<free;

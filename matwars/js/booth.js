// The commentary booth: a play-by-play caller and an analyst, from recorded lines
import {audio,VOL} from './fx.js';
let J=null,B=null,A=null,out=null,cur=null,free=0,want=null,last={},cache=new Map(),col=null,said=0;
export async function loadVoice(){if(J)return;try{if(window.__V){J=window.__V;B=Uint8Array.from(atob(window.__VB),c=>c.charCodeAt(0)).buffer;return;}const [j,b]=await Promise.all([fetch('data/voice.json').then(r=>r.json()),fetch('data/voice.bin').then(r=>r.arrayBuffer())]);J=j;B=b;}catch(e){}}
export const nicks=()=>J?J.nick:[];
/** which recorded name fits this wrestler, if any */
export function nameOf(w){if(!J||!w)return null;if(w.call&&J.N[w.call])return w.call;const p=String(w.n||'').split(' '),t=s=>{s=s.toLowerCase();return Object.keys(J.N).find(k=>k.toLowerCase()===s);};return(p.length>1&&t(p[p.length-1]))||t(p[0])||null;}
async function clip(r){const k=r[0];if(cache.has(k))return cache.get(k);const p=A.decodeAudioData(B.slice(r[0],r[0]+r[1]));cache.set(k,p);if(cache.size>90)cache.delete(cache.keys().next().value);return p;}
const choose=(L,k,ok)=>{let c=L.map((_,i)=>i).filter(i=>ok(L[i]));if(!c.length)c=L.map((_,i)=>i);const u=last[k]=last[k]||[];const f=c.filter(i=>!u.includes(i));const i=(f.length?f:c)[Math.random()*(f.length?f.length:c.length)|0];u.push(i);if(u.length>Math.max(1,L.length*.6|0))u.shift();return L[i];};
function setup(){A=audio();if(!A||!J||!VOL.voice)return false;if(!out){out=A.createGain();out.connect(A.destination);}out.gain.value=Math.min(1,VOL.sfx*1.25);return true;}
/** say something. who: P caller, C analyst. pri: 3 cuts in on anything, 2 waits its turn briefly, 1 only when it is quiet */
export function say(who,k,pri=2,w=null,then=null){if(!setup()||!J[who][k])return;const t=A.currentTime,job={who,k,pri,w,then,at:t};if(t<free-.05){if(pri>=3&&cur&&cur.pri<=pri||cur&&cur.who==='C'&&pri>=2)hush(.05);else{if(pri>=2)want=job;return;}}run(job);}
export function hush(f=.12){want=null;col=null;if(cur&&A){for(const s of cur.s){try{s.g.gain.setTargetAtTime(0,A.currentTime,f/3);s.n.stop(A.currentTime+f);}catch(e){}}}cur=null;free=0;said++;}
async function run(job){const id=++said,nm=job.w?nameOf(job.w):null,L=J[job.who][job.k],q=choose(L,job.who+job.k,r=>nm||!r[0]);const parts=[];if(q[0]&&nm)parts.push(J.N[nm]);parts.push([q[1],q[2]]);cur={pri:job.pri,who:job.who,s:[]};free=A.currentTime+1;
  let bufs;try{bufs=await Promise.all(parts.map(clip));}catch(e){free=0;return;}if(id!==said)return;let t=A.currentTime+.02;for(const b of bufs){const n=A.createBufferSource(),g=A.createGain();n.buffer=b;n.connect(g).connect(out);n.start(t);cur.s.push({n,g});t+=b.duration-(b!==bufs[bufs.length-1]?.05:0);}free=t;if(job.then)col={...job.then,at:t+.12};}
/** every frame: play whatever was waiting its turn */
export function booth(){if(!A||!J)return;const t=A.currentTime;if(t<free)return;if(want){const j=want;want=null;if(t-j.at<1.5){run(j);return;}}if(col&&t>col.at){const c=col;col=null;if(t-c.at<1)run({who:'C',k:c.k,pri:1,w:null,at:t});}}
export const quiet=()=>A&&J?A.currentTime-free:0;
export const talking=()=>A&&A.currentTime<free;

// Highlights: keeps the last few seconds of a match, and saves them when something big happens
import {Match} from './sim.js';import {rng} from './util.js';import * as D from './defs.js';
const KEY='matwars_hl_v1',GAP=.07,LEN=4.6,AFTER=2.1;let DB=null;
function db(){const d=D.today();if(DB&&DB.d===d)return DB;try{DB=JSON.parse(localStorage.getItem(KEY));}catch(e){}if(!DB||DB.d!==d||!Array.isArray(DB.L))DB={d,L:[],ai:0};return DB;}
const keep=()=>{const b=db();for(let i=0;i<4;i++){try{localStorage.setItem(KEY,JSON.stringify(b));return;}catch(e){b.L.sort((a,b)=>b.v-a.v).pop();}}};
/** today's clips. src: 'me' for matches I was in or watched, 'ai' for computer matches */
export const list=src=>db().L.filter(h=>h.src===src).sort((a,b)=>b.v-a.v);
export const get=id=>db().L.find(h=>h.id===id);
export const card=h=>({id:h.id,t:h.t,s:h.s,v:h.v});
const THROW=['thr','fire'],pack=s=>{const o={...s};delete o.stat;return o;};
export class Rec{constructor(o){this.o=o;this.f=[];this.ev=[];this.a=0;this.t=0;this.due=null;this.sl=0;this.mv=null;}
  /** call every frame with whatever happened in it */
  feed(dt,M,evs){this.t+=dt;this.a+=dt;for(const e of evs){if(e.k==='push')continue;if(e.k==='lock'||e.k==='chain'&&e.mv||e.k==='try')this.mv=e.mv;this.ev.push([this.t,e]);this.big(e,M);}
    if(this.a>=GAP){this.a%=GAP;this.f.push([this.t,JSON.stringify(pack(M.snap()))]);while(this.f.length&&this.f[0][0]<this.t-LEN-AFTER)this.f.shift();while(this.ev.length&&this.ev[0][0]<this.t-LEN-AFTER)this.ev.shift();}
    if(this.due&&this.t>=this.due.at){const d=this.due;this.due=null;this.cut(d,M);}}
  big(e,M){const nm=i=>M.cfg.teams[i][M.on[i]].n;let v=0,t='';if(e.k==='over'&&e.how==='Pin'){v=100-M.clk*.05;t=`${nm(e.i)} pins ${nm(1-e.i)}`;}else if(e.k==='over'&&/Sudden|Tech/.test(e.how)){v=78;t=`${nm(e.i)} wins by ${e.how.toLowerCase()}`;}
    else if(e.k==='pts'&&e.why==='Takedown'){const th=THROW.includes(this.mv)||THROW.includes(M.S.mv);v=th?84:34+Math.random()*12;t=th?`${nm(e.i)} throws ${nm(1-e.i)}`:`${nm(e.i)} takes down ${nm(1-e.i)}`;}else if(e.k==='pts'&&e.why==='Reversal'){v=58;t=`${nm(e.i)} with the reversal`;}else if(e.k==='counter'){v=52;t=`${nm(e.i)} with the counter`;}else if(e.k==='bridge'){v=48;t=`${nm(e.i)} fights off the back`;}
    if(v&&(!this.due||v>this.due.v))this.due={v,t,at:this.t+AFTER,sc:M.sc.slice()};}
  cut(d,M){const t0=d.at-AFTER-LEN,F=this.f.filter(f=>f[0]>=t0);if(F.length<20)return;const z=F[0][0];const h={id:Math.random().toString(36).slice(2,9),src:this.o.src,v:+d.v.toFixed(1),t:d.t,s:this.o.title,ven:this.o.venue,per:M.cfg.per,T:M.cfg.teams.map(t=>t.map(w=>({n:w.n,look:w.look,rt:w.rt,rec:w.rec,nick:w.nick,call:w.call}))),f:F.map(f=>[+(f[0]-z).toFixed(2),JSON.parse(f[1])]),e:this.ev.filter(e=>e[0]>=z).map(e=>[+(e[0]-z).toFixed(2),e[1]])};
    const b=db(),same=b.L.filter(x=>x.src===h.src),max=h.src==='me'?6:4;if(same.length>=max){const w=same.sort((a,b)=>a.v-b.v)[0];if(w.v>=h.v)return;b.L=b.L.filter(x=>x!==w);}b.L.push(h);keep();this.saved=h;}
  /** the match is done: save whatever was about to be cut */
  end(M){if(this.due){const d=this.due;this.due=null;d.at=this.t;this.cut({...d,at:this.t+.001},M);}}}
/** computer wrestlers have their own matches today; keep the best moments */
export function around(){const b=db();if(b.ai)return;b.ai=1;const R=rng([...b.d].reduce((a,c)=>a*31+c.charCodeAt(0)|0,7)>>>0),ev=D.daily();for(let g=0;g<7;g++){const E=ev[g%3],mk=()=>D.dress(D.foe(R,.55+R()*.4),R),T=[[mk()],[mk()]];for(const t of T)for(const w of t){w.rt=900+(w.lv*2200|0);w.rec={w:20+(R()*60|0),l:3+(R()*20|0)};}const M=new Match({teams:T,ai:T.map(t=>[t[0].lv]),per:45,intro:.1}),r=new Rec({src:'ai',title:E.nm,venue:3});for(let i=0;i<60*400;i++){M.step(1/60);r.feed(1/60,M,M.ev.splice(0));if(M.over&&M.pt>2.4)break;}r.end(M);}keep();}
const num=x=>typeof x==='number'&&isFinite(x);
/** a clip from a friend: check every number before showing it */
export function clean(h,okW,okT){try{if(!h||!Array.isArray(h.T)||h.T.length!==2||!Array.isArray(h.f)||h.f.length<10||h.f.length>140)return null;const T=h.T.map(t=>t.slice(0,2).map(okW));if(!T[0].length||!T[1].length)return null;
  for(const [t,s] of h.f){if(!num(t)||!s||!Array.isArray(s.p)||s.p.length!==2||!s.p.every(p=>Array.isArray(p)&&p.length===9&&p.every(num))||!s.S||typeof s.S.k!=='string'||!['x','z','yaw','m','t'].every(k=>num(s.S[k]))||![0,1].includes(s.S.a)||!Array.isArray(s.sc)||!s.sc.every(num)||!Array.isArray(s.on)||!s.on.every((o,i)=>T[i][o])||!Array.isArray(s.sta)||!Array.isArray(s.tc)||typeof s.ph!=='string')return null;}
  return{id:String(h.id).slice(0,9),t:okT(h.t).slice(0,60),s:okT(h.s).slice(0,40),ven:Math.max(0,Math.min(3,h.ven|0)),per:+h.per||60,T,f:h.f,e:(Array.isArray(h.e)?h.e:[]).slice(0,60).filter(e=>Array.isArray(e)&&num(e[0])&&e[1]&&typeof e[1].k==='string'&&(e[1].i===undefined||[0,1].includes(e[1].i))&&(e[1].mv===undefined||e[1].mv===null||typeof e[1].mv==='string'))};}catch(e){return null;}}

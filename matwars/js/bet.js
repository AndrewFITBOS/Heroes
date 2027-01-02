// Betting on matches with XP. Play XP only: it cannot be bought, and it can never take a level away.
import {clamp} from './util.js';
let X=null;export const AMT=[10,25,50,100];export const B=[];let amt=25,lastSave=0;
/* the amount picked, or the most you can afford below it */export const amount=()=>AMT.filter(a=>a<=amt&&a<=X.SV.xp).pop()||0;export const setAmt=n=>{if(AMT.includes(n))amt=n;};export const picked=()=>amount()||amt;
/** the chance that side 0 wins from here. The numbers come from thousands of computer matches */
export function chance(M){if(M.over)return M.over.i===0?1:0;const w=[0,1].map(i=>M.cfg.teams[i][M.on[i]]),lv=w.map(x=>M.real?((x.rt||1000)-760)/1650:x.lv),per=M.cfg.per,rem=Math.max(.05,((3-Math.min(3,M.per))*per+Math.max(0,M.clk))/(3*per)),S=M.S,s=S.a===0?1:-1;
  const z=/* ratings say less about real players, so those start closer to even */clamp(lv[0]-lv[1],M.real?-.11:-.5,M.real?.11:.5)*Math.sqrt(rem)*14.9+(M.sc[0]-M.sc[1])/Math.sqrt(rem+.1)*.2016+(S.k==='back'?s*1.77:0)+(S.k==='ride'||S.k==='flat'?s*.23:0);return 1/(1+Math.exp(-z));}
export const odds=(M,i)=>{const p=chance(M);return i?1-p:p;};
/** a win doubles your bet: you get it back plus the same again */
export const profit=(M,i,a)=>a;
/** '' when you can bet, or the reason you cannot */
export const shut=M=>!M?'No match right now':M.over?'This match is over':M.per>2?'Too late. Bets close after period 2':['back','fin'].includes(M.S.k)?'Somebody is on his back':Math.abs(chance(M)-.5)>.19?'Too one-sided to bet on':'';
export const on=f=>B.find(b=>b.f===f&&b.M===f.M);
export function place(f,i){const M=f.M,a=amount(),no=shut(M);if(no)return no;if(on(f))return'You already bet on this match';if(B.length>=3)return'You can have 3 bets at a time';if(a<10)return'You need at least 10 XP to bet. Win a match first.';const w=M.cfg.teams[i][M.on[i]],b={f,M,i,a,n:w.n,win:profit(M,i,a),p:odds(M,i),k:Math.min(a,Math.max(0,X.SV.bank))};X.SV.xp-=a;X.SV.bank-=b.k;B.push(b);keep();return'';}
const keep=()=>{X.SV.bt=B.map(b=>({a:b.a,win:b.win,p:+b.p.toFixed(3),k:b.k}));X.save();lastSave=Date.now();};
function pay(b,xp){X.SV.xp+=xp;X.SV.bank+=Math.min(xp,b.k)+Math.max(0,xp-b.a);const up=X.level();return up?` You are level ${X.SV.level} now!`:'';}
const drop=b=>{B.splice(B.indexOf(b),1);};
function settle(b){drop(b);if(b.M.over.i===b.i){const t=pay(b,b.a+b.win);X.say(`You won your bet! ${b.n} came through. You bet ${b.a} and got ${b.a+b.win} back. +${b.win} XP.${t}`,1);}else X.say(`${b.n} lost. You lost ${b.a} XP.`,0);keep();X.seen&&X.seen(b);}
/* the match went away before it ended: the bet pays what it was worth at that moment */
const cash=b=>{drop(b);const v=Math.round(b.p*(b.a+b.win));pay(b,v);X.say(`The match was cut off, so your bet on ${b.n} paid back ${v} XP.`,v>=b.a?1:0);keep();};
export function tick(){for(const b of B.slice()){if(b.M.over){settle(b);continue;}if(b.f.M!==b.M){cash(b);continue;}b.p=odds(b.M,b.i);}if(B.length&&Date.now()-lastSave>3000)keep();}
/** leaving Matside TV: computer matches are played to the end right away */
export function leave(){for(const b of B.slice()){if(!b.f.fr){let g=0;while(!b.M.over&&g++<60*900){b.M.step(1/60);b.M.ev.length=0;}}if(b.M.over)settle(b);else cash(b);}}
/** bets that were open when the game was closed */
export function initBets(o){X=o;const L=Array.isArray(X.SV.bt)?X.SV.bt.slice(0,40):[];if(L.length){let v=0;for(const b of L){const a=clamp(b.a|0,0,100),w=clamp(b.win|0,0,1000),q=Math.round(clamp(+b.p||0,0,1)*(a+w));v+=q;pay({a,k:clamp(b.k|0,0,a)},q);}X.SV.bt=[];X.save();if(v)setTimeout(()=>X.say(`Your open bets paid back ${v} XP.`,1),2500);}}

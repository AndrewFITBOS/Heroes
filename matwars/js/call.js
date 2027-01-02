// Decides what the announcers say: follows one match, and knows the score, the streaks and the stakes
import * as BO from './booth.js';import * as RK from './ranks.js';
const R=Math.random,hit=p=>R()<p;
export class Caller{
  /** o: w(side) the wrestler on that side, ven, final, bronze, rd round name, tv */
  constructor(M,o){this.M=M;this.o=o;this.sc=[0,0];this.worst=[0,0];this.run=[0,0];this.shots=[];this.low=0;this.feet=true;this.once=new Set();this.t=0;}
  hi(late){const o=this.o,M=this.M,a=o.w(0),b=o.w(1),gap=Math.abs((a.rt||1e3)-(b.rt||1e3)),top=Math.min(RK.rankOf(a.rt||1e3,'state'),RK.rankOf(b.rt||1e3,'state'));this.sc=M.sc.slice();BO.names(M.cfg.teams.flat()).then(()=>{if(this.dead||M.over)return;
    const big=o.final?'final':o.bronze?'bronze':/semi/i.test(o.rd||'')&&hit(.7)?'semi':/quarter/i.test(o.rd||'')&&hit(.6)?'quart':hit(.5)?'v'+o.ven:'intro';if(late)return BO.call([{k:o.tv?'tv':'intro'}],3);
    BO.call([{k:o.tv&&hit(.4)?'tv':big},M.cfg.teams[0].length<2&&{c:'c1',w:a},M.cfg.teams[0].length<2&&{c:'c2',w:b},{who:'C',k:gap>260?(hit(.5)?'under':'fav'):top<60&&hit(.6)?'rank':'intro'}],3);});}
  end(){this.dead=1;}
  P(k,p,i,...then){BO.call([{k,w:i===0||i===1?this.o.w(i):null},...then],p);}
  pts(e){const M=this.M,i=e.i,o=1-i,a=M.sc[i],b=M.sc[o],was=a-e.p,y=e.why,nf=y==='Near fall',td=y==='Takedown',big=td&&['thr','fire'].includes(this.mv);for(const s of [0,1])this.worst[s]=Math.max(this.worst[s],M.sc[1-s]-M.sc[s]);
    if(td){this.run[i]++;this.run[o]=0;}const act=big?'bigtd':td?(this.run[i]>1&&hit(.6)?'again':'td'):y==='Escape'?'esc':y==='Reversal'?'rev':'nf';
    /* then what it did to the score */const sit=was+b===0?'first':a===b?'tie':was<=b&&a>b?'lead':a<b&&b-was>=4?'cut':a-b>=8?'pad':null,end=M.per>=1&&M.clk<2.5&&M.per<=3&&!nf;
    if(end&&hit(.8))return this.P('buzz',4,i,{who:'C',k:'buzz'});
    const s=sit&&hit(sit==='first'?.45:sit==='pad'?.4:.75)?sit:null,two=act==='again'||s&&hit(.5);this.P(act,4,i,s&&act!=='again'?{k:s,w:s==='lead'?this.o.w(i):null}:null,hit(.72)?{who:'C',k:act==='again'?'again':two&&s?s:act}:null);}
  ev(e){const M=this.M,i=e.i;if(this.dead)return;switch(e.k){
    case'pts':if(!M.over&&M.per<=3)this.pts(e);break;
    case'whistle':if(/period/.test(e.why))this.P('pend',4,null,hit(.8)&&{who:'C',k:'pend'});else if(/Overtime/.test(e.why))this.P('ot',4,null,{who:'C',k:'ot'});else this.P(e.why==='Stalemate'?'stale':'oob',2);break;
    case'period':if(e.p<=3)this.P('p'+e.p,2);break;case'go':if(M.per===1&&M.clk>M.cfg.per-1)this.P('go',2);break;
    case'shot':this.mv=e.mv;this.shots=this.shots.filter(t=>M.t-t<9);this.shots.push(M.t);if(this.shots.length>3&&M.t-(this.fl||-99)>40){this.fl=M.t;this.P('flurry',2,null,{who:'C',k:'flurry'});}else this.P(e.mv,2,i);break;
    case'lock':this.mv=e.mv;if(hit(.65))this.P('lock',2,i);break;case'sprawl':this.P('sprawl',3,i,hit(.5)&&{who:'C',k:'sprawl'});break;case'counter':this.P('counter',3,i);break;case'miss':this.P('miss',2);break;case'chain':if(e.mv)this.mv=e.mv;this.P(e.mv||'chain',3);break;
    case'try':this.mv=e.mv;this.P({snap:'gob',groll:'gob',up:'stand',reshot:'sgl',peek:'stand'}[e.mv]||e.mv,2,i);break;
    case'hit':if(e.mv==='legs')this.P('legsin',3,null,hit(.6)&&{who:'C',k:'legsin'});else if(['half','tilt','cradle','cwt','ball','arm'].includes(e.mv))this.P('back',3,i);break;
    case'stuff':if(hit(.6))this.P('stuff',2,null,hit(.35)&&{who:'C',k:'stuff'});break;case'count':if(e.n===2)this.P('near',2);break;case'bridge':this.P('bridge',3,i,hit(.55)&&{who:'C',k:'bridge'});break;case'tag':this.P('tag',2);break;
    case'over':{const w=this.o.w(i),l=this.o.w(1-i),pin=e.how==='Pin',x=(w.rt||0)<(l.rt||0)-230?'upset':this.worst[i]>=5?'rally':pin&&M.per===1&&M.clk>M.cfg.per*.45?'fast':!pin&&M.sc[1-i]===0&&M.sc[i]>5?'shut':null,k={Pin:'pin','Tech fall':'tf','Sudden victory':'sv'}[e.how]||'dec';
      BO.call([{k},x&&{k:x,p:3},{c:'win',w,p:3},{who:'C',k:x||(pin?'pin':'win')},x&&hit(.5)&&{who:'C',k:pin?'pin':'win'}],5);}}}
  /** every frame: small talk that fits what is going on */
  tick(quiet){const M=this.M,o=this.o;this.t+=1;const S=M.S.k,feet=S==='free',mat=S==='ride'||S==='flat',d=Math.abs(M.sc[0]-M.sc[1]),ws=[o.w(0),o.w(1)];let m=null;
    /* no small talk while somebody is in on a shot or going over: that is when the next call is coming */if(!quiet&&!M.over&&(M.ph==='live'&&(feet||mat)||M.ph==='set'||M.ph==='dead')){if(feet||mat)this.feet=feet;m=this.feet?['f','f','f','f','g']:['m','m','m','m','g'];if(Math.min(M.get(0),M.get(1))<26)m.push('t','t');if(d>=9)m.push('d','d');else if(d<=3&&M.per>=2)m.push('c','c','c');if(o.final||/semi/i.test(o.rd||''))m.push('e');
      const one=(k,c)=>{if(c&&!this.once.has(k))m.push(k);};one('z',ws.some(w=>w.look&&w.look.ch));one('i',ws.some(w=>w.look&&(w.look.tat||[]).length>2&&!w.look.ch));one('w',o.tv);}
    const k=BO.booth(m,ws);if(k)this.once.add(k);
    if(!quiet&&M.ph==='live'&&M.clk<14&&M.clk>8&&M.per<=3&&this.low!==M.per){this.low=M.per;this.P('low',2,null,M.per===3&&d<=4&&{who:'C',k:'late'});}}
}

// The match itself: rules, scoring, stamina, moves and computer wrestlers. No pictures in here, so it can run on the host for online matches.
export const RING=4.35;
const cl=(v,a,b)=>v<a?a:v>b?b:v,lp=(a,b,t)=>a+(b-a)*t,ang=a=>{a=(a+Math.PI)%6.28318530718;return(a<0?a+6.28318530718:a)-Math.PI;};
/* mv: stat used by the one doing it, stat used against it, how hard it costs, starting edge */
export const MV={
 dbl:{n:'Double leg',s:'str',v:'str',c:11,e:.02},sgl:{n:'Single leg',s:'tec',v:'tec',c:8,e:-.01},thr:{n:'Headlock throw',s:'str',v:'tec',c:15,e:-.06},
 gob:{n:'Go behind',s:'spd',v:'spd',c:6,e:.06},groll:{n:'Front roll',s:'str',v:'str',c:11,e:-.07},snap:{n:'Snap down',s:'str',v:'str',c:6,e:.0},
 up:{n:'Get back up',s:'spd',v:'str',c:6,e:.05},reshot:{n:'Re-shot',s:'tec',v:'spd',c:8,e:-.05},peek:{n:'Peek out',s:'tec',v:'tec',c:8,e:-.10},
 brk:{n:'Break down',s:'str',v:'str',c:6,e:.0},tilt:{n:'Tilt',s:'tec',v:'spd',c:8,e:-.06},half:{n:'Half nelson',s:'str',v:'str',c:9,e:-.09},cradle:{n:'Cradle',s:'tec',v:'tec',c:11,e:-.09},
 stand:{n:'Stand up',s:'spd',v:'str',c:8,e:.09},sw:{n:'Switch',s:'tec',v:'spd',c:9,e:.02},roll:{n:'Granby roll',s:'spd',v:'tec',c:9,e:.03},
 /* learned by leveling up */
 ank:{n:'Ankle pick',s:'tec',v:'spd',c:6,e:.02},hic:{n:'High crotch',s:'str',v:'tec',c:9,e:.045},fire:{n:"Fireman's carry",s:'str',v:'tec',c:13,e:.0},
 legs:{n:'Riding legs',s:'tec',v:'str',c:7,e:.05},cwt:{n:'Cross-wrist tilt',s:'tec',v:'spd',c:8,e:.0},ball:{n:'Ball and chain',s:'str',v:'spd',c:9,e:.01},arm:{n:'Armbar',s:'str',v:'str',c:9,e:.0},kgr:{n:'Knee slide to Granby',s:'spd',v:'tec',c:8,e:.09}};
/* U, I and O in each spot */
const SP={free:['ank','hic','fire'],top:['legs','ball','cwt'],flat:['legs','ball','arm'],bot:['kgr',null,null]},BACK={cwt:.44,ball:.51,arm:.56};
/** which moves J, K and L do right now for one side: [J,K,L,Space] */
export function options(M,i){const o=opts(M,i);if(!o)return null;const S=M.S,top=S.a===i,k=S.k;let L=k==='free'?SP.free:k==='ride'||k==='flat'?(top?(k==='flat'?SP.flat:SP.top):SP.bot):null;const x=L?L.map(m=>m&&M.knows(i,m)&&!(m==='legs'&&S.lg)?[m]:null):[null,null,null];if(k==='clinch'&&top&&S.mv==='hic'&&!S.ch&&M.knows(i,'fire'))x[2]=['fire'];return[...o,...x];}
function opts(M,i){const S=M.S,top=S.a===i;if(M.ph!=='live')return null;switch(S.k){
  case'free':return[['dbl'],['sgl'],['thr'],['Sprawl']];
  case'shoot':return top?null:[null,null,null,['Sprawl!']];
  case'clinch':return top?[S.mv==='dbl'||S.ch||S.mv==='thr'||S.mv==='fire'?null:['dbl'],S.mv==='sgl'||S.ch||S.mv==='thr'||S.mv==='fire'?null:['sgl'],null,['Drive']]:[null,null,null,['Fight it off']];
  case'front':return top?[['gob'],['snap'],['groll'],['Pressure']]:[['up'],['reshot'],['peek'],['Hold on']];
  case'ride':return top?[['brk'],['half'],['cradle'],['Ride']]:[['stand'],['sw'],['roll'],['Base up']];
  case'flat':return top?[['tilt'],['half'],['cradle'],['Ride']]:[['stand'],['sw'],['roll'],['Base up']];
  case'work':return[null,null,null,[S.by===i?'Drive':'Fight it off']];
  case'back':return[null,null,null,[top?'Hold the pin':'Bridge!']];}return null;}
const other=i=>1-i;
export class Match{
  /** cfg: teams [[wrestler..],[wrestler..]], per seconds, ai [level or null for each wrestler, by team], ot */
  constructor(cfg){this.cfg=cfg;this.T=cfg.teams;this.on=[0,0];this.sc=[0,0];this.per=1;this.clk=cfg.per;this.ph='intro';this.pt=0;this.ev=[];this.sta=this.T.map(t=>t.map(()=>100));this.stat=[0,1].map(()=>({td:0,shots:0,esc:0,rev:0,nf:0}));this.nfl=[0,0];this.tagcd=[0,0];this.over=null;this.t=0;this.n=0;
    this.p=[{x:0,z:-1.0,yaw:0,vx:0,vz:0,dip:0,rec:0,cd:0},{x:0,z:1.0,yaw:Math.PI,vx:0,vz:0,dip:0,rec:0,cd:0}];this.in=[{x:0,z:0},{x:0,z:0}];this.S={k:'free',t:0,a:0,x:0,z:0,yaw:0,mir:0,m:.5,by:0,mv:'',from:''};this.brain=[0,1].map(()=>({t:.8,push:0,q:0,c:Math.random()<.5?-1:1}));this.pcd=[0,0];this.first=null;this.idle=0;}
  w(i){return this.T[i][this.on[i]];}get(i){return this.sta[i][this.on[i]];}
  use(i,n){const w=this.w(i);this.sta[i][this.on[i]]=cl(this.get(i)-n*(1.35-.7*w.st.sta/100),0,100);}
  pow(i,s){const w=this.w(i),e=this.get(i)/100;return(.87+.26*w.st[s]/100)*(.55+.45*Math.sqrt(e))*(this.has(i,'clutch')&&this.sc[i]<this.sc[other(i)]?1.07:1);}
  has(i,p){const w=this.w(i);return !!(w.pk&&w.pk.includes(p));}
  knows(i,m){const w=this.w(i);return !!(w.mv&&w.mv.includes(m));}
  /* stars put into a move */star(i,m){const r=this.w(i).mr;return r?Math.min(3,r[m]||0):0;}
  say(k,o){this.ev.push({k,...o,n:++this.n});}
  go(k,o){Object.assign(this.S,{k,t:0,mv:'',from:'',ch:0,nf:0,hold:0,aw:0,cr:0,lg:0,d:0,next:''},o);this.idle=0;}
  pair(a,len){/* put the shared frame between the two, facing from a to the other */const A=this.p[a],B=this.p[other(a)];this.S.x=(A.x+B.x)/2;this.S.z=(A.z+B.z)/2;this.S.yaw=Math.atan2(B.x-A.x,B.z-A.z);this.S.a=a;}
  unpair(gap=.62){const S=this.S,sx=Math.sin(S.yaw),cz=Math.cos(S.yaw),A=this.p[S.a],B=this.p[other(S.a)];A.x=S.x-sx*gap;A.z=S.z-cz*gap;B.x=S.x+sx*gap;B.z=S.z+cz*gap;A.yaw=S.yaw;B.yaw=S.yaw+Math.PI;for(const p of this.p){p.vx=p.vz=0;p.dip=0;}}
  pts(i,n,why){this.sc[i]+=n;if(this.first===null)this.first=i;const q=this.stat[i];if(why==='Takedown')q.td++;else if(why==='Escape')q.esc++;else if(why==='Reversal')q.rev++;else if(why==='Near fall')q.nf+=n;this.say('pts',{i,p:n,why});if(Math.abs(this.sc[0]-this.sc[1])>=15){this.end(this.sc[0]>this.sc[1]?0:1,'Tech fall');return true;}if(this.per>3){this.end(i,'Sudden victory');return true;}return false;}
  end(i,how){if(this.over)return;this.over={i,how};this.ph='over';this.pt=0;this.say('over',{i,how});}
  whistle(why,nx){this.ph='dead';this.pt=0;this.nx=nx;this.say('whistle',{why});}
  start(top){/* top null = on their feet, else who is on top */this.ph='set';this.pt=0;this.nx=null;Object.assign(this.S,{x:0,z:0,yaw:0,a:0,mir:0});this.go('free',{a:top===null||top===undefined?0:top});if(top!==null&&top!==undefined)this.go('ride',{a:top,x:0,z:0,yaw:0,mir:0});else this.unpair(.95);}
  /* ---------- controls: act(side, key, quality) ---------- */
  act(i,key,q=.5){if(this.ph!=='live')return;const S=this.S,p=this.p[i],o=other(i),top=S.a===i;
    if(key==='tag')return this.tag(i);
    if(S.k==='free'){if(p.rec>0||p.cd>0)return;if(key==='S'){p.rec=.62;p.spr=1;this.use(i,3);return;}if(key==='F'){p.dip=.34;p.cd=.5;this.use(i,1.5);const B=this.brain[o];if(this.cpu(o)!==null&&Math.random()<.5-.35*this.cpu(o)&&this.dist()<1.9)setTimeoutSim(this,.14,()=>this.act(o,'S'));return;}
      const mv={J:'dbl',K:'sgl',L:'thr',U:'ank',I:'hic',O:'fire'}[key];if(!mv||'UIO'.includes(key)&&!this.knows(i,mv)||this.get(i)<4)return;const d=this.dist();if(mv==='thr'&&d>1.45){this.say('far',{i});return;}this.use(i,MV[mv].c*.6);this.stat[i].shots++;this.pair(i);this.go('shoot',{a:i,mv,mir:Math.random()<.5?1:0,d0:d,ax:p.x,az:p.z,late:this.p[o].rec>0&&!this.p[o].fresh?1:0});this.p[o].sprT=this.p[o].rec>.42?.1:-1;this.say('shot',{i,mv});return;}
    if(S.k==='shoot'){if(!top&&key==='S'&&this.p[i].sprT<0){this.p[i].sprT=S.t;this.use(i,3);}return;}
    if(S.k==='clinch'){if(top&&key==='O'){if(S.mv==='hic'&&!S.ch&&this.knows(i,'fire')){S.ch=1;S.mv='fire';S.m=cl(S.m+.16+.08*(this.w(i).st.tec/100)+(this.has(i,'chain')?.10:0),0,.95);this.use(i,7);this.say('chain',{i,mv:'fire'});}return;}if(top&&!S.ch&&(key==='J'||key==='K')){const mv=key==='J'?'dbl':'sgl';if(mv!==S.mv&&S.mv!=='thr'&&S.mv!=='fire'){S.ch=1;S.mv=mv;S.m=cl(S.m+.13+.08*(this.w(i).st.tec/100)+(this.has(i,'chain')?.10:0),0,.95);this.use(i,6);this.say('chain',{i});}return;}if(key==='S'){if(!top&&S.t<.35&&!S.ls){S.ls=1;S.m-=.12;}this.push(i,q);}return;}
    if(S.k==='work'||S.k==='back'){if(key==='S')this.push(i,q);return;}
    if(S.k==='front'||S.k==='ride'||S.k==='flat'){if(key==='S'){S.edge=cl((S.edge||0)+(top?1:-1)*.03*(.4+q),-.14,.14);this.use(i,1.6);return;}if(p.cd>0||this.get(i)<3)return;const op=options(this,i);const ix='JKLSUIO'.indexOf(key),k=op&&ix>=0&&op[ix];if(!k)return;this.work(i,k[0]);}}
  dist(){return Math.hypot(this.p[0].x-this.p[1].x,this.p[0].z-this.p[1].z);}
  cpu(i){const a=this.cfg.ai[i][this.on[i]];return a===null||a===undefined?null:a;}
  work(i,mv){const S=this.S,k=MV[mv],o=other(i),f=S.k,top=S.a===i;let m=.5+k.e+(this.pow(i,k.s)-this.pow(o,k.v))*.28+(top?1:-1)*(S.edge||0)+.028*this.star(i,mv)+(S.lg?(top?mv==='legs'||mv==='brk'?0:.08:-.12):0);if(f==='flat')m+=mv==='half'?.12:mv==='arm'?.08:mv==='ball'||mv==='legs'?0:mv==='cradle'?-.03:!top?-.05:0;this.use(i,k.c*.7);this.go('work',{by:i,mv,from:f,m:cl(m+(Math.random()-.5)*.36,.2,.8),edge:0,lg:S.lg||0});this.say('try',{i,mv});}
  push(i,q){if(this.pcd[i]>0)return;this.pcd[i]=q<.45?.42:.28;const S=this.S,atk=S.k==='work'?S.by===i:S.a===i,k=MV[S.mv]||{s:'str',v:'str'};S.m+=(atk?1:-1)*(.030+.108*q)*this.pow(i,atk?k.s:k.v)*(atk?1+.02*this.star(i,S.mv):1);this.use(i,2.1-.9*q);this.say('push',{i,q});}
  tag(i){if(this.T[i].length<2||this.S.k!=='free'||this.tagcd[i]>0||this.p[i].rec>0)return;this.on[i]=1-this.on[i];this.tagcd[i]=10;const p=this.p[i],o=this.p[other(i)],a=Math.atan2(o.x,o.z)+Math.PI;p.x=Math.sin(a)*3.4;p.z=Math.cos(a)*3.4;p.vx=p.vz=0;p.dip=p.rec=0;p.cd=.6;this.say('tag',{i,w:this.on[i]});}
  /* ---------- time ---------- */
  step(dt){this.t+=dt;this.pt+=dt;const S=this.S;for(let i=0;i<2;i++){this.pcd[i]-=dt;this.tagcd[i]-=dt;const p=this.p[i];p.cd-=dt;p.dip=Math.max(0,p.dip-dt);if(p.rec>0&&S.k==='free'){p.rec-=dt;if(p.rec<=0)p.spr=0;}for(let j=0;j<this.T[i].length;j++){const live=j===this.on[i]&&this.ph==='live',w=this.T[i][j];this.sta[i][j]=cl(this.sta[i][j]+dt*(live?(S.k==='free'?4.2:S.k==='ride'||S.k==='flat'||S.k==='front'?1.7:.3):7)*(.6+.8*w.st.sta/100)*(w.pk&&w.pk.includes('gas')?1.3:1),0,100);}}
    if(this.q)for(const e of this.q.splice(0)){e.t-=dt;if(e.t<=0)e.f();else(this.q=this.q||[]).push(e);}
    if(this.ph==='intro'){if(this.pt>(this.cfg.intro===undefined?3.2:this.cfg.intro))this.start(null);return;}
    if(this.ph==='set'){if(this.pt>1.5){this.ph='live';this.pt=0;this.say('go',{});}return;}
    if(this.ph==='dead'){S.t+=dt;if(this.pt>1.9){if(this.nx==='next')this.period();else this.start(this.nx);}return;}
    if(this.ph==='over')return;
    if(!this.cfg.free)this.clk-=dt;S.t+=dt;if(this.cfg.free)this.sta[0][0]=Math.max(this.sta[0][0],60);for(let i=0;i<2;i++)if(this.cpu(i)!==null)this.think(i,dt);if(this.ph!=='live')return;
    const f=this['s_'+S.k];if(f)f.call(this,dt);if(this.ph!=='live')return;
    if(this.clk<=0&&S.k!=='fin'&&S.k!=='shoot'){this.clk=0;if(S.k==='back'&&this.award())return;this.stop();return;}
    /* out of bounds */
    if(S.k==='free'){if(Math.max(...this.p.map(p=>Math.hypot(p.x,p.z)))>RING&&Math.min(...this.p.map(p=>Math.hypot(p.x,p.z)))>RING-1.5)this.whistle('Out of bounds',null);}
    else if(Math.hypot(S.x,S.z)>RING&&S.k!=='fin'&&S.k!=='shoot'){if(S.k==='back'&&this.award())return;this.whistle('Out of bounds',S.k==='ride'||S.k==='flat'||S.k==='back'||(S.k==='work'&&(S.from==='ride'||S.from==='flat'))?S.a:null);}}
  stop(){if(this.per===3&&this.sc[0]!==this.sc[1]||this.per>3&&this.sc[0]!==this.sc[1]){this.end(this.sc[0]>this.sc[1]?0:1,'Decision');return;}this.whistle(this.per>=3?'Overtime':'End of period '+this.per,'next');}
  period(){this.per++;this.clk=this.per>3?999:this.cfg.per;if(this.T.some(t=>t.length>1))for(let i=0;i<2;i++)if(this.T[i].length>1&&this.cfg.auto){this.on[i]=1-this.on[i];}this.say('period',{p:this.per});this.start(this.per===2?0:this.per===3?1:null);}
  award(){const S=this.S,n=S.nf>=4?4:S.nf>=3?3:S.nf>=2?2:0;S.nf=0;return n?this.pts(S.a,n,'Near fall'):false;}
  s_free(dt){const D=this.dist();for(let i=0;i<2;i++){const p=this.p[i],o=this.p[other(i)],n=this.in[i],w=this.w(i),L=Math.hypot(n.x,n.z)||1,k=Math.min(1,Math.hypot(n.x,n.z)),v=p.rec>0?0:(1.75+1.15*w.st.spd/100)*(.75+.25*this.get(i)/100)*(p.dip>0?.6:1);p.vx=lp(p.vx,n.x/L*k*v,1-Math.exp(-dt*9));p.vz=lp(p.vz,n.z/L*k*v,1-Math.exp(-dt*9));p.x+=p.vx*dt;p.z+=p.vz*dt;const a=Math.atan2(o.x-p.x,o.z-p.z);p.yaw+=ang(a-p.yaw)*(1-Math.exp(-dt*10));}
    const d=this.dist(),mn=.98;if(d<mn){const [a,b]=this.p,x=(b.x-a.x)/(d||1),z=(b.z-a.z)/(d||1),e=(mn-d)/2;const pa=this.pow(0,'str'),pb=this.pow(1,'str'),t=pa/(pa+pb);a.x-=x*e*2*(1-t);a.z-=z*e*2*(1-t);b.x+=x*e*2*t;b.z+=z*e*2*t;}this.S.x=(this.p[0].x+this.p[1].x)/2;this.S.z=(this.p[0].z+this.p[1].z)/2;this.S.a=0;this.S.yaw=Math.atan2(this.p[1].x-this.p[0].x,this.p[1].z-this.p[0].z);}
  s_shoot(){const S=this.S,a=S.a,o=other(a),T=.30;if(S.t<T)return;const reach=S.mv==='thr'?1.45:(S.mv==='ank'?1.72:S.mv==='fire'?1.48:1.55)+.45*this.w(a).st.spd/100+(this.has(a,'reach')?.22:0),B=this.p[o],sp=B.sprT;
    if(S.d0>reach){/* came up short */const A=this.p[a],k=Math.min(.9,S.d0-1.0);A.x+=Math.sin(S.yaw)*k;A.z+=Math.cos(S.yaw)*k;A.rec=.75;A.spr=2;A.cd=.8;this.go('free',{a});this.say('miss',{i:a});return;}
    S.x=B.x-Math.sin(S.yaw)*.55;S.z=B.z-Math.cos(S.yaw)*.55;const k=MV[S.mv];let m=.53+k.e+(this.pow(a,k.s)-this.pow(o,k.v))*.30+S.late*.22+.028*this.star(a,S.mv);const tq=sp>=0?1-Math.min(1,Math.abs(sp-.12)/.26):0;m-=tq*(S.mv==='thr'||S.mv==='ank'?.20:.30)*(this.has(o,'hips')?1.3:1);B.rec=0;B.spr=0;
    if(m<.27&&S.mv!=='thr'){this.go('front',{a:o,yaw:S.yaw+Math.PI,mir:S.mir});this.say('sprawl',{i:o});return;}
    this.go('clinch',{mv:S.mv,m:cl(m+(Math.random()-.5)*.34,.24,.84),a});this.say('lock',{i:a,mv:S.mv});}
  s_clinch(dt){const S=this.S,k=MV[S.mv],a=S.a,o=other(a);S.m+=((this.pow(a,k.s)-this.pow(o,k.v))*.10+(S.m-.5)*(.10+.16*S.t))*dt;this.use(a,2.2*dt);this.use(o,2.0*dt);const v=(S.m-.42)*.8;S.x+=Math.sin(S.yaw)*v*dt;S.z+=Math.cos(S.yaw)*v*dt;S.yaw+=(S.mir?-1:1)*.25*dt;
    if(S.m>=1)this.go('fin',{mv:S.mv,d:S.mv==='thr'?1.15:S.mv==='fire'?1.2:.95,a});
    else if(S.m<=0){if(S.mv==='thr'){this.say('counter',{i:o});this.go('fin',{mv:'ctr',a:o,yaw:S.yaw+Math.PI,mir:S.mir,d:.8});}else{this.go('front',{a:o,yaw:S.yaw+Math.PI});this.say('sprawl',{i:o});}}}
  s_fin(){const S=this.S;if(S.t<S.d)return;const thr=S.mv==='thr'||S.mv==='fire',gr=S.mv==='groll';if(S.mv==='rev'){this.go('ride',{});return;}
    if(!S.no&&this.pts(S.a,3,'Takedown'))return;if(thr)this.go('back',{m:.52,yaw:S.yaw+Math.PI,mir:1-S.mir});else if(gr)this.go('back',{m:.45});else this.go('ride',{});}
  s_front(dt){const S=this.S;this.use(other(S.a),1.4*dt);this.wait(dt,null);}
  s_ride(dt){this.use(other(this.S.a),(this.S.lg?2.3:.9)*dt);this.wait(dt,this.S.a);}
  s_flat(dt){this.use(other(this.S.a),(this.S.lg?2.8:1.8)*dt);this.wait(dt,this.S.a);}
  wait(dt,top){this.idle+=dt;if(this.idle>14)this.whistle('Stalemate',null);}
  s_work(dt){const S=this.S,k=MV[S.mv],i=S.by,o=other(i),top=S.a===i;if(!top&&this.has(o,'ride')&&(S.from==='ride'||S.from==='flat'))S.m-=.022*dt;S.m+=((this.pow(i,k.s)-this.pow(o,k.v))*.10+(S.m-.5)*(.10+.16*S.t))*dt;this.use(i,2*dt);this.use(o,1.8*dt);
    if(S.m>=1){const a=S.a,y=S.yaw,R=()=>{this.go('ride',{a:i,mir:1-S.mir});return this.pts(i,2,'Reversal');};this.say('hit',{i,mv:S.mv});switch(S.mv){
      case'gob':case'snap':this.go(S.mv==='gob'?'ride':'flat',{a:i,yaw:y+Math.PI,mir:1-S.mir});this.pts(i,3,'Takedown');break;
      case'groll':this.pts(i,3,'Takedown')||this.go('back',{m:.45,yaw:y+Math.PI});break;
      case'peek':this.go('ride',{a:i,yaw:y+Math.PI,mir:1-S.mir});this.pts(i,3,'Takedown');break;
      case'up':this.go('free',{});this.unpair(.72);break;case'reshot':this.go('clinch',{mv:'sgl',a:i,yaw:y+Math.PI,m:.55});break;
      case'legs':this.go(S.from,{lg:1});break;case'cwt':case'ball':case'arm':this.go('back',{m:BACK[S.mv]});break;case'kgr':R();break;
      case'brk':this.go('flat',{lg:S.lg});this.use(o,10);break;case'tilt':this.go('back',{m:.40});break;case'half':this.go('back',{m:.50});break;case'cradle':this.go('back',{m:.58,cr:1});break;
      case'stand':this.go('free',{});this.unpair(.72);this.p[i].cd=.5;this.p[o].cd=.35;this.pts(i,1,'Escape');break;
      case'sw':case'roll':R();break;}}
    else if(S.m<=0){this.say('stuff',{i:o,mv:S.mv});this.p[i].cd=1.5;const f=S.from,lg=S.lg;switch(S.mv){
      case'groll':this.go('ride',{a:o,yaw:S.yaw+0});this.pts(o,3,'Takedown');break;
      case'roll':this.go('back',{m:.46});break;case'cradle':this.go('ride',{lg});this.p[i].cd=2.2;break;
      case'stand':this.go(f==='flat'?'flat':'ride',{lg});break;case'sw':this.go('flat',{lg});break;case'peek':this.go('front',{edge:.08});break;
      default:this.go(f,{edge:top?-.05:.05,lg});}}}
  s_back(dt){const S=this.S,a=S.a,o=other(a);if(this.has(o,'bridge'))S.m-=.025*dt;S.m+=((this.pow(a,'str')-this.pow(o,'str'))*.10+(S.cr?.015:-.006)+(S.m-.5)*(.03+.04*S.t))*dt;this.use(o,2.6*dt);this.use(a,2.1*dt);
    if(S.m>.28)S.nf+=dt;else if(S.nf>0&&S.nf<2)S.nf=Math.max(0,S.nf-dt);const n=Math.min(4,Math.floor(S.nf));if(n>(S.cn||0)&&n>0){S.cn=n;this.say('count',{n});}
    if(S.m>=.93){S.m=Math.min(S.m,1.04);S.hold+=dt;if(S.hold>1.5){this.S.t=0;this.go('pinned',{cr:S.cr});this.end(a,'Pin');}}else S.hold=Math.max(0,S.hold-dt*2);
    if(S.m<=0){S.cn=0;if(this.award())return;this.say('bridge',{i:o});this.go('ride',{});this.p[a].cd=1.6;this.p[o].cd=.3;}}
  /* ---------- computer wrestlers, level 0 to 1 ---------- */
  think(i,dt){const S=this.S,b=this.brain[i],d=this.cpu(i),o=other(i),p=this.p[i],e=this.p[o],R=Math.random;b.t-=dt;b.push-=dt;const dm=this.cfg.dummy;
    if(dm&&i===1&&dm!=='full'){this.in[i].x=this.in[i].z=0;if(S.k==='free'){if(dm==='shoot'){const D=this.dist();if(D>1.4){this.in[i].x=(e.x-p.x)/D;this.in[i].z=(e.z-p.z)/D;}else if(b.t<=0&&p.rec<=0){b.t=2.6+R();this.act(i,R()<.5?'J':'K');}}return;}if((S.k==='clinch'||S.k==='work'||S.k==='back')&&b.push<=0){b.push=1.1;if(dm==='shoot')this.act(i,'S',.3);}return;}
    if(S.k==='free'){const D=this.dist(),dx=(e.x-p.x)/(D||1),dz=(e.z-p.z)/(D||1);b.c0=(b.c0||0)-dt;if(b.c0<0){b.c0=.8+R()*1.6;b.c=R()<.5?-1:1;b.w=1.12+R()*.7;}
      const r=Math.hypot(p.x,p.z),want=cl((D-b.w)*1.6,-1,1);let x=dx*want-dz*b.c*.45,z=dz*want+dx*b.c*.45;if(r>2.6){x-=p.x/r*.9;z-=p.z/r*.9;}this.in[i].x=x;this.in[i].z=z;
      if(this.T[i].length>1&&this.get(i)<28&&this.tagcd[i]<=0&&D>1.7)this.act(i,'tag');
      if(b.t<=0){b.t=lp(1.0,.38,d)*(.6+R()*.9);if(this.get(i)>18&&D<1.75){const bh=this.sc[o]-this.sc[i],go=.30+.22*d+(e.rec>0?.5*d:0)+(bh>0?.12:0);if(R()<go)this.act(i,this.sp(i,R)||(R()<.12+.1*d&&D<1.4?'L':R()<.5+(this.w(i).st.str-this.w(i).st.tec)/160?'J':'K'));else if(R()<.12*d)this.act(i,'F');}}
      return;}
    this.in[i].x=this.in[i].z=0;
    if(S.k==='shoot'){if(S.a!==i&&!b.sh){b.sh=1;if(R()<.22+.52*d)b.rt=lp(.24,.10,d)+R()*.14;else b.rt=9;}if(S.a!==i&&b.sh&&S.t>b.rt){this.act(i,'S');b.rt=9;}return;}b.sh=0;
    if(S.k==='clinch'||S.k==='work'||S.k==='back'){if(S.k==='clinch'&&S.a===i&&!S.ch&&S.mv==='hic'&&this.knows(i,'fire')&&R()<dt*(.2+.8*d))this.act(i,'O');if(S.k==='clinch'&&S.a===i&&!S.ch&&S.m<.42&&R()<dt*(.3+1.3*d))this.act(i,S.mv==='dbl'?'K':'J');if(b.push<=0){b.push=lp(.66,.46,d)*(.75+R()*.5);this.act(i,'S',cl(lp(.27,.66,d)+(R()-.5)*.7,0,1));}return;}
    if(S.k==='front'||S.k==='ride'||S.k==='flat'){if(b.k!==S.k){b.k=S.k;b.t=lp(1.3,.45,d)*(.6+R());}if(b.t<=0){b.t=lp(1.2,.5,d)*(.6+R()*.8);const top=S.a===i,ld=this.sc[i]-this.sc[o],r=R();if(this.get(i)<14&&R()<.6)return this.act(i,'S',.5);const sp=S.k!=='front'&&this.sp(i,R);if(sp)return this.act(i,sp);
      if(S.k==='front')this.act(i,top?(r<.60?'J':r<.84?'K':'L'):(r<.6?'J':r<.85?'K':'L'));else if(top)this.act(i,S.k==='ride'?(r<.56?'J':r<.82?'K':'L'):(r<.22?'J':r<.78?'K':'L'));else this.act(i,r<.60?'J':r<.86?'K':'L');}}
    else b.k='';}
  /** a computer wrestler picking one of its learned moves, or nothing */
  sp(i,R){const o=options(this,i);if(!o)return null;const L=['U','I','O'].filter((_,j)=>o[4+j]&&!(o[4+j][0]==='fire'&&this.dist()>1.4));return L.length&&R()<.18+.09*L.length?L[R()*L.length|0]:null;}
  snap(){const S=this.S,r=v=>Math.round(v*1000)/1000;return{ph:this.ph,pt:r(this.pt),clk:r(this.clk),per:this.per,sc:this.sc,on:this.on,sta:this.sta.map(a=>a.map(v=>Math.round(v))),tc:this.tagcd.map(r),p:this.p.map(p=>[r(p.x),r(p.z),r(p.yaw),r(p.vx),r(p.vz),r(p.dip),r(Math.max(0,p.rec)),p.spr||0,r(Math.max(0,p.cd))]),S:{k:S.k,t:r(S.t),a:S.a,x:r(S.x),z:r(S.z),yaw:r(S.yaw),mir:S.mir,m:r(S.m),by:S.by,mv:S.mv,from:S.from,ch:S.ch,nf:r(S.nf||0),hold:r(S.hold||0),cr:S.cr,lg:S.lg||0,d:S.d},over:this.over,stat:this.over?this.stat:undefined};}
  /** a friend's screen: take what the host sent */
  load(s){this.ph=s.ph;this.clk=s.clk;this.per=s.per;this.sc=s.sc;this.on=s.on;this.sta=s.sta;this.tagcd=s.tc;this.over=s.over;this.pt=s.pt;if(s.stat)this.stat=s.stat;const nw=this.S.k!==s.S.k||this.S.mv!==s.S.mv||this.S.a!==s.S.a||this.S.by!==s.S.by;Object.assign(this.S,s.S);s.p.forEach((q,i)=>{const p=this.p[i];p.tx=q[0];p.tz=q[1];p.tyaw=q[2];p.vx=q[3];p.vz=q[4];p.dip=q[5];p.rec=q[6];p.spr=q[7];p.cd=q[8];if(nw||Math.hypot(p.x-p.tx,p.z-p.tz)>1.2){p.x=p.tx;p.z=p.tz;p.yaw=p.tyaw;}});}
  /** a friend's screen: keep things moving between messages */
  coast(dt){this.t+=dt;this.pt+=dt;if(this.ph==='live'){this.clk=Math.max(0,this.clk-dt);this.S.t+=dt;}for(const p of this.p){if(p.tx===undefined)continue;p.tx+=p.vx*dt;p.tz+=p.vz*dt;const k=1-Math.exp(-dt*14);p.x+=(p.tx-p.x)*k;p.z+=(p.tz-p.z)*k;p.yaw+=ang(p.tyaw-p.yaw)*k;p.dip=Math.max(0,p.dip-dt);p.rec=Math.max(0,p.rec-dt);p.cd-=dt;}}
}
function setTimeoutSim(M,t,f){(M.q=M.q||[]).push({t,f});}

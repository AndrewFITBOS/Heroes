// Missions 2 to 35: the parts they are built from, then each mission in order
import * as THREE from 'three';
import {V3,clamp,lerp,ang,ss} from './util.js';
import {terrain,SITES,RD} from './land.js';
import {floorAt,los} from './collide.js';
import {raise,banner} from './world.js';
import {Horse} from './actors.js';
import {SND,EXT,mood,noise} from './fx.js';
import {GUNS} from './defs.js';
import * as X from './coop.js';
import {G,P,HOOK,bot,addHorse,open,later,next,finish,cine,say,foes,all,hurtBot,explode,barrage,mount,dismount,mortar,whistle,sel,mountBot,nadeAt} from './game.js';
let scene,cam,world,fx,S;const h=(n,...a)=>HOOK[n]&&HOOK[n](...a),rnd=(a,b)=>a+Math.random()*(b-a),host=()=>G.net!=='client',hy=(x,z)=>floorAt(x,z,terrain(x,z)+1);
const T=()=>[1.7,1.25,1][G.cfg.diff],N=n=>Math.max(1,Math.round(n*G.df[4]));
/* ================= what the game calls ================= */
export const K={
 init(o){({scene,cam,world,fx}=o);S=o.SV.set;},
 clean(){for(const t of G.temp||[])t.down();for(const m of G.mv||[]){scene.remove(m.g);if(m.hz)m.hz.dispose();}for(const q of G.tg||[])if(q.m)scene.remove(q.m);if(world&&G.cov0!==undefined){world.cover.length=G.cov0;world.fires.length=G.fire0;}G.temp=[];G.mv=[];G.tg=[];G.uses=[];P.boat=null;},
 /* something that can be shot to pieces */
 hitT(q,d,mine){if(q.done)return;if(mine){h('mark',false,d);SND.hit(false);}if(!host())return X.tgHit(G.tg.indexOf(q),d);q.hp-=d;if(q.hp<=0){if(G.net)X.cast({t:'tgd',k:G.tg.indexOf(q)});K.broke(q);}},
 broke(q){if(q.done)return;q.done=1;if(q.m)q.m.visible=false;if(q.act)q.act(q);},
 /* things you press E on */
 doUse(k){const u=G.uses[k];if(!u||u.done)return;if(!host())return X.useK(k);if(u.keep){if(u.rdy>G.t)return;u.rdy=G.t+(u.cd||3);u.act&&u.act();return;}if(G.net)X.cast({t:'usd',n:G.step,k});K.used(k);},
 used(k){const u=G.uses[k];if(!u||u.done)return;u.done=1;SND.ok();u.act&&u.act();},
 prompt(){for(let k=0;k<G.uses.length;k++){const u=G.uses[k];if(u.done||u.rdy>G.t||Math.hypot(u.x-P.pos.x,u.z-P.pos.z)>(u.r||3.2)||Math.abs(u.y-P.pos.y)>7)continue;if(P.on){if(Math.abs(P.on.sp)<5)return{id:'off',text:'Get off your horse',act:()=>dismount()};continue;}return{id:'m'+G.step+'.'+k,text:u.text,hold:u.hold||0,act:()=>K.doUse(k)};}
  if(!P.on&&!P.boat)for(const b of G.bots)if(b.alive&&b.team===1&&b.calm&&!b.tg&&!(b.alert>G.t)&&!b.boss&&Math.hypot(b.pos.x-P.pos.x,b.pos.z-P.pos.z)<2.3)return{id:'td'+b.i,text:'Take him out quietly',act:()=>{hurtBot(b,9999,1,false,P);}};return null;},
 /* wagons, boats and siege towers */
 seat(b){const m=b.mvr,o=b.off,s=Math.sin(m.yaw),c=Math.cos(m.yaw);b.pos.set(m.pos.x+c*o[0]+s*o[2],m.pos.y+o[1],m.pos.z-s*o[0]+c*o[2]);b.vx=b.vz=0;if(!b.tg)b.ty=m.yaw;},
 tick(dt){if(G.tmr>0&&!G.cine&&!G.over){const a=G.tmr;G.tmr-=dt;if(a>=10&&G.tmr<10)SND.alert();if(G.tmr<=0){G.tmr=0;if(G.st&&G.st.zero)G.st.zero();if(host()&&G.st&&G.st.late)G.st.late();if(!G.on)return;}}
  for(const m of G.mv){if(m.net){const q=m.net,k=1-Math.exp(-dt*8);m.pos.lerp(A.set(q[0],q[1],q[2]),m.seen?k:1);m.seen=1;m.yaw+=ang(q[3]-m.yaw)*k;m.v=q[4];m.done=q[5];}
   else if(host()){let sp=m.stop||!m.path.length?0:typeof m.sp==='function'?m.sp(m):m.sp;m.v+=clamp(sp-m.v,-5*dt,(m.ac||2.5)*dt);if(m.path.length){const t=m.path[0],L=Math.hypot(t[0]-m.pos.x,t[1]-m.pos.z);if(L<(m.near||4)){m.path.shift();if(!m.path.length)m.done=1;}else m.yaw+=clamp(ang(Math.atan2(t[0]-m.pos.x,t[1]-m.pos.z)-m.yaw),-dt*(m.turn||1),dt*(m.turn||1));}m.pos.x+=Math.sin(m.yaw)*m.v*dt;m.pos.z+=Math.cos(m.yaw)*m.v*dt;m.pos.y=m.water?-.12+Math.sin(G.t*1.3)*.06:lerp(m.pos.y,hy(m.pos.x,m.pos.z),1-Math.exp(-dt*9));}
   m.g.position.copy(m.pos);const s=Math.sin(m.yaw),c=Math.cos(m.yaw),e=m.len||2;m.pt=lerp(m.pt||0,m.water?Math.sin(G.t*1.1)*.02:-Math.atan((terrain(m.pos.x+s*e,m.pos.z+c*e)-terrain(m.pos.x-s*e,m.pos.z-c*e))/(2*e)),1-Math.exp(-dt*6));m.g.rotation.set(m.flat?0:m.pt,m.yaw,0,'YXZ');if(m.hz){m.hz.update(dt,{v:m.v});}
   for(const w of m.wh||[])w.rotation.x+=m.v*dt/.62;if(m.rad&&!P.dead){const q=P.on?P.on.pos:P.pos,dx=q.x-m.pos.x,dz=q.z-m.pos.z,d=Math.hypot(dx,dz);if(d<m.rad&&d>.01&&Math.abs(q.y-m.pos.y)<6){q.x=m.pos.x+dx/d*m.rad;q.z=m.pos.z+dz/d*m.rad;}}
   if(m.water&&m.v>1&&Math.random()<dt*14)fx.add(m.pos.x+rnd(-1,1)-s*2.6,.05,m.pos.z+rnd(-1,1)-c*2.6,{l:1,s:.2,s2:.9,c:[.6,.66,.7],al:.25,vy:.2});}
  for(const u of G.uses)if(u.m){u.x=u.m.pos.x;u.z=u.m.pos.z;u.y=u.m.pos.y;}
  if(P.boat&&!P.dead){const b=P.boat,m=b.m,s=Math.sin(m.yaw),c=Math.cos(m.yaw);P.pos.set(m.pos.x+c*b.x+s*b.z,m.pos.y+.42,m.pos.z-s*b.x+c*b.z);P.vel.set(0,0,0);P.air=false;P.fy=P.pos.y;P.h.root.position.copy(P.pos);}},
 /* an officer who gives up instead of falling */
 yieldBot(b){b.cap=2;b.safe=1;b.tg=null;b.still=0;b.path=[];b.goal=null;b.vx=b.vz=0;b.pose='idle';b.h.hold('');if(b.on){const q=b.on;b.on=null;q.rider=null;q.h.body.remove(b.h.root);scene.add(b.h.root);q.team=0;}h('hint',b.name+' has dropped his gun',3);}};
const A=new V3();
/* ================= the parts a mission is made of ================= */
const live=k=>G.bots.filter(b=>b.alive&&b.team===1&&!b.safe&&b.sk===k).length;
const goal=(x,z,r=4,y)=>{G.goal=new V3(x,y===undefined?hy(x,z):y,z);G.goalR=r;};
const near=(x,z,r)=>all().some(p=>Math.hypot(p.pos.x-x,p.pos.z-z)<r);
const line=l=>say(l[0],l[2]&&S.lang!==false?l[2]:l[1]);
/** the last few who are hiding or stuck come looking for you, so a mission can never stall */
function hunt(k){const L=G.bots.filter(b=>b.alive&&b.team===1&&!b.safe&&b.sk===k);if(!L.length||L.length>3||G.stT<40)return;for(const b of L){const p=all()[0];if(!p)return;const d=b.pos.distanceTo(p.pos);if(b.mvr)continue;b.calm=0;b.loop=null;b.alert=G.t+9;if(d>26){b.still=0;b.path=[];b.gr=10;b.goal=(b.goal||new V3()).copy(p.pos);}if(b.pos.y<150&&b.pos.y>terrain(b.pos.x,b.pos.z)+3){/* down from the tower */b.still=0;b.pos.copy(open(b.pos.x+4,b.pos.z+3));}if(G.stT>75&&!b.on&&b.pos.y<150&&(G.hn>3||!los(p.pos.x,p.pos.y+1.5,p.pos.z,b.pos.x,b.pos.y+1.3,b.pos.z))){/* nobody can see him, so bring him round to where the fight is */for(let i=0;i<14;i++){const a=Math.random()*6.28,q=open(p.pos.x+Math.sin(a)*22,p.pos.z+Math.cos(a)*22);if(los(p.pos.x,p.pos.y+1.5,p.pos.z,q.x,q.y+1.3,q.z)){b.pos.copy(q);break;}}}}if(G.stT>75){G.stT=60;G.hn++;}}
/** one thing to do. It is finished when everything it lists is true */
const st=o=>({text:o.text,kill:o.kill||o.show,zero:o.zero,late:o.late||(()=>finish(false,'Mission failed',o.fail||'You ran out of time')),
 start(){G.nx=0;G.lt=0;G.hn=0;o.pre&&o.pre();if(o.cp)G.cp={x:o.cp[0],z:o.cp[1],y:o.cp[2]};if(o.mood!==undefined)mood(o.mood);if(o.say)o.say.forEach(line);if(o.hint)h('hint',o.hint,6);if(o.go)goal(...o.go);if(o.zone)goal(...o.zone);if(o.uses)G.uses=(typeof o.uses==='function'?o.uses():o.uses).map(u=>({done:0,rdy:0,r:3.2,...u,y:u.y===undefined?hy(u.x,u.z):u.y}));if(o.time)G.tmr=o.time*(o.exact?1:T());o.start&&o.start();},
 tick(dt){if(G.nx)return;o.tick&&o.tick(dt);if(G.over||!G.on||G.nx)return;let ok=1;if(o.kill){G.left=live(o.kill);hunt(o.kill);if(G.left)ok=0;}
  if(o.go){if(!G.lt&&G.goal&&all().some(p=>Math.hypot(p.pos.x-o.go[0],p.pos.z-o.go[1])<(o.go[2]||4)))G.lt=1;if(!G.lt)ok=0;}
  if(o.zone){const [x,z,r]=o.zone,us=near(x,z,r),them=G.bots.some(b=>b.alive&&b.team===1&&!b.safe&&Math.hypot(b.pos.x-x,b.pos.z-z)<r*.8);G.pct=clamp(G.pct+(us&&!them?dt/(o.hold||12):!us&&them?-dt/40:0),0,1);if(G.pct<1)ok=0;}
  if(o.uses&&G.uses.some(u=>!u.done&&!u.keep&&!u.opt))ok=0;if(o.shoot&&G.tg.some(q=>!q.done&&!q.opt))ok=0;if(o.wait&&G.stT<o.wait)ok=0;if(o.hear&&(G.say.length||G.sT>0||G.stT<1.5))ok=0;if(o.when&&!o.when())ok=0;if(o.only)ok=0;
  if(ok){G.nx=1;o.end&&o.end();o.after?later(()=>next(),o.after*1000):next();}}});
/** the closing shot, and the reward */
const win=(title,lines,at)=>({text:title,start(){mood(0);G.boss=null;EXT.horn(.9,0,147);lines.forEach(line);const p=at?new V3(at[0],hy(...at),at[1]):P.pos,a=P.yaw,y=p.y,q=(d,k,u)=>{const x=p.x+Math.sin(a+k)*d,z=p.z+Math.cos(a+k)*d;return[x,Math.max(y+u,terrain(x,z)+1.6),z];};cine(q(9,.7,3),[p.x,y+1.4,p.z],q(24,1.5,10),[p.x,y+1,p.z],5.5,()=>finish(true,title,'Mission '+G.lvl+' complete'),44);}});
const GG=['rifle','rifle','mg','rifle','shotgun','rifle'];
/** put soldiers in exact places: [x,z,gun,extra] */
const foe=(sk,L)=>L.map(([x,z,g,o])=>bot({team:1,skin:g==='sniper'?'foe2':'foe',gun:g||'rifle',x,z,goal:[x,z],gr:9,yaw:rnd(0,6.28),sk,...(o||{})}));
/** a group spread around a point; the size follows the difficulty */
const grp=(sk,n,x,z,r,o={})=>[...Array(N(n))].map((_,i)=>{const a=i*2.4+x,d=r*Math.sqrt((i+.5)/N(n));return foe(sk,[[x+Math.sin(a)*d,z+Math.cos(a)*d,o.gun||GG[i%6],o]])[0];});
/** a group that marches from one place to another */
const atk=(sk,n,x,z,tx,tz,o={})=>{/* never appear right beside a player who has run ahead */const L=Math.hypot(x-tx,z-tz);if(L>60)for(let k=0;k<4&&near(x,z,48);k++){x+=(x-tx)/L*40;z+=(z-tz)/L*40;}return [...Array(N(n))].map((_,i)=>bot({team:1,skin:'foe',gun:o.gun||GG[(i+(o.k||0))%6],x:x+rnd(-7,7),z:z+rnd(-7,7),yaw:Math.atan2(tx-x,tz-z),path:(o.path||[]).map(p=>[p[0]+rnd(-1.5,1.5),p[1]+rnd(-1.5,1.5)]),goal:[tx+rnd(-9,9),tz+rnd(-9,9)],gr:14,sk,...o,path:(o.path||[]).map(p=>[p[0]+rnd(-1.5,1.5),p[1]+rnd(-1.5,1.5)])}));};
const riders=(sk,n,x,z,tx,tz,o={})=>atk(sk,n,x,z,tx,tz,{horse:'dark',gun:'rifle',gr:20,...o});
const NM=['Hale','Wren','Aldous','Tamsin','Corin','Bram','Isolde','Perrin','Maud','Osgood'];
const ally=(L)=>L.map(([x,z,g,o],i)=>bot({team:0,skin:['levy','ranger','fen'][i%3],gun:g||'rifle',x,z,goal:[x,z],gr:12,yaw:0,hp:260,name:NM[i%10],...(o||{})}));
const squad=(n,x,z,o={})=>ally([...Array(n)].map((_,i)=>[x+(i%3)*2-2,z+(i/3|0)*2,['rifle','rifle','mg','shotgun'][i%4],{lead:1,...o}]));
const put=(...f)=>{for(const q of f){const t=raise(scene,q);G.temp.push(t);if(f.length===1)return t;}};
const flag=(x,z,H,c,s=1,y)=>{const g=banner(scene,x,(y===undefined?terrain(x,z):y)-.2,z,H,c,s);G.props.push(g);return g;};
const fireAt=(x,z,big=1,y)=>{const f={x,y:(y===undefined?hy(x,z):y)+.4,z,fire:1,big};G.fires.push(f);return f;};
const smokeOut=f=>{const i=G.fires.indexOf(f);if(i>=0)G.fires.splice(i,1);};
/* something you can shoot */
const target=(x,y,z,o={})=>{const q={p:new V3(x,y,z),r:.5,hp:30,done:0,...o};G.tg.push(q);return q;};
const keg=(x,z,o={})=>{const t=put(b=>{b.barrel(x,z);b.barrel(x+.7,z+.1);b.barrel(x+.3,z+.7);}),y=terrain(x,z);return target(x+.35,y+.6,z+.3,{r:.85,hp:25,tag:'Powder',opt:1,act(){t.down();explode(new V3(x+.3,y+.5,z+.3),9,230,0,null);fireAt(x,z,1);},...o});};
const lend=(k,t)=>{let i=P.guns.findIndex(g=>g.k===k);if(i<0){P.guns.push({k,mag:GUNS[k].mag,res:GUNS[k].res});i=P.guns.length-1;}sel(i);h('guns');if(t)h('hint',t,6);};
/* moving things */
function mover(build,x,z,path,o){const t=raise(scene,build);scene.remove(t.g);const g=t.g,m={g,pos:new V3(x,o.water?-.1:hy(x,z),z),yaw:path[0]?Math.atan2(path[0][0]-x,path[0][1]-z):o.yaw||0,path:path.slice(),v:0,sp:3,done:0,...o};scene.add(g);if(o.team){m.hz=new Horse(o.team);m.hz.root.position.set(0,0,3.9);g.add(m.hz.root);}G.mv.push(m);return m;}
const rider=(m,off,o)=>{const b=bot({team:1,skin:'foe',gun:'rifle',x:m.pos.x,z:m.pos.z,still:1,...o});b.mvr=m;b.off=off;return b;};
const WD=(b,k=.62,c)=>b.sh(k,c);
const wagonM=cage=>b=>{const W=b.bat(0,0,'wood').at(0,0,0,0),F=b.bat(0,0,'flat').at(0,0,0,0);W.box(-1,1,.85,.98,-1.9,1.9,WD(b));W.box(-.9,.9,1,1.5,1.5,1.9,WD(b,.5));for(const s of [-1,1]){W.beam([s*.45,.9,1.9],[s*.5,.95,4.9],.05,WD(b,.5),5);for(const z of [-1.2,1.2])for(let i=0;i<14;i++){const a=i/14*6.283,q=(i+1)/14*6.283;W.beam([s*1.12,.62+Math.cos(a)*.6,z+Math.sin(a)*.6],[s*1.12,.62+Math.cos(q)*.6,z+Math.sin(q)*.6],.06,WD(b,.42),4);if(i%2)W.beam([s*1.12,.62,z],[s*1.12,.62+Math.cos(a)*.6,z+Math.sin(a)*.6],.03,WD(b,.48),4);}}if(cage){for(let i=0;i<9;i++)for(const s of [-1,1])F.beam([s*.95,1,-1.8+i*.36],[s*.95,2.5,-1.8+i*.36],.028,b.C(0x2a2d31),5);for(let i=0;i<6;i++)F.beam([-.95+i*.38,1,-1.85],[-.95+i*.38,2.5,-1.85],.028,b.C(0x2a2d31),5);W.box(-1.05,1.05,2.5,2.6,-1.9,1.15,WD(b,.5));}else{W.box(-.9,-.8,1,1.5,-1.9,1.5,WD(b,.55));W.box(.8,.9,1,1.5,-1.9,1.5,WD(b,.55));}};
const towerM=b=>{const W=b.bat(0,0,'wood').at(0,0,0,0),Cv=b.bat(0,0,'canvas').at(0,0,0,0),k=2.1,H=10.5;for(const x of [-k,k])for(const z of [-k,k])W.beam([x,.5,z],[x*.86,H,z*.86],.17,WD(b,.5),6);for(let f=0;f<4;f++){const y=1+f*2.9;W.box(-k,k,y,y+.16,-k,k,WD(b,.6));for(const s of [-1,1]){W.beam([-k,y,s*k],[k,y+2.8,s*k*.95],.08,WD(b,.5),4);W.beam([s*k,y,-k],[s*k*.95,y+2.8,k],.08,WD(b,.5),4);}}for(let i=0;i<9;i++){const x=-k+i*(2*k/8);W.box(x-.22,x+.22,1,H,k+.05,k+.14,WD(b,.38+.1*(i%3)));}for(const s of [-1,1])Cv.quad([s*(k+.08),1.2,s>0?k:-k],[s*(k+.08),1.2,s>0?-k:k],[s*(k-.15),H-1,s>0?-k:k],[s*(k-.15),H-1,s>0?k:-k],b.C(0x6b3a2c));W.box(-k,k,H,H+.9,k-.1,k+.05,WD(b,.5));for(const x of [-k,k])for(const z of [-1.5,1.5])W.beam([x-.16,.75,z],[x+.16,.75,z],.75,WD(b,.34),14);};
const ramM=b=>{const W=b.bat(0,0,'wood').at(0,0,0,0),F=b.bat(0,0,'flat').at(0,0,0,0),R=b.bat(0,0,'thatch').at(0,0,0,0);for(const x of [-1.2,1.2]){for(const z of [-2.2,2.2])W.beam([x,.4,z],[x*.9,2.9,z],.12,WD(b,.5),6);W.box(x-.1,x+.1,.5,.7,-2.6,2.6,WD(b,.5));for(const z of [-1.7,1.7])W.beam([x-.12,.55,z],[x+.12,.55,z],.55,WD(b,.34),12);}W.beam([0,1.5,-2.8],[0,1.5,3.6],.3,WD(b,.55),9);F.beam([0,1.5,3.5],[0,1.5,4.2],.34,b.C(0x33373c),9,.12);R.quad([-1.7,2.7,2.8],[0,3.7,2.8],[0,3.7,-2.8],[-1.7,2.7,-2.8],WD(b,.9));R.quad([0,3.7,2.8],[1.7,2.7,2.8],[1.7,2.7,-2.8],[0,3.7,-2.8],WD(b,.9));R.quad([0,3.7,2.8],[-1.7,2.7,2.8],[-1.7,2.7,-2.8],[0,3.7,-2.8],WD(b,.5));R.quad([1.7,2.7,2.8],[0,3.7,2.8],[0,3.7,-2.8],[1.7,2.7,-2.8],WD(b,.5));};
const boatM=b=>{const W=b.bat(0,0,'wood').at(0,0,0,0),n=10,w=t=>1.25*Math.sin(Math.PI*clamp(t*.86+.13,0,1))**.6,z=t=>-3.3+t*6.9;for(let i=0;i<n;i++){const a=i/n,c=(i+1)/n;for(const s of [-1,1]){const p=[[s*w(a)*.72,-.15,z(a)],[s*w(c)*.72,-.15,z(c)],[s*w(c),.78+.25*c*c,z(c)],[s*w(a),.78+.25*a*a,z(a)]];W.quad(p[0],p[1],p[2],p[3],WD(b,.5));W.quad(p[1],p[0],p[3],p[2],WD(b,.6));W.beam(p[3],p[2],.06,WD(b,.38),5);}W.quad([-w(a)*.72,.32,z(a)],[w(a)*.72,.32,z(a)],[w(c)*.72,.32,z(c)],[-w(c)*.72,.32,z(c)],WD(b,.55));}for(const q of [-1.6,0,1.5])W.box(-1,1,.62,.7,q-.16,q+.16,WD(b,.5));W.beam([0,.5,3.2],[0,2.3,3.5],.05,WD(b,.45),5);};
/** a field gun on wheels */
const gunP=(x,z,ry)=>b=>{const y=terrain(x,z),W=b.bat(x,z,'wood').at(x,y,z,ry),F=b.bat(x,z,'flat').at(x,y,z,ry),st=b.C(0x3a3f3a),dk=b.C(0x24272a);F.beam([0,1.25,-.7],[0,2.35,3.1],.17,st,12,.11);F.beam([0,1.15,-1.0],[0,1.3,-.5],.24,dk,12);F.beam([0,2.3,2.95],[0,2.4,3.25],.16,dk,12);for(const s of [-1,1]){W.beam([s*.25,1,.1],[s*.8,.12,-3],.1,WD(b,.5),6);for(let i=0;i<16;i++){const a=i/16*6.283,q=(i+1)/16*6.283;W.beam([s*.95,.8+Math.cos(a)*.78,Math.sin(a)*.78],[s*.95,.8+Math.cos(q)*.78,Math.sin(q)*.78],.075,WD(b,.4),4);if(i%2)W.beam([s*.95,.8,0],[s*.95,.8+Math.cos(a)*.78,Math.sin(a)*.78],.035,WD(b,.5),4);}}F.beam([-1,.8,0],[1,.8,0],.07,dk,8);F.box(-1.15,-.25,.7,1.9,.42,.47,st);F.box(.25,1.15,.7,1.9,.42,.47,st);b.addBox(x-1.1,x+1.1,y,y+1.9,z-1.1,z+1.1);b.COVER.push([x-Math.sin(ry)*2.2,z-Math.cos(ry)*2.2,1]);};
/** a burning torch or lantern on a pole */
const torch=(x,z,y)=>{put(b=>{const q=y===undefined?terrain(x,z):y;b.bat(x,z,'wood').at(0,0,0,0).beam([x,q,z],[x,q+1.9,z],.05,WD(b,.5),5);});return fireAt(x,z,.6,(y===undefined?terrain(x,z):y)+1.55);};
/* escorting: he moves only while someone is close and the way is clear */
const esc=(b,pts,near2,clearOf,on)=>{if(!b||b.stub||!b.alive)return false;if(b.wi===undefined)b.wi=0;G.mg=1;goal(b.pos.x,b.pos.z,2);const ok=all().some(p=>p.pos.distanceTo(b.pos)<near2)&&!G.bots.some(q=>q.alive&&q.team===1&&!q.safe&&q.sk===clearOf&&q.pos.distanceTo(b.pos)<70);b.goal=null;if(b.wi<pts.length){const t=pts[b.wi];if(Math.hypot(t[0]-b.pos.x,t[1]-b.pos.z)<(b.on?11:6)){b.wi++;on&&on(b.wi);}else b.path=ok?[t]:[];}if(!b.path.length)b.goal=new V3().copy(b.pos);if(b.hitT===undefined||G.t-b.hitT>5)b.hp=Math.min(b.mhp,b.hp+14);return b.wi>=pts.length;};
const road=(i,a=0,z)=>RD[i].filter((_,k)=>k%2===0).slice(a,z);
/** the start of a mission */
const mk=(name,o)=>({steps:o.steps,begin(){const [x,z,yaw]=o.p,p=open(x,z);P.pos.copy(p);P.yaw=yaw;P.fy=p.y;G.cp={x,z};G.ammo=(o.ammo||[]).slice();Object.assign(G,{go_:0,ld:0,am:0,wn:0,w2:0,ri:0,sv:0});if(o.build)put(o.build);for(const a of o.ammo||[])if(!o.noCrate)put(b=>b.crate(a[0],a[1],1,.3));o.set&&o.set();const hz=o.horse;if(hz){const q=addHorse(HOOK.horse?HOOK.horse():'bay',hz[0],hz[1],hz[2],{mine:1});if(o.on)mount(q);P.yaw=yaw;}mood(o.mood||0);if(o.cam){const c=o.cam,f=v=>[v[0],terrain(v[0],v[1])+v[2],v[1]];cine(f(c[0]),f(c[1]),f(c[2]),f(c[3]),c[4]||6,null,48);}h('title',name,'Mission '+G.lvl);}});
const ROW='Rowan',SC=SITES.camp,SV_=SITES.village,SK_=SITES.castle,SR=SITES.rival,SF=SITES.fort,SM=SITES.farm,SB=SITES.beacon;
/* ================= the missions ================= */
export const MS={
/* ---- 2. free three prisoners, then fight out together ---- */
m2:mk('Voices in the Mill',{p:[-486,372,-1.0],horse:[-490,378,-1.0],on:1,ammo:[[-618,470]],cam:[[-560,430,16],[-640,480,6],[-590,500,9],[-640,480,5],6],
 build:b=>{b.fence([[-660,466],[-644,462]]);b.fence([[-660,466],[-662,486]]);b.sandbags(-616,458,1,4,5);b.sandbags(-632,452,.3,4,5);b.campfire(-622,466);b.tent(-610,500,2.2,3.6,5,2.5,0x8a7468);},
 set(){G.pr=[[-656,471],[-655,478],[-650,468]].map(([x,z],i)=>bot({team:0,skin:['levy','ranger','levy'][i],gun:'rifle',x,z,yaw:1.2,pose:'idle',still:1,meek:1,hp:400,name:['Corin','Maud','Perrin'][i]}));grp('mill',7,-622,470,20);foe('mill',[[-630,450,'rifle',{loop:[[-600,446],[-645,452]],run:0}]]);},
 steps:[st({text:'Ride to the Old Mill',go:[-588,438,18],cp:[-570,425],say:[[ROW,'Three of ours never came back from the river post. A shepherd heard voices in the old mill.'],[ROW,'Get them out of there.','Get them the hell out of there.']]}),
  st({text:'Clear the guards at the mill',kill:'mill',mood:2}),
  st({text:'Free the prisoners',mood:1,uses:()=>G.pr.map((b,i)=>({x:[-656,-655,-650][i],z:[471,478,468][i],text:'Cut him loose',hold:.7,tag:['Corin','Maud','Perrin'][i],act(){if(!b.stub&&b.alive){b.meek=0;b.still=0;b.pose='';b.lead=1;b.h.hold(b.gk);}}})),end(){line(['Corin','About time! Hand me one of their rifles.','About damn time! Hand me one of their rifles.']);}}),
  st({text:'More raiders on the road. Fight them off',kill:'back',mood:2,start(){EXT.horn(.8,.3,98);atk('back',6,-540,392,-612,462);riders('back',2,-520,380,-610,455);}}),
  st({text:'Lead them back to the road',go:[-545,404,14],mood:1}),
  win('All three are home',[['Maud','They kept asking about Captain Rowan. They want him badly.'],[ROW,'Let them try. Good work out there.']])]}),
/* ---- 3. quiet: steal the orders ---- */
m3:mk('The Quiet Road',{p:[-440,290,1.2],ammo:[],cam:[[-366,330,34],[-331,352,3],[-352,344,17],[-331,352,2],6],
 build:b=>{for(const [x,z,r] of [[-340,362,.4],[-322,364,-.5],[-318,344,-1.4]])b.tent(x,z,r,3.6,5,2.5,0x8a7468);b.campfire(-331,352);b.pavilion(-341,340,1.57,6,5,0x5a1512);b.crate(-327,342,1.1,.3);b.barrel(-325,343);b.sandbags(-352,352,1.57,4,4);b.cart(-312,354,.4);},
 set(){const c={calm:1,run:0};foe('q',[[-334,356,'rifle',{...c,pose:''}],[-328,349,'shotgun',c],[-345,350,'rifle',{...c,loop:[[-356,338],[-356,366],[-336,372],[-310,362],[-310,336],[-338,328]]}],[-318,352,'rifle',c]]);foe('q',[[-398,352,'rifle',{...c,loop:[[-412,392],[-386,330]]}]]);if(G.cfg.diff)foe('q',[[-376,322,'rifle',{...c,loop:[[-390,306],[-352,314]]}]]);},
 steps:[st({text:'Sneak up to the raider camp',go:[-368,350,13],cp:[-432,300],hint:'Press C to crouch. Stay low and behind them, and they will not notice you',say:[[ROW,'Their orders are written down somewhere in that camp. I want to read them.'],[ROW,'No horses, no shooting. Get behind a guard and you can take him out quietly.']]}),
  st({text:'Steal the orders from the big tent',uses:[{x:-341,z:340,r:3.4,text:'Take the orders',hold:1.2,tag:'Orders'}],cp:[-380,340],tick(){if(G.loud&&!G.ld){G.ld=1;h('hint','Help is coming for them',3);atk('q',4,-262,372,-338,350);}}}),
  st({text:'Slip away to the north',go:[-352,262,10],say:[['You','Got them. Time to disappear.']],when:()=>!G.bots.some(b=>b.alive&&b.team===1&&b.tg===P&&b.pos.distanceTo(P.pos)<30)}),
  win('Nobody saw a thing',[[ROW,'They mean to burn Hollow Farm tomorrow. And now we know it.','The bastards mean to burn Hollow Farm tomorrow. And now we know it.']])]}),
/* ---- 4. defend the farm, put out the barn ---- */
m4:mk('Harvest of Smoke',{p:[-384,576,1.2],horse:[-398,602,0],ammo:[[-378,586],[-392,606]],cam:[[-330,560,18],[-378,592,3],[-356,630,10],[-382,590,3],6],
 build:b=>{b.sandbags(-346,588,1.57,5,5);b.sandbags(-352,612,1.0,5,5);b.sandbags(-372,628,.1,5,5);b.sandbags(-400,566,.2,5,5);b.sandbags(-362,560,.5,4,5);},
 set(){G.pr=[[-388,588],[-385,594],[-381,586],[-392,594]].map(([x,z],i)=>bot({team:0,skin:['fen','ranger','fen','ranger'][i],gun:'rifle',x,z,yaw:i,pose:'idle',still:1,civ:1,hp:900,name:['Old Tam','Brida','Young Tam','Nell'][i]}));ally([[-350,586,'rifle'],[-372,622,'mg'],[-404,570,'rifle']]);},
 steps:[st({text:'Get ready. They are coming from the east',wait:7,say:[['Brida','Soldiers? Thank God. They said they would be back with torches.'],['You','Stay by the well house and keep your heads down.']]}),
  st({text:'Hold off the first raiders',kill:'a',mood:2,start(){EXT.horn(.9,.4);atk('a',6,-262,590,-362,592);}}),
  st({text:'They are coming from the south too',kill:'b',start(){atk('b',5,-340,712,-376,614);riders('b',2,-250,560,-366,580);}}),
  st({text:'The barn is on fire. Put it out',mood:1,cp:[-384,590],start(){G.ff=[[-370,594],[-358,596],[-372,612]].map(p=>fireAt(...p,1));},uses:()=>[[-370,594],[-358,596],[-372,612]].map((p,i)=>({x:p[0],z:p[1],r:4,text:'Throw water on it',hold:1,tag:'Fire',act(){smokeOut(G.ff[i]);noise(3000,.6,.3,.8,{type:'highpass'});}})),say:[['Nell','The barn! The whole harvest is in there!']]}),
  st({text:'The last of them are at the gate',kill:'c',mood:2,start(){atk('c',5,-440,668,-392,600);atk('c',3,-276,620,-360,600);foe('c',[[-282,604,'mg',{name:'Torch Captain',skin:'boss',hp:300,goal:[-366,598],gr:12}]]);}}),
  win('The harvest is safe',[['Old Tam','Forty years I have worked this field. I owe you every grain of it.'],[ROW,'Hollow Farm stands. Word of that will travel.']],[-384,590])],
 }),
/* ---- 5. plant charges in the fort, then run ---- */
m5:mk('Black Powder',{p:[262,62,1.0],horse:[258,58,1.0],on:1,ammo:[[372,150]],cam:[[350,120,22],[430,170,4],[384,214,13],[436,172,3],6],
 build:b=>{for(const [x,z] of [[420,186],[452,178],[440,152]])for(const [a,c] of [[0,0],[.7,0],[0,.7],[.7,.7],[1.4,.3],[.3,1.4]])b.barrel(x+a,z+c);},
 set(){grp('fort',10,432,170,30);for(const q of world.perch.filter(p=>Math.hypot(p[0]-SF.x,p[2]-SF.z)<60)){const b=foe('fort',[[q[0],q[2],'sniper',{still:1}]])[0];if(!b.stub)b.pos.set(q[0],q[1],q[2]);}},
 steps:[st({text:'Ride to the Raider Fort',go:[372,138,20],cp:[350,120],say:[[ROW,'All their powder sits in one fort across the river. Every shell, every keg.'],[ROW,'Three charges. Then run like the devil.']]}),
  st({text:'Plant a charge on each powder stack',mood:2,cp:[378,148],uses:[[420,186],[452,178],[440,152]].map(p=>({x:p[0]+.6,z:p[1]+.6,r:3.6,text:'Plant the charge',hold:1,tag:'Powder'}))}),
  st({text:'Get out before it blows',time:30,exact:1,mood:2,start(){h('hint','Run for the west gate. Whistle for your horse with H',5);whistle();},only:1,zero(){for(const [i,p] of [[420,186],[452,178],[440,152]].entries())later(()=>{explode(new V3(p[0],terrain(...p)+1,p[1]),22,420,2);fireAt(p[0],p[1],2);},i*420);},late(){later(next,2600);},tick(){if(G.tmr>4&&all().every(p=>Math.hypot(p.pos.x-SF.x,p.pos.z-SF.z)>78)){G.tmr=3;if(G.net)X.cast({t:'tm',n:3});}}}),
  win('The fort is in pieces',[[ROW,'I saw that from the camp wall. I think they saw it from the moon.','I saw that from the camp wall. Holy hell.']])]}),
/* ---- 6. hold the bridge, with powder kegs to shoot ---- */
m6:mk('The Alder Bridge',{p:[72,-6,1.57],horse:[52,-12,1.57],ammo:[[74,4],[66,-9]],cam:[[60,-34,16],[110,0,6],[74,18,8],[118,0,7],6],
 build:b=>{b.sandbags(86,-2.6,1.57,3,5);b.sandbags(86,2.8,1.57,3,5);b.sandbags(76,-10,1.3,4,5);b.sandbags(76,9,1.8,4,5);b.cart(70,-14,.4);},
 set(){ally([[82,-9,'rifle'],[82,8,'mg'],[72,-12,'sniper'],[71,10,'rifle'],[64,0,'rifle']]).forEach(b=>b.home=1.57);for(const x of [112,128,142]){const y=floorAt(x,-2.6,14);const g=new THREE.Group(),m=new THREE.MeshStandardMaterial({color:0x6b4527,roughness:.8});for(const [a,c] of [[0,0],[.66,.1],[.3,.6]]){const q=new THREE.Mesh(new THREE.CylinderGeometry(.28,.28,.9,14),m);q.position.set(a,.45,c);q.castShadow=true;g.add(q);}g.position.set(x,y,-2.9);scene.add(g);target(x+.3,y+.5,-2.6,{r:.85,hp:25,tag:'Powder',opt:1,m:g,act(){explode(new V3(x,y+.5,-2),9.5,260,0,null);}});}},
 steps:[st({text:'Take your place at the bridge',go:[79,0,6],say:[['Hale','Everything they own has to cross this bridge.'],['Hale','We rolled powder kegs out on it. Shoot one when they bunch up.','We rolled powder kegs out on it. Shoot one when the bastards bunch up.']]}),
  st({text:'First wave',kill:'a',mood:2,cp:[62,-4],start(){EXT.horn(1,.5,98);atk('a',7,190,10,70,0,{path:[[152,0],[136,0],[112,0],[94,0]]});}}),
  st({text:'Second wave',kill:'b',start(){atk('b',6,200,14,68,0,{path:[[152,0],[136,0],[112,0],[94,0]],k:2});riders('b',3,230,24,66,0,{path:[[152,0],[130,0],[96,0]]});}}),
  st({text:'Third wave. Stop the Bridge Breaker',kill:'c',say:[['Hale','Here comes the big one!','Here comes the big bastard!']],start(){atk('c',6,196,12,68,0,{path:[[152,0],[136,0],[112,0],[94,0]],k:1});G.boss=bot({team:1,skin:'boss',gun:'mg',x:206,z:16,goal:[70,0],path:[[152,0],[128,0],[96,0]],gr:12,hp:520,name:'Bridge Breaker',boss:1,sk:'c'});}}),
  win('The bridge is ours',[['Hale','Not one of them got across. Not one.','Not one of them got across. Not one damn soul.']],[84,0])]}),
/* ---- 7. ride beside Rowan ---- */
m7:mk('Rowan’s Oath',{p:[-352,196,1.9],horse:[-350,186,1.9],on:1,ammo:[],cam:[[-318,190,14],[-350,178,3],[-330,160,6],[-348,176,2.5],6],
 build:b=>{b.sandbags(-196,-22,1.2,4,5);b.sandbags(-104,-54,1.5,4,5);b.cart(-188,8,.9);},
 set(){G.vip=bot({team:0,skin:'captain',gun:'rifle',horse:'chest',x:-340,z:176,yaw:1.9,hp:1500,name:'Rowan',key:1,trot:0});},
 steps:[st({text:'Ride with Rowan to Aldermere',mood:1,only:1,say:[[ROW,'I swore an oath to those people. Today I keep it.'],[ROW,'Stay close. They know I am on this road.']],hint:'Rowan only rides on while you are near him and the road is clear',
   tick(){const v=G.vip;if(v.stub)return;const r=road(0).filter(p=>p[0]>-320&&p[0]<-60),at=v.pos,go=n=>{G.am=n;mood(2);EXT.horn(.7,.3,98);G.cp={x:at.x-14,z:at.z+8};say(ROW,['','Ambush! By the wall!','More of them, and riders!','They are in the village. Push through!'][n]);};
    const ar=esc(v,r,48,'amb',i=>{if(i>=2&&G.am<1){go(1);atk('amb',5,at.x+52,at.z-58,at.x+16,at.z-16);}else if(i>=Math.floor(r.length*.5)&&G.am<2){go(2);atk('amb',3,at.x+50,at.z+52,at.x+14,at.z+12);riders('amb',3,at.x+95,at.z-20,at.x+12,at.z);}else if(i>=r.length-1&&G.am<3){go(3);grp('amb',6,SV_.x-22,SV_.z+22,20);}});
    G.left=live('amb');hunt('amb');if(ar&&G.am>2&&!G.left){G.nx=1;next();}}}),
  st({text:'Take Rowan to the village well',go:[SV_.x-4,SV_.z+20,9]}),
  win('An oath kept',[[ROW,'People of Aldermere! Creed stands with you. Who will stand with Creed?'],['Villagers','We will!']])]}),
/* ---- 8. long shots across the valley ---- */
m8:mk('Eyes on the Ridge',{p:[-372,-400,.5],horse:[-380,-404,.5],ammo:[[-366,-398]],cam:[[-330,-430,20],[-180,-540,10],[-366,-410,5],[-200,-540,8],6.5],
 build:b=>{for(const [x,z] of [[-228,-500],[-192,-470],[-150,-500],[-176,-548],[-232,-556]])b.sandbags(x-5,z+4,.8,4,5);b.sandbags(-358,-408,.5,5,5);b.sandbags(-350,-424,.9,4,5);b.tent(-380,-392,1);},
 set(){foe('eye',[[-226,-502,'sniper',{still:1}],[-190,-472,'sniper',{still:1}],[-148,-502,'sniper',{still:1}],[-174,-550,'sniper',{still:1}],[-230,-558,'sniper',{still:1}]].slice(0,G.cfg.diff?5:4));},
 steps:[st({text:'Take the long rifle',uses:[{x:-366,z:-398,text:'Pick up the Longwatch',tag:'Rifle',act(){lend('sniper','Right click to look through the scope. They will shoot back, so stay low');}}],say:[['Wren','Marksmen on the north ridge. Nobody has used this road in a week.'],['Wren','Take my rifle. You have steadier hands than me.']]}),
  st({text:'Take out the marksmen on the ridge',kill:'eye',mood:1,cp:[-366,-402]}),
  st({text:'They are coming down after you',kill:'rush',mood:2,start(){atk('rush',6,-262,-500,-360,-410);riders('rush',2,-250,-470,-352,-410);}}),
  st({text:'Raise our banner on the ridge',mood:0,uses:[{x:-182,z:-512,text:'Raise the banner',hold:1.2,tag:'Ridge',act(){flag(-182,-512,7,'creed',1.3);}}],hint:'Whistle for your horse with H'}),
  win('The road is open',[['Wren','Look at that. I can see all the way to the mountains.']],[-182,-512])]}),
/* ---- 9. house by house, then ring the bell ---- */
m9:mk('Bell Tower',{p:[-128,-34,1.57],horse:[-140,-36,1.57],ammo:[[-96,-38],[SV_.x+2,SV_.z+22]],cam:[[-90,0,22],[-30,-60,3],[-66,-10,9],[-44,-100,8],6.5],
 build:b=>{b.sandbags(SV_.x-10,SV_.z+6,1.2,4,5);b.sandbags(SV_.x+18,SV_.z+30,.4,4,5);b.sandbags(SV_.x+12,SV_.z-4,1.0,4,5);b.cart(SV_.x-36,SV_.z+4,1);},
 set(){squad(4,-122,-38);grp('w',4,-58,-46,12);grp('e',5,-2,-52,14);grp('s',4,-22,-24,10);grp('n',4,-44,-96,12);},
 steps:[st({text:'Clear the west houses',kill:'w',mood:2,cp:[-104,-36],say:[[ROW,'Blackmoor took Aldermere in the night. We take it back now, house by house.']]}),
  st({text:'Clear the south houses',kill:'s'}),st({text:'Clear the east houses',kill:'e',cp:[-62,-44]}),
  st({text:'Clear the churchyard',kill:'n'}),
  st({text:'Ring the church bell',uses:[{x:-47.4,z:-101.5,r:4,text:'Ring the bell',hold:1.2,tag:'Bell',act(){for(let i=0;i<5;i++)later(()=>EXT.horn(.8,0,392),i*900);}}]}),
  st({text:'Hold the village square',zone:[SV_.x+4,SV_.z+20,26],hold:40,cp:[-40,-52],say:[['Hale','They heard the bell too. Here they come!','They heard the bell too. Here the bastards come!']],start(){atk('back',5,70,-6,-20,-40,{path:[[30,-22]]});later(()=>{if(host()&&!G.over)atk('back',5,-66,-190,-30,-50);},17000);}}),
  win('Aldermere is free',[['Hale','Listen to that bell. My mother was married to that bell.']],[SV_.x+4,SV_.z+20])]}),
/* ---- 10. cavalry charge ---- */
m10:mk('Cavalry Morning',{p:[442,-226,1.0],horse:[442,-226,1.0],on:1,ammo:[[456,-214]],cam:[[470,-180,12],[440,-226,2],[456,-206,4],[440,-228,2],6],
 build:b=>{for(const [x,z] of [[506,-72],[514,-62],[522,-50],[532,-40]])b.sandbags(x,z,.8,5,4);for(const [x,z] of [[590,-10],[602,2],[612,14]])b.sandbags(x,z,.8,5,4);b.tent(626,-8,1,3.6,5,2.5,0x8a7468);b.tent(634,4,1,3.6,5,2.5,0x8a7468);},
 set(){const L=squad(7,434,-234,{horse:'chest'});grp('l1',9,522,-50,16);grp('l2',8,612,4,14);G.fl=flag(618,8,7,'rival',1.4);},
 steps:[st({text:'Form up',wait:6,say:[['Isolde','Riders of Creed! Stirrup to stirrup!'],['Isolde','We go through them, and we do not stop!','We go through the bastards, and we do not stop!']],end(){EXT.horn(1,0,147);EXT.horn(.8,0,196);}}),
  st({text:'Charge! Break the first line',kill:'l1',mood:2,hint:'Hold Shift to gallop. You can shoot from the saddle',cp:[486,-130]}),
  st({text:'Break the second line',kill:'l2',cp:[540,-60]}),
  st({text:'Cut down their banner',uses:[{x:618,z:8,r:4,text:'Pull down the banner',hold:1,tag:'Banner',act(){G.fl.visible=false;flag(618,8,7,'creed',1.4);}}]}),
  st({text:'Their riders are coming. Meet them',kill:'rd',start(){EXT.horn(.9,.5,98);riders('rd',6,742,-60,620,0);}}),
  win('The meadow is ours',[['Isolde','Ha! They will tell stories about that charge.']])]}),
/* ---- 11. chase the prisoner wagon ---- */
m11:mk('The Prisoner Wagon',{p:[-424,262,0],horse:[-424,262,0],on:1,ammo:[],cam:[[-434,306,5],[-437,330,1.5],[-432,314,3],[-438,346,1.5],4],
 set(){const path=[...road(4).filter(p=>p[1]>330),[-356,552],[-334,580],[-332,630],[-318,700],...road(8).filter(p=>p[0]>-300)];G.wg=mover(wagonM(1),-437,322,path,{sp:()=>[7.2,8.6,9.6][G.cfg.diff],team:'dark',turn:1.6,ac:3,len:2.4});G.dr=rider(G.wg,[0,.95,1.2],{name:'Driver',sk:'drv',hp:120});for(let i=0;i<(G.cfg.diff?4:3);i++){const b=bot({team:1,skin:'foe',gun:'rifle',horse:'dark',x:-437+i*3,z:334+i*6,yaw:0,path:path.map(p=>p.slice()),goal:[90,860],sk:'esc',acc:.7});if(b.on)b.on.cap=10;}},
 steps:[st({text:'Catch the wagon and stop the driver',mood:2,say:[[ROW,'They have our people in a cage on wheels. Do not let that wagon reach the south pass!'],[ROW,'Shoot the driver, not the cage.']],hint:'Gallop with Shift. Shoot the driver to stop the wagon',
   tick(){const w=G.wg;goal(w.pos.x,w.pos.z,3);G.mg=1;if(w.done&&G.dr.alive)finish(false,'Mission failed','The wagon got away');},when:()=>!G.dr.alive,end(){G.wg.stop=1;}}),
  st({text:'Deal with the escort',kill:'esc',start(){for(const b of G.bots)if(b.sk==='esc'){b.path=[];b.goal=new V3(G.wg.pos.x,0,G.wg.pos.z);b.gr=20;}}}),
  st({text:'Break the lock',uses:()=>[{x:G.wg.pos.x,z:G.wg.pos.z,y:G.wg.pos.y,m:G.wg,r:4.5,text:'Break the lock',hold:1.2,tag:'Cage',act(){ally([0,1,2].map(i=>[G.wg.pos.x-3+i,G.wg.pos.z-4,'rifle',{lead:1,name:['Ansel','Greta','Tobin'][i]}]));}}],after:2}),
  win('The cage is empty',[['Greta','I thought we were finished. I owe you a very large drink.','I thought we were finished. I owe you one hell of a drink.']])]}),
/* ---- 12. across the lake in a storm ---- */
m12:mk('Under the Rain',{p:[178,612,1.2],ammo:[[474,690]],mood:1,cam:[[232,600,8],[200,640,1],[214,622,4],[330,660,1],6],
 build:b=>{b.tent(484,700,-1.2,3.6,5,2.5,0x8a7468);b.tent(490,684,-1.4,3.6,5,2.5,0x8a7468);b.sandbags(462,692,1.57,5,5);b.sandbags(460,676,1.4,4,5);b.crate(478,694,1,.3);b.campfire(480,690);b.campfire(470,662);},
 set(){G.bt=mover(boatM,207,640,[[240,650],[290,655],[330,664],[390,674],[436,681]],{water:1,sp:()=>G.go_?4.6:0,near:5,turn:.5,flat:0,yaw:1.4});G.b2=mover(boatM,352,742,[[346,700],[326,640],[352,592],[392,640],[380,700],[340,650],[360,600],[392,650]],{water:1,sp:()=>G.go_?3.2:0,near:6,turn:.6});for(const [i,o] of [[0,[0,.42,-1.4]],[1,[.1,.42,.4]],[2,[0,.42,2]]].slice(0,G.cfg.diff?3:2))rider(G.b2,o,{sk:'bt',acc:.6,hp:70});grp('sh',7,470,688,18);},
 steps:[st({text:'Get in the boat',uses:[{x:200,z:632,r:7,text:'Get in the boat',tag:'Boat',act(){P.boat={m:G.bt,x:(G.ix||0)%2?.45:-.1,z:-1.2+(G.ix||0)*.9};P.crouch=false;if(host())G.go_=1;}}],say:[['Wren','Nobody crosses the lake in a storm. So nobody is watching it.']]}),
  st({text:'Cross the lake',mood:2,show:'bt',when:()=>G.bt.done,hint:'The boat steers itself. Watch the dark for their patrol boat',tick(){G.left=live('bt');}}),
  st({text:'Clear the far shore',kill:'sh',cp:[460,688],start(){P.boat=null;const p=open(459+(G.ix||0)*2,687);P.pos.copy(p);P.fy=p.y;for(const b of G.bots)if(b.sk==='bt')b.sk='x';}}),
  st({text:'Put out both signal fires',mood:1,uses:[[480,690],[470,662]].map(p=>({x:p[0],z:p[1],text:'Kick out the fire',hold:1,tag:'Fire',act(){const i=world.fires.findIndex(f=>Math.hypot(f.x-p[0],f.z-p[1])<1);if(i>=G.fire0)world.fires[i].fire=0;}}))}),
  st({text:'A patrol saw the fires go dark',kill:'pt',mood:2,start(){atk('pt',5,540,648,474,684);}}),
  win('The east bank is dark',[['Wren','No fires, no warning. The whole army can cross behind us now.']])]}),
/* ---- 13. silence three guns under fire ---- */
m13:mk('Iron on the Hill',{p:[556,176,2.4],horse:[550,178,2.4],ammo:[[560,168],[640,76]],mood:1,cam:[[640,100,20],[690,60,3],[668,92,8],[692,60,3],6],
 build:b=>{for(const [x,z] of [[674,64],[694,48],[712,70]])gunP(x,z,-2.2)(b);b.sandbags(660,78,.8,6,5);b.sandbags(648,58,1.2,5,5);b.sandbags(684,80,.2,5,5);b.sandbags(620,96,.9,5,5);b.sandbags(600,120,.9,5,5);b.tent(716,50,2,3.6,5,2.5,0x8a7468);},
 set(){grp('gun',9,688,62,24);grp('low',4,632,96,14);G.shA=1;G.shell=9;G.mx=690;G.mz=60;squad(3,548,182);},
 steps:[st({text:'Get up the hill under their guns',go:[628,92,16],cp:[566,164],mood:2,hint:'Listen for the whistle of the shells, and keep moving',say:[[ROW,'Those three guns can reach Greywatch. They have to go.','Those three damn guns can reach Greywatch. They have to go.']]}),
  st({text:'Spike all three guns',cp:[612,108],uses:[[674,64],[694,48],[712,70]].map(p=>({x:p[0],z:p[1],r:3.8,text:'Spike the gun',hold:1.2,tag:'Gun',act(){const y=terrain(...p);later(()=>{explode(new V3(p[0],y+1,p[1]),5,60,2);fireAt(p[0],p[1],1);},2500);h('hint','It blows in a moment. Step back',2);}})),end(){G.shell=0;}}),
  st({text:'Clear the rest off the hill',kill:'gun'}),
  win('The guns are quiet',[['You','Three guns, three holes in the ground.'],[ROW,'I can hear the birds again. Come home.']],[690,60])]}),
/* ---- 14. carry the letter against the clock ---- */
m14:mk('The King’s Letter',{p:[-442,112,2.2],horse:[-449,104,2.9],ammo:[],cam:[[-470,80,12],[-441,110,2],[-452,98,4],[-440,110,1.6],5],
 build:b=>{b.fence([[-534,-84],[-512,-60]]);b.cart(-548,-96,.7);b.sandbags(-560,-100,.7,4,5);b.sandbags(-646,-226,.9,4,5);b.cart(-668,-250,1);},
 set(){G.vip=bot({team:0,skin:'captain',gun:'rifle',x:-437,z:107,yaw:-.8,pose:'idle',still:1,hp:900,name:'Rowan',key:2});G.kg=bot({team:0,skin:'warden',gun:'pistol',x:-786,z:-330,yaw:1.57,pose:'idle',still:1,hp:900,name:'King Aldric',key:2});ally([[-760,-326],[-760,-334],[-782,-322],[-782,-338]]).forEach(b=>b.home=1.57);grp('r',5,-548,-100,14);grp('r',5,-656,-240,14);},
 steps:[st({text:'Take the letter from Rowan',uses:[{x:-437,z:107,text:'Take the letter',tag:'Rowan'}],say:[[ROW,'This goes into the king’s own hand. Nobody else’s.']]}),
  st({text:'Ride for Castle Creed',mood:2,time:105,fail:'The king rode out without the letter',cp:[-446,70],go:[-700,-274,24],hint:'You do not have to fight. Just ride',start(){riders('r',3,-470,10,-520,-60);later(()=>{if(host()&&!G.over)riders('r',3,-640,-130,-640,-220);},16000);},say:[[ROW,'He leaves before the hour is out. Ride!','He leaves before the hour is out. Ride like hell!']]}),
  st({text:'Bring the letter to the king',mood:0,cp:[-740,-316],uses:[{x:-786,z:-330,r:4,text:'Give the king the letter',hold:.6,tag:'King Aldric'}]}),
  st({text:'Listen to the king',hear:1,say:[['King Aldric','So. They are building siege towers in the valley below us.'],['King Aldric','You had better stay the night, soldier. You are going to be busy in the morning.']]}),
  win('Delivered by hand',[['King Aldric','Bar the gate. Wake everyone.']],[-780,-330])]}),
/* ---- 15. burn the siege towers before they arrive ---- */
m15:mk('Siege Engines',{p:[-744,-318,1.57],horse:[-756,-322,1.57],ammo:[[-738,-314],[-738,-346]],mood:1,cam:[[-690,-290,22],[-620,-330,8],[-716,-312,8],[-630,-330,8],6.5],
 build:b=>{for(const z of [-360,-344,-316,-300])b.sandbags(-722,z,1.57,6,5);},
 set(){ally([[-726,-360,'rifle'],[-726,-344,'mg'],[-726,-316,'rifle'],[-726,-300,'sniper'],[-740,-330,'rifle']]).forEach(b=>b.home=1.57);G.tw=[[-598,-378,-368],[-590,-330,-330],[-600,-282,-292]].map(([x,z,e],i)=>mover(towerM,x-i*0,z,[[-660,(z+e)/2],[-738,e]],{sp:()=>[.42,.6,.75][G.cfg.diff],rad:3,len:3,near:3,turn:.3,ac:1}));},
 steps:[st({text:'Burn the siege towers before they reach the wall',mood:2,cp:[-738,-324],hint:'Get close to a tower and hold E to set it on fire',say:[['King Aldric','Three towers. If one of them touches my wall, this castle falls.'],['Hale','They are only wood. Wood burns!']],
   start(){for(const [i,t] of G.tw.entries())atk('tw',3,t.pos.x-9,t.pos.z,-700,t.pos.z,{run:0,gr:18,k:i});},
   uses:()=>G.tw.map((t,i)=>({x:t.pos.x,z:t.pos.z,y:t.pos.y,m:t,r:5.5,text:'Set it on fire',hold:1.3,tag:'Tower',act(){t.stop=1;t.gone=1;const f=fireAt(t.pos.x,t.pos.z,2,t.pos.y+2);noise(500,.8,.8,1.5);h('hint','It is burning!',2);}})),
   tick(){const d=G.tw.find(t=>t.done&&!t.gone);if(d)finish(false,'Mission failed','A siege tower reached the wall');G.left=live('tw');if(!G.w2&&G.uses.filter(u=>u.done).length>=1){G.w2=1;atk('tw',5,-560,-330,-690,-330);}}}),
  st({text:'Drive off the rest',kill:'tw'}),
  win('The wall stands',[['King Aldric','Three bonfires. I have never liked a view so much.','Three bonfires. Best damn view in the kingdom.']],[-726,-330])]}),
/* ---- 16. three breaches, the castle guns and a ram ---- */
m16:mk('The Long Wall',{p:[-742,-334,1.57],horse:[-756,-338,1.57],ammo:[[-740,-316],[-732,-372],[-732,-288]],mood:1,cam:[[-690,-250,24],[-726,-330,2],[-700,-290,12],[-724,-330,2],6.5],
 build:b=>{for(let z=-394;z<-268;z+=6.5)if(Math.abs(z+376)>4&&Math.abs(z+330)>4&&Math.abs(z+284)>4)b.sandbags(-718,z,1.57,6.4,6);for(const z of [-376,-284])b.cart(-728,z+9,.3);},
 set(){ally([[-724,-366,'rifle'],[-724,-342,'mg'],[-724,-318,'rifle'],[-724,-294,'rifle'],[-736,-330,'sniper'],[-726,-386,'rifle']]).forEach(b=>b.home=1.57);G.sig={x:-738,z:-328,r:3.4,keep:1,opt:1,cd:16,text:'Call the castle guns',tag:'Castle guns',act(){const L=G.bots.filter(b=>b.alive&&b.team===1&&!b.safe&&b.pos.x>-712);if(!L.length)return h('hint','Nothing in range yet',2);let b=L[0],m=-1;for(const q of L){const n=L.filter(o=>o.pos.distanceTo(q.pos)<12).length;if(n>m){m=n;b=q;}}barrage(b.pos.x,b.pos.z,4);line(['Gunner','Shells on the way!']);}};},
 steps:[st({text:'The north gap. Hold it',kill:'n',mood:2,cp:[-742,-340],uses:()=>[G.sig],say:[['King Aldric','Three gaps in the earthwork, and not enough of us. So run fast.'],['Gunner','Our guns are loaded. Give the signal from the gate.']],start(){EXT.horn(1,.5,98);atk('n',8,-610,-392,-724,-378);}}),
  st({text:'Now the south gap',kill:'s',uses:()=>[G.sig],start(){EXT.horn(.9,.5,98);atk('s',8,-612,-268,-724,-284);}}),
  st({text:'They have a ram. Burn it before it reaches the gate',pre(){G.rm=mover(ramM,-596,-330,[[-660,-330],[-752,-330]],{sp:()=>[.8,1.1,1.35][G.cfg.diff],rad:2.4,len:3,near:4});},uses:()=>[{x:-596,z:-330,m:G.rm,r:5,text:'Set the ram on fire',hold:1.2,tag:'Ram',act(){G.rm.stop=1;G.rm.gone=1;fireAt(G.rm.pos.x,G.rm.pos.z,1,G.rm.pos.y+1.5);}},G.sig],start(){atk('m',7,-604,-330,-712,-330,{run:0});},tick(){if(G.rm.done&&!G.rm.gone)finish(false,'Mission failed','The ram broke the gate');}}),
  st({text:'Both sides at once. Hold on',kill:'z',uses:()=>[G.sig],start(){atk('z',6,-606,-390,-722,-376);atk('z',6,-608,-270,-722,-286);for(const b of G.bots)if(b.sk==='m')b.sk='z';}}),
  win('They broke on the wall',[['King Aldric','You held it. I did not think anyone could.']],[-726,-330])]}),
/* ---- 17. burn the winter stores and ride ---- */
m17:mk('Winter Stores',{p:[392,-690,2.8],horse:[386,-684,2.8],on:1,ammo:[[404,-754]],mood:1,cam:[[400,-740,20],[440,-800,3],[420,-770,8],[440,-800,3],6],
 build:b=>{for(const [x,z,r] of [[424,-806,0],[448,-800,1.5708],[440,-828,0],[466,-820,1.5708]])b.house(x,z,8,11,r,{thatch:1,smoke:false});for(const [x,z] of [[434,-800],[436,-803],[456,-812],[454,-815],[430,-820]])b.hay(x,z,x);b.cart(452,-788,.3);b.sandbags(418,-786,.3,5,5);b.sandbags(446,-780,0,5,5);b.campfire(438,-790);},
 set(){grp('st',9,440,-806,26,G.cfg.diff?{}:{});G.fx_=[];},
 steps:[st({text:'Ride down into the valley',go:[420,-768,18],cp:[404,-730],say:[['Wren','Their whole winter sits in four barns. Grain, salt beef, lamp oil.'],['Wren','No food, no army.']]}),
  st({text:'Burn all four barns',mood:2,cp:[408,-752],uses:[[424,-798.6],[440.6,-800],[440,-820.6],[458.6,-820]].map((p,i)=>({x:p[0],z:p[1],r:4,text:'Burn the barn',hold:1,tag:'Barn',act(){const c=[[424,-806],[448,-800],[440,-828],[466,-820]][i],y=terrain(...c)+3.6;fireAt(c[0],c[1],2,y);fireAt(c[0]+2,c[1]-3,1,y+1);}}))}),
  st({text:'Ride out before their riders close in',time:60,mood:2,go:[470,-610,18],fail:'Their riders caught you',hint:'Whistle for your horse with H',start(){whistle();riders('ch',5,330,-850,420,-790);riders('ch',2,560,-850,470,-800);}}),
  win('A hungry winter',[['Wren','Smell that? Burnt porridge, for ten thousand.']])]}),
/* ---- 18. find the lost patrol by ear ---- */
m18:mk('Brothers in Mist',{p:[20,470,1.2],ammo:[[24,474]],mood:1,cam:[[50,490,9],[90,540,2],[34,478,5],[100,560,2],6],
 build:b=>{b.cart(64,530,.7);b.sandbags(146,590,.3,4,4);b.crate(84,614,1,.2);b.cart(148,548,1.2);},
 set(){G.lost=[[62,526,'Aldous'],[150,586,'Tamsin'],[82,612,'Osgood']].map(([x,z,n])=>bot({team:0,skin:'ranger',gun:'rifle',x,z,pose:'idle',still:1,meek:1,hp:420,name:n}));const c={calm:1,run:0};foe('fog',[[100,548,'rifle',{...c,loop:[[74,540],[126,552],[104,572]]}],[126,596,'rifle',{...c,loop:[[138,600],[104,600],[118,576]]}],[96,594,'shotgun',c],[58,556,'rifle',{...c,loop:[[50,540],[64,580]]}]]);if(G.cfg.diff)foe('fog',[[140,566,'rifle',c],[72,596,'rifle',c]]);G.wh=0;},
 steps:[st({text:'Find the lost patrol in the mist',cp:[24,472],hint:'Listen for their whistles. They will tell you which way to go',say:[['Bram','Three of them walked into this marsh. Three days ago.'],['Bram','Whistle. If they are alive, they will whistle back.']],uses:()=>[[62,526,'Aldous'],[150,586,'Tamsin'],[82,612,'Osgood']].map(([x,z,n],i)=>({x,z,r:3.4,hid:20,text:'Help '+n+' up',hold:.8,tag:n,act(){const b=G.lost[i];if(!b.stub&&b.alive){b.meek=0;b.still=0;b.pose='';b.lead=1;b.h.hold(b.gk);}line([n,['I thought you were a ghost.','Took you long enough!','Is it over? Are we going home?'][i],['I thought you were a damn ghost.','Took you long enough!','Is it over? Are we going home?'][i]]);}})),
   tick(){G.wh-=1/60;if(G.stT>(G.wn||4)){G.wn=G.stT+8;const L=G.uses.filter(u=>!u.done).sort((a,b)=>Math.hypot(a.x-P.pos.x,a.z-P.pos.z)-Math.hypot(b.x-P.pos.x,b.z-P.pos.z));const u=L[0];if(u){const d=Math.hypot(u.x-P.pos.x,u.z-P.pos.z),a=Math.atan2(u.x-P.pos.x,-(u.z-P.pos.z)),n=['north','north-east','east','south-east','south','south-west','west','north-west'][((Math.round(a/(Math.PI/4))%8)+8)%8];EXT.whistle();h('hint',`A whistle to the ${n}, ${d<30?'very close':d<70?'not far':'a long way off'}`,5);}}}}),
  st({text:'Lead them out of the marsh',go:[30,620,12],mood:2,start(){later(()=>{if(host()&&!G.over)atk('amb',6,30,662,40,606);},1500);EXT.horn(.7,.2,98);},kill:'amb',wait:3}),
  win('Nobody left behind',[['Tamsin','I am never going fishing again.'],['Bram','Count them. One, two, three. Good.']])]}),
/* ---- 19. work out who the spy is ---- */
m19:(()=>{const who=[['Osric','fen','tan'],['Dunn','ranger','green'],['Edda','winter','white'],['Finch','night','black']],at=[[-20,-36],[-8,-44],[-40,-52],[-16,-22]],spy=()=>G.sid;
 return mk('The Double Agent',{p:[-86,-36,1.57],horse:[-94,-34,1.57],ammo:[[SV_.x-12,SV_.z+26]],cam:[[-60,-10,14],[-26,-44,2],[-50,-26,6],[-26,-44,2],6],
 set(){G.sid=new Date().getDate()%4;G.sp=who.map(([n,s],i)=>bot({team:0,skin:s,gun:'pistol',x:at[i][0],z:at[i][1],yaw:i*1.5,pose:'idle',still:1,civ:1,hp:500,name:n}));G.wt_=[[-44,-34,'Widow Marsh'],[4,-52,'The smith'],[-30,-66,'Brother Pell']].map(([x,z,n])=>bot({team:0,skin:'levy',gun:'pistol',x,z,pose:'idle',still:1,civ:1,hp:500,name:n}));},
 steps:[st({text:'Ask around about the spy',say:[[ROW,'Somebody in Aldermere sells our plans to Blackmoor. Four people knew the last one.'],[ROW,'Talk to everyone. Then tell me which of the four it was.']],hint:'Three people saw something. Put it together',uses:()=>{const o=[0,1,2,3].filter(i=>i!==spy());return[[-44,-34,'Widow Marsh'],[4,-52,'The smith'],[-30,-66,'Brother Pell']].map(([x,z,n],i)=>({x,z,r:3.4,text:'Talk to '+n,tag:n,act(){const q=who[o[i]];line([n,[`It was not ${q[0]}. We were mending my roof together all that night.`,`I trust the one in ${q[2]}. ${q[0]} was at my forge till dawn.`,`${q[0]}? No. ${q[0]} was praying with me when the rider left.`][i]]);}}));}}),
  st({text:'Name the spy',only:1,hint:'Osric wears tan, Dunn green, Edda white, Finch black',uses:()=>who.map(([n],i)=>({x:at[i][0],z:at[i][1],r:3,text:'Accuse '+n,hold:.8,tag:n,keep:1,opt:1,cd:5,act(){if(i===spy()){if(!G.nx){G.nx=1;next();}}else line([n,'Me? I have bled for this village! Look again.','Me? I have bled for this damn village! Look again.']);}}))}),
  st({text:'The spy is running. Stop them',mood:2,kill:'spy',cp:[-60,-120],start(){const i=spy(),b=G.sp[i];line([who[i][0],'You should have kept your nose out of this!','You should have kept your damn nose out of this!']);whistle();if(host()){const p=b.pos.clone();const k=G.bots.indexOf(b);b.h.dispose();G.bots.splice(k,1);G.boss=bot({team:1,skin:who[i][1],gun:'rifle',horse:'dark',x:-34,z:-128,yaw:3,path:road(7).filter(q=>q[1]<-140&&q[1]>-620),goal:[-142,-610],gr:18,hp:260,name:who[i][0]+' the spy',boss:1,sk:'spy'});if(G.boss.on)G.boss.on.cap=10.5;G.boss.mark=1;foe('spy',[[-150,-598,'rifle'],[-134,-606,'rifle'],[-142,-622,'shotgun']]);}},tick(){if(G.boss&&G.boss.alive){G.mg=1;goal(G.boss.pos.x,G.boss.pos.z,3);}},hint:'Get on your horse. H to whistle'}),
  win('The leak is closed',[[ROW,'All those letters, all those ambushes. It ends here.']])]});})(),
/* ---- 20. take back the beacon ---- */
m20:mk('Raven Down',{p:[-306,236,1.3],horse:[-312,230,1.3],ammo:[[-262,300],[SB.x-5,SB.z+8.4]],mood:1,cam:[[-230,300,18],[SB.x,SB.z,4],[-214,372,8],[SB.x,SB.z,3],6],
 build:b=>{b.sandbags(-206,338,.9,5,5);b.sandbags(-184,332,.2,5,5);b.sandbags(-212,362,1.5,5,5);b.sandbags(-238,312,.9,4,5);b.tent(-178,360,1,3.6,5,2.5,0x8a7468);},
 set(){squad(3,-310,242);grp('bc',9,-194,346,20);grp('lo',4,-240,312,12);G.fl=flag(SB.x+4,SB.z-5,7,'rival',1.2);},
 steps:[st({text:'Fight up the beacon road',kill:'lo',mood:2,cp:[-284,262],say:[[ROW,'The beacon went dark last night. Without it we are blind.'],['Bram','Then let us go and switch it back on.']]}),
  st({text:'Clear the top of the hill',kill:'bc',cp:[-250,304]}),
  st({text:'Light the beacon again',cp:[SB.x-8,SB.z+8],uses:[{x:SB.x,z:SB.z,r:4.4,text:'Light the beacon',hold:1.2,tag:'Beacon',act(){fireAt(SB.x,SB.z,2,terrain(SB.x,SB.z)+1.2);G.fl.visible=false;flag(SB.x+4,SB.z-5,7,'creed',1.2);}}]}),
  st({text:'Hold the hill until help arrives',zone:[SB.x,SB.z,24],hold:45,mood:2,start(){atk('ct',5,-120,410,SB.x,SB.z);later(()=>{if(host()&&!G.over)atk('ct',5,-250,420,SB.x,SB.z);},15000);later(()=>{if(host()&&!G.over)atk('ct',4,-130,270,SB.x,SB.z);},30000);}}),
  win('The beacon burns',[['Bram','There. One by one, look. Every hill is answering.']],[SB.x,SB.z])]}),
/* ---- 21. take the fort by night ---- */
m21:mk('Fort Without Sleep',{p:[356,132,.9],horse:[350,128,.9],ammo:[[372,148],[SF.x-18,SF.z]],mood:1,cam:[[368,120,24],[430,170,3],[388,148,10],[430,170,2],6],
 build:b=>{b.sandbags(374,156,1.2,5,5);b.sandbags(376,140,1.2,4,5);},
 set(){squad(5,352,140);grp('a',5,402,182,12);grp('b',6,428,176,14);grp('c',5,440,156,12);for(const q of world.perch.filter(p=>Math.hypot(p[0]-SF.x,p[2]-SF.z)<60)){const b=foe('b',[[q[0],q[2],'sniper',{still:1}]])[0];if(!b.stub)b.pos.set(q[0],q[1],q[2]);}torch(392,178);torch(446,168);torch(430,196);G.f3=[[402,182],[428,176],[440,158]].map(p=>flag(p[0]+2,p[1]+2,5,'rival',1));},
 steps:[st({text:'Take the west yard',zone:[402,182,13],hold:9,mood:2,cp:[368,148],say:[['Isolde','They rebuilt the whole fort in a month. So this time we keep it.']],end(){G.f3[0].paint('creed');}}),
  st({text:'Take the middle yard',zone:[428,176,14],hold:10,cp:[392,178],start(){G.f3[0].paint('creed');}}),
  st({text:'Take the commander’s tent',zone:[440,158,13],hold:10,start(){G.f3[1].paint('creed');}}),
  st({text:'They want it back. Hold the fort',kill:'z',cp:[424,176],start(){G.f3[2].paint('creed');EXT.horn(1,.5,98);atk('z',7,500,90,432,160,{path:[[452,126]]});atk('z',5,340,190,404,180);riders('z',3,520,70,440,150,{path:[[458,112]]});}}),
  win('The fort flies our flag',[['Isolde','Now. Who wants the first watch?'],['Everyone','...'],['Isolde','Fine. I will take it.','Fine, damn it. I will take it.']],[428,176])]}),
/* ---- 22. the overseer ---- */
m22:mk('The Overseer',{p:[590,-690,2.2],horse:[584,-684,2.2],ammo:[[604,-712]],mood:1,cam:[[650,-720,16],[700,-768,3],[668,-740,7],[700,-770,3],6],
 build:b=>{b.watch(676,-744);b.tent(704,-748,1,3.6,5,2.5,0x8a7468);b.tent(716,-756,1.4,3.6,5,2.5,0x8a7468);b.pavilion(700,-772,2.4,7,6,0x5a1512);b.sandbags(668,-760,1.2,5,5);b.sandbags(684,-738,.3,5,5);for(const [x,z] of [[690,-752],[692,-753],[712,-772]])b.crate(x,z,1.1,.3);for(const [x,z] of [[722,-770],[724,-768]])b.barrel(x,z);b.cart(682,-770,.5);b.campfire(696,-758);const y=terrain(736,-790),W=b.bat(736,-790,'wood').at(736,y,-790,-.7);for(const s of [-1,1])W.beam([s*2,-.5,0],[s*1.7,3.4,0],.22,b.sh(.5),6);W.beam([-2.3,3.4,0],[2.3,3.4,0],.22,b.sh(.5),6);b.bat(736,-790,'stone').at(0,0,0,0).beam([740,y-2,-794],[737,y+6,-792],7,b.sh(.7),9,3);b.bat(736,-790,'flat').at(736,y,-790,-.7).quad([-1.7,0,.25],[1.7,0,.25],[1.6,3.3,.25],[-1.6,3.3,.25],b.C(0x050505));},
 set(){grp('gd',9,694,-756,24);const q=G.temp.flatMap(t=>t.perch)[0];if(q){const b=foe('gd',[[q[0],q[2],'sniper',{still:1}]])[0];if(!b.stub)b.pos.set(...q);}},
 steps:[st({text:'Reach the mine',go:[656,-738,20],cp:[628,-720],say:[[ROW,'The king’s overseer runs that mine with our people in chains. His name is Krail.'],[ROW,'I do not want him captured.']]}),
  st({text:'Get past his guards',kill:'gd',mood:2}),
  st({text:'Finish Overseer Krail',mood:2,kill:'krail',cp:[676,-748],say:[['Krail','Do you know what one of you is worth? Nothing!','Do you know what one of you is worth? Not a damn thing!']],start(){G.boss=bot({team:1,skin:'boss',gun:'shotgun',x:704,z:-766,goal:[696,-756],gr:14,hp:640,acc:1.1,name:'Overseer Krail',boss:1,sk:'krail'});},
   tick(){const b=G.boss;if(b&&!b.stub&&b.alive&&!b.fled&&b.hp<b.mhp*.5){b.fled=1;line(['Krail','My horse! Bring me my horse!']);mountBot(b,'dark');b.path=[[650,-752],[600,-768],[520,-790],[420,-800],[330,-806],[262,-846]];b.goal=new V3(262,0,-846);b.gr=20;b.cov=null;if(b.on)b.on.cap=10.5;whistle();h('hint','He is riding off. Get on your horse and run him down',5);}if(b&&b.fled&&b.alive){G.mg=1;goal(b.pos.x,b.pos.z,3);}}}),
  win('Krail is finished',[['You','That was for every one of them.'],[ROW,'The mine is open. They are walking home.']])]}),
/* ---- 23. climb the pass ---- */
m23:mk('Stone Teeth',{p:[-600,-842,3.1],ammo:[[-604,-846],[-594,-908],[-566,-978]],mood:1,cam:[[-640,-850,14],[-590,-930,10],[-612,-840,5],[-585,-950,14],6.5],
 build:b=>{for(const [x,z,r] of [[-596,-880,0],[-592,-914,.2],[-574,-972,.5],[-560,-986,.9],[-540,-1028,.8]])b.sandbags(x,z,r,4,4);b.tent(-532,-1040,.6,3.4,4.6,2.4,0x8a7468);},
 set(){squad(3,-604,-834);grp('a',5,-594,-916,10);grp('b',5,-566,-984,11);grp('c',5,-538,-1038,12);if(G.cfg.diff){foe('b',[[-548,-1004,'sniper']]);foe('c',[[-526,-1050,'sniper']]);}G.shA=1;G.shell=14;G.mx=-536;G.mz=-1040;},
 steps:[st({text:'Take the first ledge',kill:'a',mood:2,cp:[-600,-852],go:[-594,-912,12],hint:'They are dropping shells down the slope. Do not stand still',say:[['Wren','The locals call these rocks the Stone Teeth. Because they bite.']]}),
  st({text:'Take the second ledge',kill:'b',cp:[-595,-906],go:[-566,-980,12]}),
  st({text:'Take the top of the pass',kill:'c',cp:[-567,-976],go:[-538,-1036,13]}),
  st({text:'Light the signal for the army',mood:0,uses:[{x:-534,z:-1034,text:'Light the signal',hold:1.2,tag:'Signal',act(){fireAt(-532,-1031,2);G.shell=0;}}]}),
  win('Over the mountain',[['Wren','There it is. Blackmoor. All of it.','There it is. Blackmoor. The whole damn thing.']],[-538,-1036])]}),
/* ---- 24. win a horse race, then a battle ---- */
m24:(()=>{const R=[[596,24],[676,66],[738,-50],[664,-170],[540,-150],[500,-78]];return mk('Two Banners',{p:[452,-120,1.0],horse:[448,-126,1.0],on:1,ammo:[[500,-52]],cam:[[530,-40,12],[500,-66,2],[516,-52,5],[500,-66,2],6],
 build:b=>{b.pavilion(492,-62,.6,9,7,0x6b5a1e);b.tent(480,-52,.9);b.tent(484,-74,.4);b.campfire(503,-58);b.crate(500,-52,1,.2);},
 set(){G.vr=bot({team:0,skin:'warden',gun:'rifle',x:500,z:-66,yaw:-1,pose:'idle',still:1,hp:900,name:'Lord Varrick',key:2});ally([[488,-50],[510,-72],[508,-50],[480,-66]]).forEach(b=>b.home=0);for(const p of R)torch(p[0]+6,p[1]+4);G.ch=bot({team:0,skin:'captain',gun:'rifle',horse:'grey',x:512,z:-84,yaw:.9,hp:900,name:'Sera',civ:1});},
 steps:[st({text:'Speak with Lord Varrick',uses:[{x:500,z:-66,r:4,text:'Talk to Lord Varrick',tag:'Varrick'}],say:[[ROW,'Varrick has four hundred riders and no love for either king. Be polite.']]}),
  st({text:'Hear him out',hear:1,say:[['Lord Varrick','My riders follow strength, not speeches.'],['Lord Varrick','Race my daughter Sera around the hill. Win, and my banner flies beside yours.']]}),
  st({text:'Get on your horse at the start',go:[506,-84,8],start(){whistle();},when:()=>all().some(p=>p.on),hint:'H to whistle for your horse'}),
  st({text:'Win the race around the torches',mood:1,only:1,hint:'Hold Shift and ride through each torch',start(){G.ri=0;G.cd_=3.2;if(G.ch.on){const q=G.ch.on;q.pos.copy(open(514,-88));q.yaw=.9;q.sp=0;q.cap=[10.6,12.2,13.3][G.cfg.diff];}G.ch.path=[];G.ch.goal=new V3(514,0,-88);if(P.on){P.on.pos.copy(open(506,-90));P.on.yaw=P.yaw=.9;P.on.sp=0;}for(let i=0;i<3;i++)later(()=>h('title',String(3-i),''),i*1000);later(()=>{h('title','Go!','');EXT.horn(.8,0,196);if(!G.ch.stub)G.ch.path=R.map(p=>[p[0]-3,p[1]-2]);},3000);},
   tick(){const t=R[G.ri];if(t){G.mg=1;goal(t[0],t[1],13);if(G.stT>3&&near(t[0],t[1],14)){G.ri++;SND.ok();}}if(G.ri>=R.length){if(!G.nx){G.nx=1;line(['Sera','Nobody has ever beaten me. Do that again some time.']);next();}}else if(!G.ch.stub&&G.stT>6&&!G.ch.path.length&&G.ch.pos.distanceTo(A.set(R[5][0],G.ch.pos.y,R[5][1]))<26&&!G.nx){G.nx=1;line(['Sera','Too slow! Come on, once more.','Too damn slow! Come on, once more.']);later(()=>{if(G.over)return;G.step--;next();},2500);}}}),
  st({text:'Blackmoor is attacking. Fight beside Varrick',kill:'z',mood:2,cp:[494,-60],say:[['Lord Varrick','Blackmoor riders! On my land! To arms!','Blackmoor riders! On my damn land! To arms!']],start(){G.ch.civ=0;G.vr.pose='';G.vr.still=0;if(!G.vr.stub){G.vr.h.hold('rifle');G.ch.goal=new V3(506,0,-60);}riders('z',5,650,-170,510,-66);atk('z',7,610,40,508,-56);}}),
  win('Two banners, one army',[['Lord Varrick','You ride well and you shoot better. My four hundred are yours.']],[500,-66])]});})(),
/* ---- 25. blow the first gate ---- */
m25:(()=>{const gx=625,gz=-205,ux=.79,uz=.61,pt=(a,b=0)=>[gx+ux*a+uz*b,gz+uz*a-ux*b];return mk('The Broken Gate',{p:[556,-112,2.4],horse:[550,-106,2.4],ammo:[[566,-122],pt(-8,-26)],mood:1,cam:[[580,-170,18],[625,-205,3],[590,-166,8],[628,-210,4],6],
 build:b=>{b.palisade([pt(-74),pt(-3.2)],3.6);b.palisade([pt(3.2),pt(74)],3.6);b.watch(...pt(-12,9),6);b.watch(...pt(12,9),6);b.sandbags(...pt(-18,-22),2.5,5,5);b.sandbags(...pt(14,-26),2.5,5,5);b.sandbags(...pt(-4,-46),2.5,5,5);b.sandbags(...pt(-6,16),2.5,5,5);b.sandbags(...pt(8,20),2.5,5,5);b.tent(...pt(-20,26),.6,3.6,5,2.5,0x8a7468);b.tent(...pt(20,28),.6,3.6,5,2.5,0x8a7468);},
 set(){squad(5,550,-118);G.gate=put(b=>{b.palisade([pt(-3.3),pt(3.3)],3.3);});grp('in',8,...pt(0,20),18);grp('out',5,...pt(0,-16),12);for(const q of G.temp.flatMap(t=>t.perch)){const b=foe('in',[[q[0],q[2],'sniper',{still:1}]])[0];if(!b.stub)b.pos.set(...q);}keg(...pt(-9,13));keg(...pt(10,14));},
 steps:[st({text:'Clear the ground in front of the gate',kill:'out',mood:2,cp:[574,-134],say:[['Isolde','First gate of Blackmoor. There are three. I am counting.']]}),
  st({text:'Plant a charge on the gate',uses:[{x:pt(0,-1.8)[0],z:pt(0,-1.8)[1],r:4,text:'Plant the charge',hold:1.5,tag:'Gate',act(){h('hint','Get back! It blows in 5 seconds',4);later(()=>{G.gate.down();explode(new V3(gx,terrain(gx,gz)+1,gz),13,260,2);fireAt(...pt(4.5),1);},5000);}}],after:6.5}),
  st({text:'Storm through the gate',kill:'in',cp:pt(0,-26)}),
  st({text:'Hold the gateway',zone:[...pt(0,10),16],hold:22,start(){atk('bk',6,...pt(0,84),...pt(0,14));riders('bk',2,...pt(20,110),...pt(0,20));}}),
  win('One gate down',[['Isolde','One. Two to go.']],pt(0,8))]});})(),
/* ---- 26. down the river at night ---- */
m26:mk('River of Lanterns',{p:[-30,-556,1.3],ammo:[[-26,-560],[92,-46]],mood:1,cam:[[30,-520,10],[-4,-540,1],[-20,-546,4],[6,-470,1],6],
 build:b=>{for(const [x,z] of LP)b.bat(x,z,'wood').at(0,0,0,0).beam([x,terrain(x,z)-.5,z],[x,terrain(x,z)+4.2,z],.09,b.sh(.5),6);b.sandbags(92,-60,1.4,5,5);b.sandbags(96,-84,1.5,5,5);b.crate(88,-72,1.1,.3);b.tent(80,-66,1.2,3.6,5,2.5,0x8a7468);},
 set(){G.bt=mover(boatM,-3,-540,[[-2,-500],[6,-460],[14,-420],[24,-380],[36,-340],[50,-300],[66,-260],[84,-220],[98,-180],[107,-140],[112,-104],[110,-80]],{water:1,sp:()=>G.go_?[4.2,4.8,5.4][G.cfg.diff]:0,near:5,turn:.7});for(const [i,[x,z]] of LP.entries()){const y=terrain(x,z)+4.2,f=fireAt(x,z,.7,y-.3);target(x,y+.1,z,{r:.8,hp:20,tag:'Lantern',opt:1,act(){smokeOut(f);noise(5000,2,.3,.25,{type:'highpass'});}});foe('bk',[[x+(x>40&&i%2?3:-3),z+3,'rifle',{still:1,acc:.55}]]);}G.bg=[[104,-62],[106,-92]].map(([x,z])=>mover(boatM,x,z,[],{water:1,yaw:.2,sp:0}));grp('dk',4,90,-72,12);},
 steps:[st({text:'Get in the boat',uses:[{x:-12,z:-541,r:8,text:'Get in the boat',tag:'Boat',act(){P.boat={m:G.bt,x:(G.ix||0)%2?.45:-.1,z:-1.2+(G.ix||0)*.9};P.crouch=false;if(host())G.go_=1;}}],say:[['Wren','Five lanterns light this river. Every one still burning brings more guards to the dock.']]}),
  st({text:'Shoot out the lanterns on the way down',mood:2,when:()=>G.bt.done,hint:'Every lantern you miss means another guard at the dock',tick(){G.left=0;}}),
  st({text:'Clear the dock',kill:'dk',cp:[88,-58],start(){P.boat=null;const p=open(97,-76+(G.ix||0)*2);P.pos.copy(p);P.fy=p.y;const n=G.tg.filter(q=>!q.done&&q.tag==='Lantern').length;if(n)foe('dk',[...Array(n)].map((_,i)=>[74+i*3,-50-i*6,'rifle']));else h('hint','Every lantern out. They never saw you coming',4);}}),
  st({text:'Burn their barges',uses:[[100,-62],[102,-92]].map((p,i)=>({x:p[0],z:p[1],r:6.5,text:'Burn the barge',hold:1.1,tag:'Barge',act(){fireAt(G.bg[i].pos.x,G.bg[i].pos.z,2,.5);}}))}),
  st({text:'The alarm is up. Fight your way clear',kill:'al',start(){atk('al',6,20,-110,84,-70);}}),
  win('The river is ours',[['Wren','No boats, no bridge, no supplies. They are on their own now.']])]}),
/* ---- 27. take the commander alive ---- */
m27:mk('Commander’s Price',{p:[402,-40,.9],horse:[396,-44,.9],ammo:[[424,-20]],mood:1,cam:[[458,-14,34],[472,20,3],[464,2,15],[472,20,2],6],
 build:b=>{b.pavilion(486,32,-2,9,7,0x5a1512);for(const [x,z,r] of [[462,38,.6],[492,16,2.4],[494,40,2.2]])b.tent(x,z,r,3.6,5,2.5,0x8a7468);b.campfire(470,20);b.sandbags(454,14,1.0,5,5);b.sandbags(466,4,.5,5,5);b.crate(484,20,1.1,.3);b.barrel(486,21);},
 set(){grp('gd',8,468,16,20);G.cm=bot({team:1,skin:'boss',gun:'pistol',x:472,z:20,goal:[470,18],gr:10,hp:420,acc:.7,name:'Commander Vane',boss:1,cap:1,sk:'vane'});G.cm.key=2;G.boss=G.cm;squad(2,398,-50);},
 steps:[st({text:'Beat Commander Vane, but take him alive',mood:2,cp:[430,-14],go:[460,10,26],hint:'Wound him and he will give up. Your soldiers know not to finish him',say:[[ROW,'Vane knows every gate and every guard in Blackmoor Keep.'],[ROW,'I need him talking. So do not kill him.','I need him talking. So do not kill the bastard.']],when:()=>G.cm.cap===2}),
  st({text:'Clear his guards',kill:'gd'}),
  st({text:'Tie his hands',uses:()=>[{x:G.cm.pos.x,z:G.cm.pos.z,m:G.cm.stub?null:G.cm,r:3.2,text:'Tie his hands',hold:1,tag:'Vane',act(){if(!G.cm.stub){G.cm.lead=1;G.cm.goal=null;}line(['Vane','You are making a very expensive mistake.']);}}]}),
  st({text:'Walk him back to our lines',mood:2,go:[372,-84,14],start(){atk('hunt',5,560,70,470,10);later(()=>{if(host()&&!G.over)riders('hunt',3,520,-120,420,-60);},9000);},hint:'He only walks behind you. Do not ride too far ahead',when:()=>G.cm.stub||Math.hypot(G.cm.pos.x-372,G.cm.pos.z+84)<26}),
  win('A very expensive mistake',[['Vane','Fine. Fine! There is a tunnel under the keep.','Fine. Damn you, fine! There is a tunnel under the keep.'],[ROW,'Go on.']])]}),
/* ---- 28. save who you can ---- */
m28:(()=>{const V=[[-62,-62,'Nell'],[-62,-42,'Old Harl'],[-44,-22,'Mira'],[-22,-22,'the boy'],[14,-46,'the smith'],[-20,-92,'Brother Pell']];return mk('Ashes of Aldermere',{p:[-118,-36,1.57],horse:[-128,-38,1.57],ammo:[[-98,-38]],mood:2,cam:[[-80,0,24],[-30,-60,4],[-90,-20,9],[-34,-60,5],6],
 set(){for(const [x,z,b] of [[-52,-68,2],[-50,-46,1],[-66,-30,2],[-24,-14,1],[6,-52,2],[-20,-80,1],[0,-18,1],[4,-74,1]])fireAt(x,z,b,terrain(x,z)+(b>1?7.6:5.5));G.pr=V.map(([x,z,n],i)=>bot({team:0,skin:['fen','ranger','winter'][i%3],gun:'pistol',x,z,pose:'idle',still:1,meek:1,hp:500,name:n}));G.sv=0;grp('rd',9,-28,-50,36);squad(3,-122,-42);},
 steps:[st({text:'Get the villagers out of the fire',time:115,cp:[-104,-36],say:[[ROW,'They have set fire to Aldermere. All of it. Save who you can!','Those bastards have set fire to Aldermere. All of it. Save who you can!']],hint:'Help each villager up and they will run for the road. You need at least three',uses:()=>V.map(([x,z,n],i)=>({x,z,r:3.6,text:'Help '+n,hold:.8,tag:n,act(){const b=G.pr[i];if(b.stub||b.alive)G.sv++;if(!b.stub&&b.alive){b.still=0;b.pose='';b.h.hold('');b.path=[[x<-40?-76:-58,-38],[-96,-36]];b.goal=new V3(-112,0,-36);b.gr=5;}}})),
   late(){if(G.sv>=3)next();else finish(false,'Mission failed','Too many were left in the fire');}}),
  st({text:'Drive the raiders out',kill:'rd'}),
  {text:'Ashes',start(){win(G.sv>=6?'Everyone is out':'You saved '+G.sv,[['Nell',G.sv>=6?'All of us. You got all of us.':'Some of us are still breathing. That is down to you.'],[ROW,'We will build it again. Stone this time.']],[-96,-36]).start();}}]});})(),
/* ---- 29. outrun the hunters ---- */
m29:(()=>{const C=[[-440,336],[-404,446],[-356,552],[-332,640],[-300,752],[-122,818],[86,858]];return mk('The Last Horse Post',{p:[-424,256,0],horse:[-424,256,0],on:1,ammo:[],mood:1,cam:[[-404,280,8],[-424,258,2],[-416,244,4],[-424,262,2],4.5],
 build:b=>{const bar=(x,z,a)=>b.fence([[x-Math.cos(a)*5,z+Math.sin(a)*5],[x+Math.cos(a)*5,z-Math.sin(a)*5]]);bar(-437,300,0);bar(-420,392,.3);bar(-396,492,0);bar(-318,690,.3);bar(-210,792,1.1);bar(-20,842,1.3);b.tent(92,870,2);b.campfire(96,862);b.sandbags(74,852,1.3,5,5);b.sandbags(82,866,.6,5,5);},
 set(){for(const p of C)torch(p[0]+5,p[1]+3);G.ri=0;ally([[92,862],[84,870],[98,868]]);},
 steps:[st({text:'Outrun the hunters',mood:2,time:17,fail:'The hunters caught you',cp:[-424,256],hint:'Gallop from torch to torch. Each one gives you more time. Space jumps the fences',say:[['Wren','You are carrying the plans to the whole battle. And they know it.'],['Wren','Do not stop for anything!','Do not stop for a damn thing!']],start(){G.ri=0;riders('hn',G.cfg.diff?5:3,-424,222,-430,300,{acc:.5,path:C.map(p=>p.slice())});if(host())for(const b of G.bots)if(b.on&&b.team===1)b.on.cap=12.4;},
   when:()=>G.ri>=C.length,tick(){const t=C[G.ri];if(!t)return;G.mg=1;goal(t[0],t[1],13);if(near(t[0],t[1],15)){const n=C[++G.ri];SND.ok();G.cp={x:t[0],z:t[1]};if(n){G.tmr=Math.max(G.tmr,0)*.5+Math.hypot(n[0]-t[0],n[1]-t[1])/11*T()+4;if(G.net)X.cast({t:'tm',n:G.tmr});}}}}),
  st({text:'Turn and finish the hunters',kill:'hn',cp:[86,862],start(){for(const b of G.bots)if(b.sk==='hn'){b.path=[];b.goal=new V3(80,0,856);if(!b.stub&&b.pos.distanceTo(P.pos)>160&&b.on){b.on.pos.copy(open(0,840));}}}}),
  win('The last post',[['Wren','You made it. I had ten coins that said you would not.','You made it. Hell, I had ten coins that said you would not.']],[86,862])]});})(),
/* ---- 30. turn their guns on them ---- */
m30:mk('Thunder Hill',{p:[630,98,2.4],horse:[622,104,2.4],ammo:[[636,92],[690,72]],mood:1,cam:[[660,110,20],[694,60,3],[668,92,8],[760,-20,3],6],
 build:b=>{for(const [x,z,r] of [[674,64,-.9],[694,48,2.3],[712,70,1.2]])gunP(x,z,r)(b);for(const [x,z,r] of [[662,76,.8],[700,86,0],[722,56,1.57],[690,34,.1],[664,48,1.4]])b.sandbags(x,z,r,6,5);},
 set(){squad(5,624,108);grp('cr',8,690,60,20);G.gn=[[674,64],[694,48],[712,70]].map(([x,z],i)=>({x,z,r:3.8,keep:1,opt:1,cd:9,text:'Fire the gun',hold:.4,tag:'Gun',act(){const L=G.bots.filter(b=>b.alive&&b.team===1&&!b.safe&&Math.hypot(b.pos.x-690,b.pos.z-60)>38);if(!L.length)return h('hint','Nobody in range yet',2);let b=L[i%L.length],m=-1;for(const q of L){const n=L.filter(o=>o.pos.distanceTo(q.pos)<13).length;if(n>m){m=n;b=q;}}fx.muzzle(new V3(x,terrain(x,z)+2.5,z),new V3(0,.6,.8),3);SND.boom(.8,0);G.shake=.8;barrage(b.pos.x,b.pos.z,4);}}));},
 steps:[st({text:'Take the hill and its guns',kill:'cr',mood:2,cp:[640,90],say:[[ROW,'They put new guns on that hill. Lovely guns.'],[ROW,'Let us see how they like them.']]}),
  st({text:'A column from the east. Use their guns',kill:'e',cp:[688,62],uses:()=>G.gn,hint:'Press E at a gun to fire it. It picks the biggest group',start(){EXT.horn(.9,.5,98);atk('e',13,846,110,716,62,{run:0});}}),
  st({text:'Another from the north',kill:'n',uses:()=>G.gn,start(){EXT.horn(.9,-.3,98);atk('n',13,650,-120,690,38,{run:0});}}),
  st({text:'Everything they have left',kill:'z',uses:()=>G.gn,start(){atk('z',9,840,-10,714,54);atk('z',6,590,-30,672,54);riders('z',4,850,150,712,70);}}),
  win('Thunder Hill',[[ROW,'I felt that in my teeth. Keep the guns. We will need them at the keep.','Damn, I felt that in my teeth. Keep the guns. We will need them at the keep.']],[692,62])]}),
/* ---- 31. end the war council ---- */
m31:mk('A Seat of Knives',{p:[396,-166,2.3],ammo:[],mood:1,cam:[[430,-190,16],[472,-230,3],[446,-206,7],[474,-232,2],6],
 build:b=>{for(const [x,z,r] of [[456,-246,0],[486,-244,1.5708],[462,-210,1.5708],[494,-214,0]])b.house(x,z,7.5,8.5,r,{thatch:1});b.pavilion(474,-230,.5,9,7,0x5a1512);b.campfire(482,-226);b.crate(466,-226,1,.2);b.cart(478,-206,.5);b.fence([[440,-232],[444,-206]]);b.hay(450,-222,1);b.hay(448,-219,2);},
 set(){const c={calm:1,run:0};G.ld_=foe('lord',[[474,-235,'pistol',{...c,skin:'boss',name:'Lord Harrow',hp:150}],[489,-233,'pistol',{...c,skin:'boss',name:'Lady Crane',hp:150}],[468,-217,'pistol',{...c,skin:'boss',name:'Lord Sully',hp:150,loop:[[470,-218],[484,-218]]}]]);for(const b of G.ld_)b.mark=1;foe('k',[[452,-232,'rifle',{...c,loop:[[448,-250],[446,-214]]}],[480,-204,'rifle',{...c,loop:[[500,-202],[456,-200]]}],[500,-230,'rifle',{...c,loop:[[500,-250],[502,-206]]}],[470,-256,'rifle',{...c,loop:[[446,-258],[496,-256]]}]]);if(G.cfg.diff)foe('k',[[482,-224,'shotgun',c],[462,-236,'rifle',c]]);torch(466,-238);torch(488,-222);},
 steps:[st({text:'Get to the edge of the village',go:[438,-206,11],cp:[410,-180],hint:'Crouch with C. Stay behind them',say:[['Wren','Three of them run this war for the king. Tonight they are all at one table.'],['Wren','Quiet as snow. In, out, gone.']]}),
  st({text:'End the war council',kill:'lord',cp:[424,-192],hint:'The three leaders are marked. Get behind them and press E',tick(){if(G.loud&&!G.ld){G.ld=1;EXT.horn(.9,.2,98);h('hint','The alarm is up. Finish it and get out',4);atk('k',5,540,-190,478,-226);}}}),
  st({text:'Get out of the village',go:[400,-150,14],mood:2,say:[['You','It is done.']]}),
  win('Three empty chairs',[['Wren','Who gives the orders now?'],['You','Nobody.']])]}),
/* ---- 32. the tunnels under the keep ---- */
m32:(()=>{const Y=240,X0=560,Z0=-900,c=4,MAP=['###############','#S..#.....#...#','#...#.###.#.#.#','#.###.#L#.#.#.#','#.....#.#...#.#','###.###.#####.#','#...#.......#.#','#.#.#.#####.#.#','#.#...#...#.#.#','#.#####.#.#.#.#','#.#...#.#.#...#','#.#.#.#.#.###.#','#...#L..#.....#','#######D#######','#.............#','#..........E..#','###############'],W=MAP[0].length,cell=(i,j)=>[X0+i*c,Z0+j*c];const find=q=>{for(let j=0;j<MAP.length;j++){const i=MAP[j].indexOf(q);if(i>=0)return cell(i,j);}};
 const inside=b=>{const ST=b.bat(X0,Z0,'stone').at(0,0,0,0),CB=b.bat(X0,Z0,'cobble').at(0,0,0,0),H=3.6,ox=X0-c/2,oz=Z0-c/2,w=W*c,d=MAP.length*c;CB.box(ox,ox+w,Y-.6,Y,oz,oz+d,b.sh(.55));ST.box(ox,ox+w,Y+H,Y+H+1,oz,oz+d,b.sh(.5));b.addBox(ox,ox+w,Y-3,Y,oz,oz+d);b.addBox(ox,ox+w,Y+H,Y+H+2,oz,oz+d);MAP.forEach((r,j)=>{for(let i=0;i<W;i++)if(r[i]==='#'){let e=i;while(e+1<W&&r[e+1]==='#')e++;const x0=ox+i*c,x1=ox+(e+1)*c,z0=oz+j*c,z1=z0+c;ST.box(x0,x1,Y,Y+H,z0,z1,b.sh(.62));b.addBox(x0,x1,Y-1,Y+H,z0,z1);i=e;}});};
 const bt=(sk,i,j,g,o)=>{const [x,z]=cell(i,j),b=foe(sk,[[x,z,g,{calm:1,run:0,gr:3,...(o||{})}]])[0];if(!b.stub){b.pos.set(x,Y,z);b.goal=new V3(x,Y,z);}return b;};
 return mk('Below the Keep',{p:[884,-346,-2.4],ammo:[],mood:1,cam:[[900,-340,10],[880,-392,2],[892,-352,4],[876,-372,2],5.5],
 build:b=>{const y=terrain(880,-372),Wd=b.bat(880,-372,'wood').at(880,y,-372,0),R=b.bat(880,-372,'stone').at(0,0,0,0);for(const s of [-1,1])Wd.beam([s*1.6,-.5,0],[s*1.4,2.8,0],.2,b.sh(.5),6);Wd.beam([-1.9,2.8,0],[1.9,2.8,0],.2,b.sh(.5),6);b.bat(880,-372,'flat').at(880,y,-372,0).quad([-1.4,0,-.2],[1.4,0,-.2],[1.3,2.7,-.2],[-1.3,2.7,-.2],b.C(0x040404));R.beam([880,y-2,-376.5],[880,y+4.5,-376],5,b.sh(.7),9,2.6);inside(b);},
 set(){G.dr_=put(b=>{const [x,z]=find('D'),F=b.bat(x,z,'flat').at(0,0,0,0);for(let i=0;i<9;i++)F.beam([x-2+i*.5,Y,z],[x-2+i*.5,Y+3.6,z],.05,b.C(0x33373c),5);for(const q of [1,2.3])F.beam([x-2,Y+q,z],[x+2,Y+q,z],.05,b.C(0x33373c),5);b.addBox(x-2,x+2,Y-1,Y+3.6,z-.3,z+.3);});for(const [i,j] of [[3,1],[1,4],[7,1],[7,4],[2,12],[8,6],[5,8],[9,10],[11,2],[13,6],[13,11],[3,14],[11,14]]){const [x,z]=cell(i,j);fireAt(x+(MAP[j][i+1]==='#'?1.7:0),z+(MAP[j+1][i]==='#'?1.7:0),.35,Y+1.5);}bt('t',5,2,'rifle',{loop:[cell(5,1),cell(9,1),cell(5,1),cell(5,4)]});bt('t',1,8,'rifle',{loop:[cell(1,6),cell(1,12)]});bt('t',9,6,'shotgun');bt('t',9,10,'rifle',{loop:[cell(9,8),cell(9,12),cell(11,12)]});bt('t',13,3,'rifle',{loop:[cell(13,1),cell(13,9)]});if(G.cfg.diff){bt('t',3,10,'shotgun');bt('t',7,8,'rifle');}},
 steps:[st({text:'Find the old tunnel',uses:[{x:880,z:-371,r:3.6,text:'Go into the tunnel',hold:.8,tag:'Tunnel',act(){const [x,z]=find('S');P.pos.set(x+(G.ix||0)*.8,Y,z);P.fy=Y;P.yaw=0;P.vel.set(0,0,0);G.cp={x,z,y:Y};P.cd3=1;}}],say:[['Wren','Vane told the truth. Here it is.'],['You','If I am not out by morning, start without me.']]}),
  st({text:'Find the two levers that open the iron gate',hint:'It is dark down here, and they are not expecting you',uses:()=>{const L=[];MAP.forEach((r,j)=>{for(let i=0;i<W;i++)if(r[i]==='L')L.push(cell(i,j));});return L.map(p=>({x:p[0],z:p[1],y:Y,r:2.6,text:'Pull the lever',hold:.8,tag:'Lever',act(){noise(300,1,.5,.5);}}));},end(){},after:.6}),
  st({text:'The gate is open. Find the way up',mood:2,start(){G.dr_.down();noise(200,1,.8,1.2);if(host()){const b=bt('gl',11,14,'mg',{skin:'boss',hp:420,name:'The Gaoler',boss:1,calm:0});G.boss=b;bt('gl',5,14,'shotgun',{calm:0});}},kill:'gl'}),
  st({text:'Climb out into the keep',uses:()=>{const [x,z]=find('E');return[{x,z,y:Y,r:3,text:'Climb the ladder',hold:.8,tag:'Ladder',act(){const p=open(800,-462+(G.ix||0)*2);P.pos.copy(p);P.fy=p.y;P.yaw=-2.3;P.vel.set(0,0,0);G.cp={x:800,z:-462};P.cd3=2;}}];}}),
  st({text:'Open the main gate from the inside',mood:2,start(){G.pc=put(b=>{portc(b);});grp('yd',8,794,-430,18);},uses:[{x:781,z:-424,r:3.6,text:'Raise the gate',hold:2,tag:'Gate',act(){G.pc.down();noise(160,1,.9,1.6);EXT.horn(1,0,147);if(host())ally([[762,-428],[760,-432],[764,-436],[758,-424],[756,-430]].map(p=>[...p,'rifle',{lead:1}]));}}]}),
  st({text:'Clear the yard with your army',kill:'yd'}),
  win('The way in',[['Isolde','You came out of the ground! Like a mole! A wonderful mole!','You came out of the damn ground! Like a mole! A wonderful mole!']],[790,-430])]});})(),
/* ---- 33. the red gate ---- */
m33:mk('The Red Gate',{p:[686,-424,1.5],horse:[680,-420,1.5],ammo:[[694,-432],[738,-418]],mood:1,cam:[[700,-380,22],[774,-430,6],[724,-410,8],[776,-430,7],6.5],
 build:b=>{for(const [x,z] of [[728,-446],[728,-414],[742,-430],[750,-450],[750,-408],[712,-430]])b.sandbags(x,z,1.57,6,5);b.cart(736,-402,.4);},
 set(){G.pc=put(b=>portc(b));squad(7,678,-430);grp('out',9,752,-430,22);grp('in',8,800,-430,16);for(const s of [-1,1]){const z=-430+s*3.6,y=terrain(774,-430)+8.2,m=new THREE.Mesh(new THREE.TorusGeometry(.55,.14,8,18),new THREE.MeshStandardMaterial({color:0x8a2a1c,metalness:.6,roughness:.45}));m.position.set(769.3,y,z);m.rotation.y=1.57;scene.add(m);target(769.3,y,z,{r:.95,hp:60,tag:'Chain',m,act(){noise(2400,3,.6,.5,{type:'bandpass'});}});}keg(744,-438);keg(752,-420);},
 steps:[st({text:'Fight up to the Red Gate',kill:'out',mood:2,cp:[702,-426],say:[['Isolde','Second gate. They painted it red, to scare people.'],['Isolde','It is a nice red.']]}),
  st({text:'Shoot the two chains above the gate',shoot:1,cp:[726,-430],hint:'The chain rings hang on each side above the gate',start(){atk('in',4,800,-450,784,-430);},after:1.2}),
  st({text:'The gate is down. Storm the yard',kill:'in',cp:[752,-430],start(){G.pc.down();noise(140,1,1,1.8);EXT.horn(1,0,147);}}),
  st({text:'Hold the gatehouse',zone:[786,-430,17],hold:28,start(){atk('bk',6,808,-448,790,-432);later(()=>{if(host()&&!G.over)atk('bk',6,814,-411,790,-428);},14000);}}),
  win('Two gates down',[['Isolde','Two. And only one door left.']],[784,-430])]}),
/* ---- 34. the king of Blackmoor ---- */
m34:mk('Crown of Blackmoor',{p:[756,-430,1.57],ammo:[[782,-440],[782,-420],[806,-430]],mood:2,cam:[[772,-480,26],[824,-430,8],[784,-452,6],[826,-430,5],6.5],
 build:b=>{b.sandbags(792,-438,1.57,5,5);b.sandbags(792,-422,1.57,5,5);b.sandbags(806,-446,1.2,5,5);b.sandbags(806,-414,1.9,5,5);b.cart(800,-470,.4);},
 set(){squad(6,752,-434);grp('g1',9,806,-430,18);G.bn=flag(788,-430,8,'rival',1.5);},
 steps:[st({text:'Fight into the keep yard',kill:'g1',cp:[768,-430],say:[['King Aldric','One more yard. One more door. Finish it.'],['Isolde','For Creed!']]}),
  st({text:'Defeat King Mordane',kill:'king',cp:[782,-430],say:[['Mordane','You walked all this way to die in my garden.','You walked all this damn way to die in my garden.']],start(){EXT.horn(1,.2,82);G.boss=bot({team:1,skin:'boss',gun:'mg',x:821,z:-430,goal:[806,-430],gr:14,hp:900,acc:1.1,name:'King Mordane',boss:1,sk:'king'});grp('king',4,816,-430,9);},
   tick(){const b=G.boss;if(!b||b.stub||!b.alive)return;if(!b.p1&&b.hp<b.mhp*.62){b.p1=1;line(['Mordane','Guards! Every one of you! To me!']);atk('king',5,812,-449,800,-436);}if(!b.p2&&b.hp<b.mhp*.3){b.p2=1;line(['Mordane','I am Blackmoor! You cannot kill a kingdom!','I am Blackmoor! You cannot kill a damn kingdom!']);atk('king',5,814,-411,800,-424);b.g.rate*=1.25;}}}),
  st({text:'Raise the banner of Creed',mood:0,uses:[{x:788,z:-430,r:3.6,text:'Raise our banner',hold:2,tag:'Banner',act(){G.bn.paint('creed');EXT.horn(1,0,147);EXT.horn(.8,0,196);}}]}),
  win('The crown has fallen',[['King Aldric','It is over.'],['Wren','No. It is not. Look east. Look at the fires.','No. It is not. Oh, hell. Look east. Look at the fires.']],[790,-430])]}),
/* ---- 35. the night before ---- */
m35:(()=>{const cx=SC.x,cz=SC.z,TP=[[cx+76,cz+4],[cx+78,cz+8],[cx+80,cz+12],[cx+79,cz+16],[cx+77,cz+20]];return mk('The Night Before',{p:[cx-19,cz+9,2.6],horse:[cx+13,cz-6,1.9],ammo:[[cx-12.6,cz-18],[cx+24.6,cz+25.6]],noCrate:1,mood:0,cam:[[cx+40,cz+60,26],[cx-4,cz-4,2],[cx+12,cz+24,9],[cx-10,cz-4,2],7],
 build:b=>{for(const [x,z] of TP){b.bat(x,z,'wood').at(0,0,0,0).beam([x,terrain(x,z)-.2,z],[x,terrain(x,z)+1.3,z],.05,b.sh(.5),5);}b.campfire(cx+6,cz+12);b.campfire(cx-22,cz+20);},
 set(){G.vip=bot({team:0,skin:'captain',gun:'rifle',x:cx-1.4,z:cz-19.5,yaw:-.9,pose:'idle',still:1,hp:900,name:'Rowan',key:2});G.tk=[[cx+20,cz+31,'Bram'],[cx-24,cz+22,'Tamsin'],[cx+8,cz+14,'Young Tam']].map(([x,z,n],i)=>bot({team:0,skin:['ranger','levy','fen'][i],gun:'rifle',x,z,yaw:i*2,pose:'idle',still:1,hp:300,name:n}));ally([[cx+46,cz-12,'mg'],[cx+48,cz+6,'rifle'],[cx+40,cz+22,'rifle'],[cx+32,cz+8,'rifle'],[cx+28,cz-14,'rifle'],[cx-8,cz+26,'rifle']]);},
 steps:[st({text:'Report to Rowan',uses:[{x:cx-1.4,z:cz-19.5,r:4.2,text:'Talk to Rowan',tag:'Rowan'}]}),
  st({text:'Walk among your soldiers',say:[[ROW,'Mordane’s brother has raised everything Blackmoor has left. They will be here at dawn.'],[ROW,'Talk to them tonight. They will fight better if they have seen your face.']],uses:()=>[[cx+20,cz+31,'Bram',['Bram','I am not afraid. I just cannot feel my hands.','I am not afraid. I just cannot feel my damn hands.']],[cx-24,cz+22,'Tamsin',['Tamsin','If I do not come back, feed my horse. She likes pears.']],[cx+8,cz+14,'Young Tam',['Young Tam','You saved our farm. I came to return the favour.']]].map(([x,z,n,l])=>({x,z,r:3.4,text:'Sit with '+n,hold:.6,tag:n,act(){line(l);}}))}),
  st({text:'Test the guns. Hit the five targets',shoot:1,hint:'The targets are on posts outside the east gate',start(){for(const [x,z] of TP){const y=terrain(x,z)+1.5,m=new THREE.Mesh(new THREE.CylinderGeometry(.3,.3,.06,20).rotateX(1.57),new THREE.MeshStandardMaterial({color:0xb03224,roughness:.6}));m.position.set(x,y,z);m.rotation.y=1.57;scene.add(m);target(x,y,z,{r:.42,hp:10,tag:'Target',m});}goal(cx+54,cz+14,4);}}),
  st({text:'Scouts at the gate. Drive them off',kill:'sc',mood:2,cp:[cx-10,cz+12],say:[['Lookout','Riders in the dark! East gate!']],start(){EXT.horn(.8,.4,98);atk('sc',6,cx+150,cz+40,cx+40,cz+10,{path:[[cx+82,cz+22],[cx+62,cz+16]]});riders('sc',3,cx+170,cz+30,cx+40,cz+8,{path:[[cx+82,cz+22],[cx+62,cz+16]]});}}),
  st({text:'Rest by the fire',mood:0,uses:[{x:cx-10,z:cz+4,r:4,text:'Sit by the fire',hold:1,tag:'Fire'}],say:[[ROW,'Only scouts. The real thing comes with the sun. Get some sleep.']]}),
  {text:'The night before',start(){const L=[];if(host())for(let i=0;i<20;i++){const b=bot({team:0,skin:['levy','ranger','levy','fen'][i%4],gun:'rifle',x:cx+8+(i%5)*2.4,z:cz-4+(i/5|0)*2.6,yaw:1.4,still:1,meek:1,name:'Guard'});b.home=1.4;L.push(b);}say(ROW,'Creed! Tomorrow they will sing about you!');EXT.horn(.9,0,147);const y=terrain(cx,cz);cine([cx+34,y+3,cz+10],[cx+12,y+1.5,cz],[cx+44,y+12,cz+26],[cx+8,y+2,cz],8,()=>finish(true,'The army is ready','Mission 35 complete. The campaign is beaten'),42);}}]});})()};
/* places used by more than one part of a mission */
var LP=[[-20,-470],[44,-380],[28,-296],[104,-218],[86,-150]];
function portc(b){const x=774,z=-430,y=terrain(774,-430),W=b.bat(x,z,'wood').at(0,0,0,0),F=b.bat(x,z,'flat').at(0,0,0,0);for(let i=0;i<7;i++){const q=z-2.6+i*.743;W.box(x-.16,x+.16,y-.3,y+5.3,q,q+.7,b.C(i%2?0x8a2a1c:0x7a2317));}for(const h of [1,2.6,4.2])F.box(x-.24,x+.24,y+h,y+h+.22,z-2.6,z+2.6,b.C(0x24272a));b.addBox(x-.5,x+.5,y-2,y+5.4,z-2.7,z+2.7);}

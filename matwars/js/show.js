// Shows a match: turns what the rules say into bodies moving, plus the referee and the camera
import * as THREE from 'three';
import {V3,clamp,lerp,ss,ang} from './util.js';
import {Wrestler,Res} from './rig.js';
import * as P from './poses.js';
const {K,KM,SOLO,Frame}=P,SPLIT={h:0};
/* what each contested move looks like as the bar goes from losing it (0) to getting it (1) */
const BAR={ank:['ank0','ank1','ank2'],hic:['hic0','hic1','hic2'],fire:['hic0','fire1','fire2'],legs:['ref','legs0','legs1'],legsF:['flat','legsF','legsF'],cwt:['ref','cwt1','cwt2'],ball:['ref','ball1','ball2'],ballF:['flat','ball1','ball2'],arm:['flat','arm1','arm2'],kgr:['ref','ks1','roll1','roll2'],dbl:['dbl0','dbl1','dbl2'],sgl:['sgl0','sgl1','sgl2'],thr:['tie','tie','thr1'],gob:['fhl','fhl','gob'],groll:['spr','fhl','gob'],snap:['tie','fhl','spr'],up:['fhl','fhl','tie'],reshot:['fhl','spr','fhl'],peek:['spr','fhl','fhl'],brk:['refB','ref','flat'],tilt:['flat','flat','half'],half:['ref','half','half'],halfF:['flat','half','half'],cradle:['ref','half','crad'],cradleF:['flat','half','crad'],stand:['mret','stand0','stand','stand1'],sw:['ref','sw1','sw2'],roll:['refB','roll1','roll2'],back:['back0','back1','back2'],crad:['back0','crad','crad']};
const FIN={ank:[[0,'ank2'],[.36,'dblF'],[.74,'dblG'],[.95,'dblG']],hic:[[0,'hic2'],[.36,'dblF'],[.74,'dblG'],[.95,'dblG']],fire:[[0,'fire2'],[.46,'fire3'],[.94,'thr3'],[1.2,'thr3']],dbl:[[0,'dbl2'],[.32,'dblF'],[.72,'dblG'],[.95,'dblG']],sgl:[[0,'sgl2'],[.40,'sglF'],[.78,'dblG'],[.95,'dblG']],thr:[[0,'thr1'],[.42,'thr2'],[.86,'thr3'],[1.15,'thr3']],ctr:[[0,'stand0'],[.35,'stand'],[.72,'mret'],[.8,'mret']]};
const BL={free:.34,shoot:.16,clinch:.16,fin:.12,front:.26,ride:.42,flat:.38,work:.26,back:.45,pinned:.3};
const ra=new Res(),rb=new Res(),r1=new Res(),v1=new V3(),v2=new V3(),v3=new V3();
class Body{constructor(look,scene){this.w=new Wrestler(look);this.scene=scene;scene.add(this.w.root);this.res=this.w.res;this.from=new Res();this.lift=0;this.bt=9;this.bl=.3;this.f=[new V3(),new V3()].map(p=>({p,a:new V3(),t:1,on:false}));this.x=0;this.z=0;this.yaw=0;this.vx=0;this.vz=0;this.sw=0;this.nx=Math.random()*9;}
  cut(d){this.from.copy(this.res);this.bt=0;this.bl=d;}dispose(){this.scene.remove(this.w.root);this.w.dispose();}
  get k(){const u=clamp(this.bt/this.bl,0,1);return u*u*(3-2*u);}
  look(l){this.w.setLook(l);}}
/** put two bodies in a hold. a,b: Body; key frames ka,kb mixed by u */
function hold(a,b,ka,kb,u,F,dt,ef,t){const go=(B,s)=>{P.body(ka[s],F,ra);if(kb!==ka){P.body(kb[s],F,rb);r1.h.lerpVectors(ra.h,rb.h,u);for(let i=0;i<4;i++)r1.q[i].slerpQuaternions(ra.q[i],rb.q[i],u);}else{r1.h.copy(ra.h);for(let i=0;i<4;i++)r1.q[i].copy(ra.q[i]);}
    const n=B.nx,sh=ef*.016;r1.h.x+=Math.sin(t*9.1+n)*sh+Math.sin(t*2.3+n)*.006;r1.h.y+=Math.sin(t*7.3+n*2)*sh*.7+Math.sin(t*1.9+n)*.004;r1.h.z+=Math.sin(t*8.2+n*3)*sh;const k=B.k;B.res.h.lerpVectors(B.from.h,r1.h,k);for(let i=0;i<4;i++)B.res.q[i].slerpQuaternions(B.from.q[i],r1.q[i],k);B.res.h.y+=B.lift;B.w.torso(B.res);};
  go(a,'A');go(b,'B');const lim=(B,O,s,fn,i0)=>{fn(ka[s],F,ra,B.w,O.w);if(kb!==ka)fn(kb[s],F,rb,B.w,O.w);const k=B.k;for(let i=i0;i<i0+2;i++){v1.copy(ra.t[i]);v2.copy(ra.p[i]);if(kb!==ka){v1.lerp(rb.t[i],u);v2.lerp(rb.p[i],u);}B.res.t[i].lerpVectors(B.from.t[i],v1,k);B.res.p[i].lerpVectors(B.from.p[i],v2,k);if(i>1&&B.res.t[i].y<.07)B.res.t[i].y=.07;}};
  for(const [B,O,s] of [[a,b,'A'],[b,a,'B']]){lim(B,O,s,P.feet,2);B.w.legs(B.res);settle(B,dt);}for(const [B,O,s] of [[a,b,'A'],[b,a,'B']]){lim(B,O,s,P.hands,0);B.w.arms(B.res);}
  for(const B of [a,b]){B.x=B.res.h.x;B.z=B.res.h.z;v1.set(0,0,1).applyQuaternion(B.res.q[0]);if(Math.hypot(v1.x,v1.z)>.3)B.yaw=Math.atan2(v1.x,v1.z);B.f[0].on=B.f[1].on=false;B.vx=B.vz=0;}}
function settle(B,dt){const s=B.w.sink();if(s<-.004)B.lift=Math.min(.3,B.lift-s*.6);else B.lift=Math.max(0,B.lift-dt*.5*(s>-.001&&B.lift>0?1:0));}
const FR=new Frame();
/** one body on its own, stepping its feet as it moves */
function solo(B,sp,x,z,yaw,dt,t,o={}){const vx=(x-B.x)/Math.max(dt,.001),vz=(z-B.z)/Math.max(dt,.001),k=1-Math.exp(-dt*12);B.vx=lerp(B.vx,clamp(vx,-4,4),k);B.vz=lerp(B.vz,clamp(vz,-4,4),k);B.x=x;B.z=z;B.yaw=yaw;const v=Math.hypot(B.vx,B.vz);FR.x=x;FR.z=z;FR.yaw=yaw;FR.s=B.w.s;
  P.body(sp,FR,r1);const c=Math.cos(yaw),s=Math.sin(yaw),fx=B.vx*s+B.vz*c,sx=B.vx*c-B.vz*s,wk=o.up?clamp(v/1.5,0,1):0;r1.h.y+=Math.sin(t*2.1+B.nx)*.006-(o.up?0:Math.min(.03,v*.012));if(!o.up)r1.h.x+=Math.sin(t*1.7+B.nx)*.012;const q=B.k;B.res.h.lerpVectors(B.from.h,r1.h,q);for(let i=0;i<4;i++)B.res.q[i].slerpQuaternions(B.from.q[i],r1.q[i],q);B.res.h.y+=B.lift;B.w.torso(B.res);
  P.feet(sp,FR,r1,B.w,o.op||B.w);const ground=o.ground;for(let i=0;i<2;i++){const f=B.f[i],id=r1.t[2+i],ot=B.f[1-i];if(ground){f.on=false;v1.copy(id);}else{if(!f.on){f.on=true;f.p.copy(B.res.t[2+i]);f.p.y=.075*B.w.s;f.t=1;}const D=o.up?.10:.055;v2.copy(id);v2.x+=B.vx*(o.up?.20:.15);v2.z+=B.vz*(o.up?.20:.15);const e=Math.hypot(v2.x-f.p.x,v2.z-f.p.z),T=o.up?.26:.15;if(f.t>=1){if(e>D+(v<.05?.03:0)&&(ot.t>=1||e>.55)&&(ot.t>=.6)){const eo=Math.hypot(r1.t[3-i].x+B.vx*.15-ot.p.x,r1.t[3-i].z+B.vz*.15-ot.p.z);if(e>=eo-.02||ot.t<1||e>.4){f.t=0;f.a.copy(f.p);}}}if(f.t<1){f.t=Math.min(1,f.t+dt/T);const u=f.t*f.t*(3-2*f.t);f.p.lerpVectors(f.a,v2,u);f.p.y=.075*B.w.s+Math.sin(f.t*Math.PI)*(o.up?.10:.05)*Math.min(1,.35+v);}v1.copy(f.p);}
    B.res.t[2+i].lerpVectors(B.from.t[2+i],v1,q);B.res.p[2+i].lerpVectors(B.from.p[2+i],r1.p[2+i],q);}B.w.legs(B.res);settle(B,dt);
  P.hands(sp,FR,r1,B.w,o.op||B.w);if(wk>0&&!o.fix){const a=(B.f[0].p.x-B.f[1].p.x)*s+(B.f[0].p.z-B.f[1].p.z)*c;v3.set(s,0,c).multiplyScalar(clamp(a,-.5,.5)*.6*wk);r1.t[1].add(v3);r1.t[0].sub(v3);}
  for(let i=0;i<2;i++){B.res.t[i].lerpVectors(B.from.t[i],r1.t[i],q);B.res.p[i].lerpVectors(B.from.p[i],r1.p[i],q);}B.w.arms(B.res);}
export class Show{
  /** looks: [[look..],[look..]] for each team */
  constructor(scene,cam,looks,venue){this.scene=scene;this.cam=cam;this.B=looks.map(t=>t.map(l=>new Body(l,scene)));this.ref=new Body({ref:1,face:4,hair:3,hairc:5,skin:1,shoe:'#0c0c0e'},scene);this.key='';this.m=.5;this.az=0;this.F=new Frame();this.t=0;this.ex=.15;this.kick=0;this.rp={k:'rstand',t:0};this.rs=[2,1.4];this.zoom=1;this.orb=0;this.tilt=0;this.shake=0;this.v=venue;this.foc=new V3(0,.8,0);
    this.B.forEach((t,i)=>t.forEach((b,j)=>{b.x=(j?1:.6)*(i?1:-1)*(j?4.6:1)+0;b.z=(i?1:-1)*(j?.6:1.0);b.yaw=i?Math.PI:0;}));}
  dispose(){for(const t of this.B)for(const b of t)b.dispose();this.ref.dispose();}
  ev(e,M){if(e.k==='pts'){this.rp={k:'rpts',t:1.3};this.ex=Math.min(1,.45+e.p*.13);}else if(e.k==='whistle')this.rp={k:'rwhis',t:1.4};else if(e.k==='go')this.rp={k:'rgo',t:.6};else if(e.k==='lock'||e.k==='shot')this.ex=Math.max(this.ex,.38);else if(e.k==='count')this.ex=Math.max(this.ex,.55+e.n*.1);else if(e.k==='over'){this.ex=1;this.kick=1;}else if(e.k==='hit')this.shake=.5;else if(e.k==='sprawl')this.ex=Math.max(this.ex,.4);}
  /** M: the match (or a friend's copy of it). me: which side the camera favours, or -1 */
  update(dt,M,me){this.t+=dt;const t=this.t,S=M.S,A=this.B[0][M.on[0]],B=this.B[1][M.on[1]],two=[A,B];for(const T of this.B)for(const b of T)b.bt+=dt;this.ref.bt+=dt;
    const live=M.ph==='live'||M.ph==='set',pin=S.k==='pinned',duo=(live&&S.k!=='free'||pin&&M.pt<1.6);const key=(duo?S.k+S.mv+S.a+S.by+S.mir+(S.cr||'')+(S.lg&&(S.k==='ride'||S.k==='flat')?'g':''):M.ph==='over'?'over':live?'free':M.ph)+M.on.join('');
    if(key!==this.key){const d=duo?(BL[S.k]||.3):M.ph==='over'?.6:M.ph==='dead'?.7:M.ph==='intro'?.05:.34;const was=this.key;for(const b of two)b.cut(d);if(S.k==='work'||S.k==='clinch'||S.k==='back')this.m=S.m;this.key=key;if(S.k==='fin')this.thud=0;}
    this.m+=(S.m-this.m)*(1-Math.exp(-dt*9));const F=this.F;
    if(duo){const a=two[S.a],b=two[1-S.a],k=S.mir?KM:K,ks=(a.w.s+b.w.s)/2;F.s=ks;if(S.k==='shoot'&&S.d0){F.x=S.x+Math.sin(S.yaw)*(S.d0/2-.55);F.z=S.z+Math.cos(S.yaw)*(S.d0/2-.55);}else{F.x=S.x;F.z=S.z;}F.yaw=S.yaw;let x,y,u=0,ef=.25;
      if(S.k==='shoot'){const thr=S.mv==='thr';x=y=k[thr?'tie':S.mv==='ank'?'ank0':S.mv==='hic'?'hic0':'dive'];u=clamp(S.t/.30,0,1);a.bl=.28;}
      else if(S.k==='clinch'||S.k==='work'||S.k==='back'){let L=BAR[S.k==='back'?(S.cr?'crad':'back'):S.mv+(S.from==='flat'&&BAR[S.mv+'F']?'F':'')]||BAR.dbl;const q=clamp(this.m,0,.999)*(L.length-1),i=Math.floor(q);x=k[L[i]];y=k[L[i+1]];u=q-i;ef=1;}
      else if(S.k==='fin'){const L=FIN[S.mv]||FIN.dbl;let i=0;while(i<L.length-2&&S.t>L[i+1][0])i++;x=k[L[i][1]];y=k[L[i+1][1]];u=clamp((S.t-L[i][0])/(L[i+1][0]-L[i][0]),0,1);const big=S.mv==='thr'||S.mv==='fire';u=big&&i===1?u*u:u*u*(3-2*u);if(!this.thud&&S.t>(S.mv==='thr'?.84:big?.9:.62)){this.thud=1;this.shake=big?1:.6;this.onThud&&this.onThud(big?1:.6);}}
      else if(S.k==='front'){x=k.spr;y=k.fhl;u=ss(.2,.7,S.t)*(.85+.15*Math.sin(t*1.7));ef=.45;}
      else if(S.k==='ride'){x=S.lg?k.legs1:k.ref;y=S.lg?k.legs2:k.refB;u=ss(.45,.95,Math.sin(t*1.1)*.5+.5)*.7;ef=.35;}
      else if(S.k==='flat'){x=y=S.lg?k.legsF:k.flat;ef=.45;}else if(pin){x=y=S.cr?k.crad:k.back2;ef=.2;}else x=y=k.stance;
      hold(a,b,x,y,u,F,dt,ef,t);}
    else if(M.ph==='over'){const w=M.over.i,W=two[w],L=two[1-w],go=(b,x,z,yw,sp,o)=>{const k=1-Math.exp(-dt*1.9);b.yaw+=ang(yw-b.yaw)*(1-Math.exp(-dt*5));solo(b,sp,b.x+(x-b.x)*k,b.z+(z-b.z)*k,b.yaw,dt,t,o);};const q=M.pt;go(W,-.55,0,0,q<2.2?SOLO.idle:q<5.5?SOLO.raised:Math.sin(q*.9)>0?SOLO.flex:SOLO.win,{up:1,fix:q>2.2});go(L,.85,.1,-.3,SOLO.sad,{up:1});if(q>2.2&&!W.r1){W.r1=1;W.cut(.5);}if(q>5.5&&!W.r2){W.r2=1;W.cut(.5);}}
    else for(let i=0;i<2;i++){const b=two[i],p=M.p[i];let x=p.x,z=p.z,yw=p.yaw,sp=SOLO.ready,o={};if(M.ph==='intro'){const q=clamp(M.pt/2.6,0,1);x=0;z=(i?1:-1)*lerp(3.4,1.0,ss(0,1,q));yw=i?Math.PI:0;sp=q>.9?SOLO.ready:SOLO.idle;if(q>.9&&!b.rd){b.rd=1;b.cut(.5);}o={up:q<=.9};b.bt=q<.02?9:b.bt;}
        else if(M.ph==='dead'){const k=clamp((M.pt-.2)/1.3,0,1);const tx=0,tz=(i?1:-1)*1.0;x=b.x+(tx-b.x)*(1-Math.exp(-dt*3*k));z=b.z+(tz-b.z)*(1-Math.exp(-dt*3*k));yw=b.yaw+ang((i?Math.PI:0)-b.yaw)*(1-Math.exp(-dt*4));sp=SOLO.idle;o={up:1};}
        else if(p.dip>0){sp=SOLO.dip;}else if(p.rec>0){sp=p.spr===2?SOLO.knee:SOLO.sprawl;o={ground:1};}
        const st=M.ph+(sp===SOLO.ready?'r':sp===SOLO.dip?'d':sp===SOLO.sprawl?'s':sp===SOLO.knee?'k':'i');if(b.st!==st){if(b.st&&b.bt>.05)b.cut(sp===SOLO.dip||sp===SOLO.sprawl?.12:.26);b.st=st;}solo(b,sp,x,z,yw,dt,t,o);}
    /* partners waiting in the corner */
    this.B.forEach((T,i)=>T.forEach((b,j)=>{if(j===M.on[i])return;const tx=(i?1:-1)*3.6,tz=(i?1:-1)*4.7,k=1-Math.exp(-dt*2.2);if(b.st!=='w'){b.st='w';b.cut(.4);}const yw=Math.atan2(-b.x,-b.z);b.yaw+=ang(yw-b.yaw)*(1-Math.exp(-dt*6));solo(b,this.ex>.6?SOLO.win:SOLO.arms,b.x+(tx-b.x)*k,b.z+(tz-b.z)*k,b.yaw,dt,t,{up:1,fix:1});}));
    /* where the action is */
    const cx=(A.x+B.x)/2,cz=(A.z+B.z)/2,cy=clamp((A.res.h.y+B.res.h.y)/2,.25,1);this.refUpd(dt,M,cx,cz,S);
    /* camera */
    this.ex+=(({free:.12,shoot:.4,clinch:.42,fin:.6,front:.28,ride:.16,flat:.2,work:.34,back:.62,pinned:1}[S.k]||.12)*(M.ph==='live'?1:M.ph==='over'?1.6:.6)-this.ex)*(1-Math.exp(-dt*.8));this.kick*=Math.exp(-dt*2);this.shake*=Math.exp(-dt*7);
    const low=S.k==='ride'||S.k==='flat'||S.k==='back'||pin||S.k==='front',close=low?.86:1;let want=this.az;if(me>=0&&M.ph!=='over'){const a=two[me],b=two[1-me];if(Math.hypot(b.x-a.x,b.z-a.z)>.25&&!low){want=Math.atan2(b.x-a.x,b.z-a.z)+Math.PI/2+.52;}}else if(M.ph==='over')want=.35+Math.sin(t*.12)*.3;else want=this.az+dt*.12;if(M.ph==='intro')want=lerp(2.9,Math.PI/2+.52,ss(0,3,M.pt));
    let d=ang(want+this.orb-this.az);this.az+=d*(1-Math.exp(-dt*(M.ph==='intro'?6:1.5)));this.zoom+=(close*(M.ph==='over'?.92:M.ph==='intro'?1.12:1)-this.zoom)*(1-Math.exp(-dt*1.8));
    const asp=this.cam.aspect,R=4.35*this.zoom*(asp<1.2?1.35:1),h=lerp(1.28,1.62,low?1:.4)+this.tilt;this.foc.lerp(v1.set(cx,lerp(cy*.62+.22,cy+.02,M.ph==='over'?1:.2),cz),1-Math.exp(-dt*5));v2.set(this.foc.x-Math.sin(this.az)*-R,h*(this.v===0?.95:1),this.foc.z-Math.cos(this.az)*-R);const lim=this.v===0?6.6:9;v2.x=clamp(v2.x,-lim,lim);v2.z=clamp(v2.z,-lim,lim);const sk=this.shake*.03;v2.x+=Math.sin(t*61)*sk;v2.y+=Math.sin(t*53)*sk;this.cam.position.copy(v2);this.cam.lookAt(this.foc);}
  refUpd(dt,M,cx,cz,S){const r=this.ref;this.rp.t-=dt;let d=1.75,a=this.az+Math.PI+.62,sp=SOLO.rstand,g=0;/* opposite the camera so he never blocks it */const low=M.ph==='live'&&(S.k==='ride'||S.k==='flat'||S.k==='front'||S.k==='work');const back=(M.ph==='live'&&S.k==='back')||S.k==='pinned'&&M.pt<1.8;if(low){d=1.6;sp=SOLO.rcrouch;}if(back){sp=SOLO.rpin;d=1.25;g=1;if(S.hold>.3||S.k==='pinned')sp=Math.sin(this.t*9)>0?SOLO.rslap:SOLO.rpin;}
    if(this.rp.t>0&&!back)sp=SOLO[this.rp.k];let tx=cx+Math.sin(a)*d,tz=cz+Math.cos(a)*d,face=Math.atan2(cx-r.x,cz-r.z);if(M.ph==='over'&&!back){const w=M.over.i;tx=.12;tz=-.12;face=.1;sp=M.pt>2.2?SOLO.rwin:SOLO.idle;if(M.pt>2.2)sp=this.rw||(this.rw={...SOLO.rwin,lh:SOLO.idle.lh,rh:{c:[-.24,.46,.04]},n:[0,-25,0]});}
    if(M.ph==='intro'){tx=1.4;tz=0;face=-Math.PI/2;sp=SOLO.rstand;}if(M.ph==='set'||M.ph==='dead'){sp=this.rp.t>0?SOLO[this.rp.k]:SOLO.rgo;}
    const k=1-Math.exp(-dt*3),L=Math.hypot(tx-r.x,tz-r.z),mv=Math.min(L,2.6*dt)/(L||1)*Math.min(1,L*2+.0);if(this.rsp!==sp){r.cut(back&&this.rsp?(sp===SOLO.rslap||this.rsp===SOLO.rslap?.09:.3):.24);this.rsp=sp;}r.yaw+=ang(face-r.yaw)*(1-Math.exp(-dt*6));solo(r,sp,r.x+(tx-r.x)*mv,r.z+(tz-r.z)*mv,r.yaw,dt,this.t,{up:1,ground:g,fix:1});}
  /** turn stick or key directions into mat directions, from the camera's view */
  dir(x,y){const s=Math.sin(this.az),c=Math.cos(this.az);/* camera looks along -(s,c) */return{x:-s*y+c*x,z:-c*y-s*x};}
}
export {Body,solo};

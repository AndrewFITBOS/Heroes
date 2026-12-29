// Characters, guns, cars and their animation
import * as THREE from 'three';
import {META,DATA} from './models.js';
import {unb64,V3,clamp,lerp,Batch} from './world.js';
import {SKINS,CAMOS,PAINTS} from './defs.js';
const BUF=unb64(DATA),Q=THREE.Quaternion;
const srgb=v=>v<.04045?v/12.92:((v+.055)/1.055)**2.4;
/* one material for every packed model: color, roughness, metal and glow live on the vertices */
function vmat(o={}){const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,metalness:1,...o});m.onBeforeCompile=s=>{s.uniforms.uFade=m.userData.fade=m.userData.fade||{value:0};s.uniforms.uFl=m.userData.fl=m.userData.fl||{value:0};
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 rme;varying vec3 vRme;varying vec3 vOb;').replace('#include <begin_vertex>','#include <begin_vertex>\nvRme=rme;vOb=position;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vRme;varying vec3 vOb;uniform float uFade,uFl;float h3(vec3 p){return fract(sin(dot(floor(p),vec3(12.98,78.2,37.7)))*43758.5);}').replace('#include <color_fragment>','#include <color_fragment>\nfloat fz=h3(vOb*26.);if(fz<uFade)discard;').replace('#include <roughnessmap_fragment>','float roughnessFactor=max(.045,vRme.x);').replace('#include <metalnessmap_fragment>','float metalnessFactor=vRme.y;').replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=diffuseColor.rgb*vRme.z*5.;if(uFade>0.&&fz<uFade+.09)totalEmissiveRadiance+=vec3(.2,1.4,2.6);totalEmissiveRadiance+=vec3(1.,.25,.15)*uFl;');};m.customProgramCacheKey=()=>'vmat';return m;}
const GEO=new Map();
/* recolour: [match hue lo, hi, new hue shift, sat mult, light mult] or a function on hsl */
function geo(id,lod,paint){const k=id+lod+(paint?paint.id:'');if(GEO.has(k))return GEO.get(k);const m=META[id][lod],g=new THREE.BufferGeometry(),n=m.nv;const P=new Int16Array(BUF,m.p,n*3),p=new Float32Array(n*3);for(let i=0;i<n*3;i++)p[i]=P[i]/12000;g.setAttribute('position',new THREE.BufferAttribute(p,3));const NN=new Int8Array(BUF,m.n,n*3).map(v=>-v);g.setAttribute('normal',new THREE.BufferAttribute(NN,3,true));
  const C=new Uint8Array(BUF,m.c,n*3),c=new Float32Array(n*3),t=new THREE.Color(),h={},rm=new Uint8Array(BUF,m.m,n*3).slice();for(let i=0;i<n;i++){t.setRGB(C[i*3]/255,C[i*3+1]/255,C[i*3+2]/255,THREE.SRGBColorSpace);if(paint&&paint.fn){t.getHSL(h,THREE.SRGBColorSpace);const o={h:h.h,s:h.s,l:h.l,y:p[i*3+1],r:rm[i*3]/255,m:rm[i*3+1]/255,e:rm[i*3+2]/255};paint.fn(o);t.setHSL(((o.h%1)+1)%1,clamp(o.s,0,1),clamp(o.l,0,1),THREE.SRGBColorSpace);rm[i*3]=o.r*255;rm[i*3+1]=o.m*255;rm[i*3+2]=o.e*255;}c[i*3]=t.r;c[i*3+1]=t.g;c[i*3+2]=t.b;}
  g.setAttribute('color',new THREE.BufferAttribute(c,3));g.setAttribute('rme',new THREE.BufferAttribute(rm,3,true));const IX=new Uint16Array(BUF,m.i,m.nf*3).slice();for(let i=0;i<IX.length;i+=3){const t=IX[i];IX[i]=IX[i+1];IX[i+1]=t;}g.setIndex(new THREE.BufferAttribute(IX,1));
  if(m.si!==undefined){const S=new Uint8Array(BUF,m.si,n*2),W=new Uint8Array(BUF,m.sw,n),si=new Uint8Array(n*4),sw=new Uint8Array(n*4);for(let i=0;i<n;i++){si[i*4]=S[i*2];si[i*4+1]=S[i*2+1];sw[i*4]=W[i];sw[i*4+1]=255-W[i];}g.setAttribute('skinIndex',new THREE.BufferAttribute(si,4));g.setAttribute('skinWeight',new THREE.BufferAttribute(sw,4,true));}
  g.boundingSphere=new THREE.Sphere(new V3(0,1,0),id==='car'?3:1.6);GEO.set(k,g);return g;}
/* ---------- guns ---------- */
const GC={};
export function gun(type,camo){const k=type+(camo||'');if(!GC[k]){const c=(CAMOS.find(x=>x.id===camo)||CAMOS[0]),B=new Batch(),bk=new THREE.Color(0x17191d),mt=new THREE.Color(0x4a4f57),bd=new THREE.Color(c.c),tr=new THREE.Color(c.t),gl=new THREE.Color(0x3fd8ff);const b=(z0,z1,y0,y1,w,k)=>B.box(-w/2,w/2,y0,y1,z0,z1,k,1);
    if(type==='pistol'){b(-.03,.19,.035,.075,.030,bd);b(-.03,.19,.012,.035,.026,bk);b(.19,.205,.045,.063,.014,mt);b(-.035,.015,-.10,.012,.028,bk);b(.03,.075,-.012,-.005,.012,bk);b(-.02,-.012,.075,.085,.012,bk);b(.17,.178,.075,.084,.006,tr);}
    else if(type==='smg'){b(-.10,.22,.02,.085,.042,bd);b(.22,.34,.035,.07,.030,bk);b(.34,.40,.043,.063,.018,mt);b(-.03,.02,-.10,.02,.030,bk);b(.10,.145,-.17,.02,.026,mt);b(-.27,-.10,.05,.07,.016,mt);b(-.29,-.265,-.03,.08,.030,bk);b(-.02,.09,.085,.10,.02,bk);b(.02,.07,.10,.135,.030,bk);b(.021,.024,.105,.13,.022,gl);b(.23,.27,-.05,.035,.022,bk);}
    else if(type==='shotgun'){b(-.10,.20,.01,.085,.044,bd);b(.20,.68,.05,.08,.030,mt);b(.20,.60,.012,.045,.028,bk);b(.30,.48,.003,.05,.046,tr);b(-.40,-.10,-.035,.055,.036,bk);b(-.42,-.40,-.05,.065,.038,mt);b(-.04,.01,-.075,.01,.030,bk);b(.66,.67,.08,.095,.006,mt);}
    else if(type==='sniper'){b(-.14,.28,.015,.085,.046,bd);b(.28,.92,.040,.064,.020,mt);b(.92,1.02,.032,.072,.034,bk);b(.28,.50,.012,.075,.040,bk);b(-.46,-.14,-.02,.06,.036,bd);b(-.48,-.46,-.06,.075,.040,bk);b(-.05,0,-.10,.015,.030,bk);b(.08,.15,-.09,.015,.028,mt);b(-.05,.24,.115,.16,.042,bk);b(.24,.29,.108,.167,.054,bk);b(-.09,-.05,.11,.165,.05,bk);b(.291,.293,.115,.16,.044,gl);b(.02,.05,.085,.115,.02,mt);b(.17,.20,.085,.115,.02,mt);b(.44,.46,-.12,.012,.008,mt);}
    else if(type==='launcher'){b(-.45,.55,.0,.12,.11,bd);b(.55,.62,-.015,.135,.135,bk);b(-.52,-.45,-.015,.135,.135,bk);b(-.05,.0,-.13,.0,.032,bk);b(.18,.23,-.11,.0,.032,bk);b(.05,.18,.12,.19,.03,bk);b(-.3,-.22,.0,.121,.112,tr);b(.35,.40,.0,.121,.112,tr);}
    else{b(-.12,.24,.015,.088,.046,bd);b(.24,.50,.022,.080,.042,bk);b(.24,.48,.030,.072,.050,tr);b(.50,.64,.044,.062,.018,mt);b(.64,.70,.038,.068,.028,bk);b(-.045,.005,-.10,.015,.032,bk);b(.07,.125,-.155,.015,.028,mt);b(-.20,-.12,.035,.065,.026,mt);b(-.36,-.20,-.035,.075,.036,bk);b(-.38,-.36,-.045,.08,.040,mt);b(-.10,.46,.088,.10,.022,bk);b(.0,.09,.10,.145,.036,bk);b(.0905,.092,.106,.14,.028,gl);b(.36,.40,-.055,.022,.026,bk);}
    GC[k]={g:B.geo(),m:new THREE.MeshStandardMaterial({vertexColors:true,roughness:c.r,metalness:c.m})};}
  const m=new THREE.Mesh(GC[k].g,GC[k].m);m.castShadow=true;return m;}
export const GRIP={pistol:[.0,.03,.2],smg:[-.0,.25,.40],rifle:[-.02,.38,.70],shotgun:[-.015,.39,.68],sniper:[-.025,.38,1.02],launcher:[-.025,.205,.62]};
/* ---------- skeleton ---------- */
const X=new V3(1,0,0),Y=new V3(0,1,0),Z=new V3(0,0,1),t1=new V3(),t2=new V3(),t3=new V3(),t4=new V3(),t5=new V3(),q1=new Q(),q2=new Q(),q3=new Q(),qi=new Q(),I=new Q();
const PAR=[-1,0,1,2,2,4,5,2,7,8,0,10,11,0,13,14];
export class Human{
  constructor(skin,opt={}){this.root=new THREE.Group();this.opt=opt;this.setSkin(skin);this.ph=Math.random()*6;this.sp=0;this.aim=0;this.cr=0;this.air=0;this.lean=0;this.land=0;this.kick=0;this.t=Math.random()*9;this.mv=new V3();}
  setSkin(id){const s=SKINS.find(x=>x.id===id)||SKINS[0];if(this.mesh){this.root.remove(this.mesh,this.low);}this.skin=s;const J=META[s.base].j,mir=a=>[-a[0],a[1],a[2]];const E=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);
    const pos=this.bp=[[0,.95,0],[0,1.08,0],[0,1.24,0],[0,J.N-.02,-.015],mir(J.S),mir(J.E),mir(J.W),J.S,J.E,J.W,mir([.092,.91,0]),mir(J.K),mir(J.A),[.092,.91,0],J.K,J.A].map(a=>new V3(...a));
    this.bones=pos.map((p,i)=>{const b=new THREE.Bone();b.position.copy(PAR[i]<0?p:t1.copy(p).sub(pos[PAR[i]]));return b;});this.bones.forEach((b,i)=>{if(PAR[i]>=0)this.bones[PAR[i]].add(b);});
    this.mat=vmat();this.mesh=new THREE.SkinnedMesh(geo(s.base,'h',s.paint),this.mat);this.low=new THREE.SkinnedMesh(geo(s.base,'l',s.paint),this.mat);this.mesh.add(this.bones[0]);this.bones[0].updateMatrixWorld(true);this.sk=new THREE.Skeleton(this.bones);this.mesh.bind(this.sk,new THREE.Matrix4());this.low.bind(this.sk,new THREE.Matrix4());for(const m of [this.mesh,this.low]){m.castShadow=true;m.receiveShadow=true;m.frustumCulled=false;this.root.add(m);}this.low.visible=false;
    this.d={ua:pos[8].clone().sub(pos[7]),fa:pos[9].clone().sub(pos[8]),th:pos[14].clone().sub(pos[13]),sh:pos[15].clone().sub(pos[14])};this.L={ua:this.d.ua.length(),fa:this.d.fa.length(),th:this.d.th.length(),sh:this.d.sh.length()};this.mq=pos.map(()=>new Q());this.mp=pos.map(()=>new V3());if(this.gunM){this.root.add(this.gunM);}}
  hold(type,camo){const k=type+(camo||'');if(this.gk===k)return;this.gk=k;if(this.gunM)this.root.remove(this.gunM);this.gunM=type?gun(type,camo):null;this.gt=type;if(this.gunM)this.root.add(this.gunM);}
  lod(d){const l=d>38;if(l!==this.isLow){this.isLow=l;this.low.visible=l;this.mesh.visible=!l;}}
  set(i,q){const p=PAR[i];this.mq[i].copy(q);if(p<0)this.bones[i].quaternion.copy(q);else this.bones[i].quaternion.copy(qi.copy(this.mq[p]).invert().multiply(q));}
  fk(i){const p=PAR[i];this.mp[i].copy(this.bones[i].position);if(p>=0)this.mp[i].applyQuaternion(this.mq[p]).add(this.mp[p]);return this.mp[i];}
  limb(i,side,A,B,LA,LB,target,pole,endQ){/* two-bone reach */const S=this.fk(i);t1.copy(target).sub(S);let L=t1.length();const mx=(LA+LB)*.998;if(L>mx){t1.multiplyScalar(mx/L);L=mx;}const dir=t2.copy(t1).divideScalar(L||1),a=clamp((LA*LA+L*L-LB*LB)/(2*LA*L),-1,1);t3.copy(pole).addScaledVector(dir,-pole.dot(dir));if(t3.lengthSq()<1e-6)t3.set(0,0,1);t3.normalize();
    t4.copy(dir).multiplyScalar(a*LA).addScaledVector(t3,Math.sqrt(1-a*a)*LA);t5.copy(A);if(side<0)t5.x*=-1;t5.normalize();q1.setFromUnitVectors(t5,t2.copy(t4).normalize());this.set(i,q1);this.fk(i+1);t5.copy(B);if(side<0)t5.x*=-1;t5.normalize();q2.setFromUnitVectors(t5,t2.copy(t1).sub(t4).normalize());this.set(i+1,q2);this.fk(i+2);this.set(i+2,endQ||q2);}
  /* s: {vx,vz local speed, aim 0-1, pitch, crouch, air, pose, dead, slide} */
  update(dt,s){this.t+=dt;const k=1-Math.exp(-dt*11),v=Math.hypot(s.vx,s.vz);this.sp=lerp(this.sp,v,k);this.aim=lerp(this.aim,s.aim?1:0,1-Math.exp(-dt*14));this.cr=lerp(this.cr,s.crouch?1:0,k);this.air=lerp(this.air,s.air?1:0,1-Math.exp(-dt*14));this.sl=lerp(this.sl||0,s.slide?1:0,k);this.mv.lerp(t1.set(s.vx,0,s.vz),k);this.kick*=Math.exp(-dt*16);this.pt=lerp(this.pt||0,s.pitch||0,1-Math.exp(-dt*20));
    const sp=this.sp,run=clamp((sp-3.2)/4,0,1),mov=clamp(sp/1.6,0,1)*(1-this.air),st=lerp(.55,1.12,run)*(sp<3.2?clamp(sp/3.2,.4,1)*1.25:1);this.ph+=dt*sp/Math.max(.35,st)*Math.PI*.62;const ph=this.ph,pose=s.pose||'';
    const mdx=this.mv.x/(sp+.01),mdz=this.mv.z/(sp+.01),H=t1;const br=Math.sin(this.t*1.7)*.004;
    let hy=.95-this.cr*.34-this.sl*.50-mov*(.035+.03*run)+Math.abs(Math.cos(ph))*mov*(.03+.045*run)+br*(1-mov),hz=0,lean=mov*(.05+.20*run)*mdz+this.cr*.22-this.sl*.55,roll=0;
    if(pose==='sit'){hy=.62;lean=-.14;}else if(pose==='dive'){hy=1;lean=1.32;}else if(pose==='chute'){hy=.98;lean=.06;roll=Math.sin(this.t*1.4)*.05;}
    const yawH=mov*Math.sin(ph)*.10*mdz;this.bones[0].position.set(0,hy,hz);this.mp[0].copy(this.bones[0].position);q3.setFromEuler(EU.set(lean*.55,yawH,roll+mov*Math.cos(ph)*.025));this.set(0,q3);
    const tw=lerp(0,-.38,this.aim*(this.gt==='pistol'?0:1)),pit=this.pt;this.fk(1);q3.setFromEuler(EU.set(lean*.8+pit*.22+this.cr*.1,tw*.4-yawH*.6,roll));this.set(1,q3);this.fk(2);q3.setFromEuler(EU.set(lean*.9+pit*.42+br*3,tw-yawH*1.2,roll));this.set(2,q3);this.fk(3);
    if(pose==='dive')q3.setFromEuler(EU.set(.55,0,0));else q3.setFromEuler(EU.set(lean*.25+pit*.72,tw*.12+(pose==='idle'?Math.sin(this.t*.45)*.22:0),0));this.set(3,q3);
    /* legs */
    for(const sd of [-1,1]){const i=sd<0?10:13,p=ph+(sd>0?0:Math.PI),c=Math.cos(p),sn=Math.sin(p);const T=TA,b=this.bp[15];if(pose==='sit'){T.set(sd*.16,.12,.62);PO.set(sd*.15,.5,1);}else if(pose==='dive'){T.set(sd*.24,1.02+Math.sin(this.t*3+sd)*.05,-.86);PO.set(0,-1,.2);}else if(pose==='chute'){T.set(sd*.12,.16+Math.sin(this.t*2+sd)*.05,-.08+sd*.07);PO.set(0,0,1);}
      else{const lift=Math.max(0,sn)*(.10+.30*run)*mov,S=st*.5*mov;T.set(sd*.125-c*S*mdx,b.y+lift,-c*S*mdz-lift*.4*run*mdz-.02);if(this.cr>.02&&mov<.4){T.z+=sd*.24*this.cr;}T.y=lerp(T.y,hy-.62+sd*.12,this.air);T.z=lerp(T.z,sd*.20-.1,this.air);if(this.sl>.05){T.z=lerp(T.z,sd>0?.72:.42,this.sl);T.y=lerp(T.y,.12,this.sl);}PO.set(sd*.18,0,1);}
      const toe=pose==='dive'?1.2:Math.max(0,sn)*.7*run*mov-(sn<0&&c>.6?.25*mov:0)+this.air*.5;q3.setFromEuler(EU.set(toe,sd*.12,0));QF.copy(q3);this.limb(i,sd,this.d.th,this.d.sh,this.L.th,this.L.sh,T,PO,QF);}
    /* arms and gun */
    const ch=this.mp[2],g=this.gunM;let R=null,Lh=null;
    if(pose==='sit'){R=TR.set(-.17,1.0,.46);Lh=TL.set(.17,1.0,.46);if(g)g.visible=false;}
    else if(pose==='dive'){R=TR.set(-.62,1.22+Math.sin(this.t*4)*.04,.62);Lh=TL.set(.62,1.22+Math.cos(this.t*4)*.04,.62);if(g)g.visible=false;}
    else if(pose==='chute'){R=TR.set(-.27,1.92,.06);Lh=TL.set(.27,1.92,.06);if(g)g.visible=false;}
    else if(g&&!s.noGun){g.visible=true;const a=this.aim,pi=this.gt==='pistol',ln=this.gt==='launcher';
      /* ready: gun low across the chest; aim: at the shoulder */
      const bob=mov*Math.sin(ph*2)*.012,swx=mov*Math.sin(ph)*.03;GP.set(lerp(pi?-.10:-.13,pi?-.05:-.135,a)+swx*(1-a),lerp(pi?1.16:1.08,1.46,a)-(.95-hy)*lerp(1,1,a)+bob+(ln?.03:0),lerp(pi?.32:.16,pi?.50:.24,a)-this.kick*.07+lean*.28);
      GE.set(lerp(pi?.5:.34,0,a)+pit*lerp(.3,1,a)-this.kick*.09,lerp(pi?0:.62,0,a),lerp(.0,0,a),'YXZ');q3.setFromEuler(GE);if(a>.3){const u=Math.sin(-pit)*a;GP.y+=u*.42;GP.z-=Math.abs(u)*.12;}
      if(s.reload){const r=Math.sin(clamp(s.reload,0,1)*Math.PI);q3.multiply(q2.setFromEuler(EU.set(-.35*r,.2*r,.55*r)));GP.y-=.06*r;}
      g.position.copy(GP);g.quaternion.copy(q3);const G=GRIP[this.gt]||GRIP.rifle;R=TR.set(0,-.06,G[0]-.045).applyQuaternion(q3).add(GP);Lh=TL.set(pi?.03:0,pi?-.06:-.02,pi?-.03:G[1]-.05).applyQuaternion(q3).add(GP);if(s.reload){const r=Math.sin(clamp(s.reload,0,1)*Math.PI);Lh.y-=.17*r;Lh.z-=.12*r;Lh.x+=.05*r;}}
    else{if(g)g.visible=false;const sw=-Math.cos(ph)*mov*(.20+.18*run);const hh=hy-.02+run*mov*.16;R=TR.set(-.27,hh,.05+sw*1);Lh=TL.set(.27,hh,.05-sw*1);if(pose==='idle'){R.set(-.29,.93,.02);Lh.set(.29,.93,.02);if(this.opt.em){const e=this.opt.em;if(e==='arms'){R.set(.14,1.2,.21);Lh.set(-.14,1.23,.17);}else if(e==='hip'){Lh.set(.21,1.03,.08);}else if(e==='wave'){R.set(-.36,1.72+Math.sin(this.t*7)*.02,.12);R.x+=Math.sin(this.t*7)*.08;}}}}
    PO.set(-.55,-.8,-.35);if(pose==='chute'||pose==='dive')PO.set(-1,-.1,-.3);this.limb(4,-1,this.d.ua,this.d.fa,this.L.ua,this.L.fa,R,PO);PO.set(.55,-.8,-.25);if(pose==='chute'||pose==='dive')PO.set(1,-.1,-.3);this.limb(7,1,this.d.ua,this.d.fa,this.L.ua,this.L.fa,Lh,PO);}
  fade(v){if(this.mat.userData.fade)this.mat.userData.fade.value=v;else this.mat.userData.fade={value:v};if(this.gunM&&v>.4)this.gunM.visible=false;}
  flash(v){if(this.mat.userData.fl)this.mat.userData.fl.value=v;else this.mat.userData.fl={value:v};}
  dispose(){this.mat.dispose();this.sk.dispose();if(this.root.parent)this.root.parent.remove(this.root);}}
const EU=new THREE.Euler(),GE=new THREE.Euler(),TA=new V3(),PO=new V3(),TR=new V3(),TL=new V3(),GP=new V3(),QF=new Q();
/* ---------- cars ---------- */
const CM=vmat(),GLS={};
export class Car{constructor(paint){const p=PAINTS.find(x=>x.id===paint)||PAINTS[0];this.paint=p.id;this.root=new THREE.Group();const body=this.body=new THREE.Group();this.root.add(body);this.hi=new THREE.Mesh(geo('car','h',p),CM);this.lo=new THREE.Mesh(geo('car','l',p),CM);this.lo.visible=false;for(const m of [this.hi,this.lo]){m.rotation.y=Math.PI/2;m.castShadow=true;m.receiveShadow=true;body.add(m);}
    this.wh=[];for(const [x,z] of [[-1,1],[1,1],[-1,-1],[1,-1]]){const s=new THREE.Group(),w=new THREE.Mesh(wgeo('wh'),CM);if(x>0)w.scale.x=-1;w.castShadow=true;s.position.set(x*.86,.35,z>0?1.38:-1.42);s.add(w);this.root.add(s);this.wh.push([s,w,z>0]);}}
  lod(d){const l=d>45;this.hi.visible=!l;this.lo.visible=l;}
  spin(a,steer){for(const [s,w,f] of this.wh){w.rotation.x+=a;if(f)s.rotation.y=steer;}}}
function wgeo(k){if(GLS[k])return GLS[k];META.__w=META.car[k];const o=META.tmp={h:META.car[k]};const g=geo('tmp','h',null).clone();g.rotateY(Math.PI/2);/* outer face points to -x */g.computeBoundingSphere();return GLS[k]=g;}
export {vmat};

// People, horses and guns, and how they move
import * as THREE from 'three';
import {V3,clamp,lerp} from './util.js';
import {SKINS,CAMOS,HORSES,GUNS} from './defs.js';
const Q=THREE.Quaternion;let META=null,BUF=null;
export async function loadModels(){const [m,b]=await Promise.all([fetch('data/models.json').then(r=>r.json()),fetch('data/models.bin').then(r=>r.arrayBuffer())]);META=m;BUF=b;}
const col=h=>new THREE.Color(h);
/* One material for every sculpted model. Each point carries roughness, metal and what it is made of,
   and the pattern (camouflage, weave, skin, fur, scratched steel) is worked out per pixel */
const NOISE=`float h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
export function vmat(s={}){const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,metalness:1,envMapIntensity:s.env||1});const c=s.camo||['#4b4a2c','#6b6038','#2f3320','#8a7a52'];
  const u=m.userData.u={uC:{value:c.map(col)},uCl:{value:col(s.cloth||'#ffffff')},uSt:{value:col(s.steel||'#ffffff')},uHr:{value:col(s.hair||'#ffffff')},uCo:{value:col(s.coat||'#ffffff')},uCm:{value:s.mono?1:0},uGn:{value:col(s.gun||'#ffffff')},uFade:{value:0},uFl:{value:0},uDirt:{value:s.dirt===undefined?.35:s.dirt}};
  m.onBeforeCompile=q=>{Object.assign(q.uniforms,u);
    q.vertexShader=q.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 rme;varying vec3 vRme;varying vec3 vOb;').replace('#include <begin_vertex>','#include <begin_vertex>\nvRme=rme;vOb=position;');
    q.fragmentShader=q.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vRme;varying vec3 vOb;uniform vec3 uC[4],uCl,uSt,uHr,uCo,uGn;uniform float uCm,uFade,uFl,uDirt;float gR,gB=0.,gK;\n'+NOISE)
    .replace('#include <color_fragment>',`#include <color_fragment>
      gR=vRme.x;float k=vRme.z*255.;gK=k;vec3 p=vOb;float far=1.-smoothstep(6.,26.,length(vViewPosition));
      if(k>45.&&k<80.){float a=n3(p*vec3(9.,7.,9.)+3.)+.45*n3(p*21.),b=n3(p*vec3(10.,8.,10.)+31.)+.45*n3(p*24.+9.),c=n3(p*vec3(12.,9.,12.)+67.)+.4*n3(p*30.);vec3 t=uC[0];t=mix(t,uC[1],smoothstep(.74,.78,a));t=mix(t,uC[2],smoothstep(.80,.84,b));t=mix(t,uC[3],smoothstep(.92,.96,c));float w=(sin(p.y*1500.+p.x*300.)*.5+.5)*far;diffuseColor.rgb=t*(.82+.30*n3(p*70.)*far+.10*w);gB=n3(p*210.)*far*.55;}
      else if(k>85.&&k<120.){float w=n3(p*vec3(420.,420.,420.));diffuseColor.rgb*=uCl*(.84+.34*w*far);gB=w*far*.8;}
      else if(k>125.&&k<155.){float w=n3(p*620.),b=n3(p*46.);diffuseColor.rgb*=.90+.14*b+.10*(w-.5)*far;diffuseColor.r*=1.+.05*b;gB=w*far*.2;gR*=.86+.3*b;}
      else if(k>160.&&k<185.){float w=n3(p*vec3(520.,60.,520.));diffuseColor.rgb*=uHr*(.55+.95*w);gB=w*far;}
      else if(k>190.&&k<210.){float w=n3(p*vec3(38.,150.,38.)),b=n3(p*9.);diffuseColor.rgb*=uSt*(.72+.5*b);gR=clamp(gR*(.65+.9*w*b+.3*b),.14,.9);gB=w*far*.25;}
      else if(k>212.&&k<230.){float w=n3(p*vec3(260.,90.,120.)),b=n3(p*5.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.5,.35,.15))*4.2),uCm);diffuseColor.rgb*=uCo*(.80+.22*b+.22*(w-.5)*far);gB=w*far*.35;gR*=.85+.3*b;}
      else if(k>25.&&k<35.){float b=n3(p*90.),e=n3(p*18.);diffuseColor.rgb*=uGn*(.8+.4*e);gR*=.75+.5*b;}
      else if(k>36.&&k<44.){float g=n3(vec3(p.x*90.,p.y*60.,p.z*7.));diffuseColor.rgb*=.65+.75*g;}
      else if(k>12.&&k<25.){float w=n3(p*150.);diffuseColor.rgb*=.78+.4*w;gB=w*far*.5;}
      float dz=n3(p*7.)*smoothstep(.75,.0,p.y)*uDirt;if(k>1.)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.115,.07),dz*.8);
      if(uFade>0.&&n3(p*30.)<uFade)discard;`)
    .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      if(gB>0.){vec3 dx=dFdx(vViewPosition),dy=dFdy(vViewPosition);float hx=dFdx(gB),hy=dFdy(gB);vec3 r1=cross(dy,normal),r2=cross(normal,dx);float dt=dot(dx,r1);normal=normalize(abs(dt)*normal-sign(dt)*(hx*r1+hy*r2)*.0011);}`)
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(gR,.05,1.);').replace('#include <metalnessmap_fragment>','float metalnessFactor=vRme.y;')
    .replace('#include <emissivemap_fragment>','if(gK>125.&&gK<155.)totalEmissiveRadiance+=diffuseColor.rgb*vec3(.07,.018,.010);totalEmissiveRadiance+=vec3(.8,.25,.15)*uFl;');};
  m.customProgramCacheKey=()=>'creed1';return m;}
const GEO=new Map();
function geo(id,lod){const k=id+lod;if(GEO.has(k))return GEO.get(k);const m=META[id][lod],g=new THREE.BufferGeometry(),n=m.nv,P=new Int16Array(BUF,m.p,n*3),p=new Float32Array(n*3);for(let i=0;i<n*3;i++)p[i]=P[i]/12000;g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('normal',new THREE.BufferAttribute(new Int8Array(BUF,m.n,n*3).map(v=>-v),3,true));
  const C=new Uint8Array(BUF,m.c,n*3),c=new Float32Array(n*3),t=new THREE.Color();for(let i=0;i<n;i++){t.setRGB(C[i*3]/255,C[i*3+1]/255,C[i*3+2]/255,THREE.SRGBColorSpace);c[i*3]=t.r;c[i*3+1]=t.g;c[i*3+2]=t.b;}g.setAttribute('color',new THREE.BufferAttribute(c,3));g.setAttribute('rme',new THREE.BufferAttribute(new Uint8Array(BUF,m.m,n*3).slice(),3,true));
  const IX=new Uint16Array(BUF,m.i,m.nf*3).slice();for(let i=0;i<IX.length;i+=3){const t=IX[i];IX[i]=IX[i+1];IX[i+1]=t;}g.setIndex(new THREE.BufferAttribute(IX,1));
  if(m.si!==undefined){const S=new Uint8Array(BUF,m.si,n*2),W=new Uint8Array(BUF,m.sw,n),si=new Uint8Array(n*4),sw=new Uint8Array(n*4);for(let i=0;i<n;i++){si[i*4]=S[i*2];si[i*4+1]=S[i*2+1];sw[i*4]=W[i];sw[i*4+1]=255-W[i];}g.setAttribute('skinIndex',new THREE.BufferAttribute(si,4));g.setAttribute('skinWeight',new THREE.BufferAttribute(sw,4,true));}
  g.boundingSphere=new THREE.Sphere(new V3(0,1,0),id==='horse'?2.6:1.6);GEO.set(k,g);return g;}
/* ---------- guns ---------- */
const GM=new Map();
/* extra parts that turn the one sniper into six different ones. z runs along the barrel, y .066 is the barrel, .125 the scope */
const PM=(c,r=.5,m=.6,e=0)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m,emissive:e||0,emissiveIntensity:e?1.6:0});
const DRESS={
 ridge(C,B){const k=PM('#23262b',.45,.7),w=PM('#5b3a20',.75,0);C(.0155,.98,1.16,.066,k);C(.022,1.14,1.20,.066,k);C(.030,-.20,.20,.150,k);C(.040,.18,.30,.150,k);C(.036,-.28,-.19,.150,k);B(.05,.030,.30,0,.022,.36,w);B(.062,.020,.16,0,.072,-.40,w);},
 hush(C,B){const k=PM('#14161a',.8,.25),g=PM('#3c4a3a',.85,.05);C(.031,.94,1.34,.066,k,20);C(.033,1.30,1.35,.066,k,20);for(let i=0;i<5;i++)C(.0325,1.0+i*.055,1.012+i*.055,.066,g);C(.029,-.16,.20,.140,k);C(.035,.18,.25,.140,k);B(.058,.045,.34,0,.035,.40,g);B(.06,.10,.05,0,-.02,-.44,g);},
 storm(C,B){const k=PM('#1c1f24',.5,.6),t=PM('#9a7d4c',.8,.1);B(.036,.20,.085,0,-.135,.14,k,[.14,0,0]);B(.056,.052,.40,0,.066,.40,t);for(let i=0;i<7;i++)B(.060,.010,.022,0,.093,.24+i*.05,k);C(.021,1.0,1.10,.066,k);for(let i=0;i<3;i++)B(.05,.010,.014,0,.066,1.02+i*.03,k);C(.034,-.10,.13,.145,k);B(.05,.030,.03,0,.17,.0,k);B(.064,.11,.14,0,-.015,-.40,t);},
 king(C,B){const k=PM('#2a2d31',.42,.8),d=PM('#14161a',.7,.4),r=PM('#8a1c18',.6,.2);C(.026,.60,1.34,.066,k,18);C(.020,1.30,1.38,.066,d);B(.110,.050,.075,0,.066,1.39,k);B(.118,.014,.018,0,.066,1.37,d);B(.118,.014,.018,0,.066,1.41,d);B(.074,.11,.44,0,.035,.28,k);B(.050,.15,.15,0,-.10,.16,d);C(.040,-.24,.22,.168,d);C(.052,.20,.34,.168,d);C(.046,-.32,-.22,.168,d);B(.080,.13,.16,0,-.01,-.40,k);B(.084,.02,.17,0,.066,-.40,r);B(.078,.02,.20,0,.095,.28,r);},
 crown(C,B,add){const o=PM('#f2b63c',.2,1),w=PM('#f3ead2',.5,.1),r=PM('#c0102a',.15,.3,'#7a0616');C(.018,.96,1.20,.066,o);C(.027,1.16,1.25,.066,o);C(.031,-.18,.20,.148,w);for(const z of [-.18,-.02,.12,.20])C(.035,z-.008,z+.008,.148,o);C(.040,.20,.28,.148,o);B(.058,.042,.34,0,.036,.38,w);B(.062,.008,.35,0,.060,.38,o);B(.066,.10,.15,0,-.005,-.41,w);B(.070,.012,.16,0,.050,-.41,o);for(let i=0;i<3;i++)add(new THREE.OctahedronGeometry(.016),r,[.032,.036,.28+i*.10]);for(let i=0;i<5;i++)add(new THREE.ConeGeometry(.007,.03,4),o,[Math.sin(i*1.257)*.034,.148+Math.cos(i*1.257)*.034,.295],[1.57,0,0]);}};
export function gun(type,camo){const s=GUNS[type]||{},base=s.m||type,c=CAMOS.find(x=>x.id===camo)||CAMOS[0],gk=type==='crown'?'crown':c.id;if(!GM.has(gk))GM.set(gk,vmat({gun:gk==='crown'?'#ffd27a':c.c,dirt:0,env:1.15}));const m=new THREE.Mesh(geo('g_'+base,'h'),GM.get(gk));m.castShadow=true;
  if(DRESS[type]){const k='p_'+type;if(!GM.has(k)){const L=[],add=(g,t,p,r)=>{if(r){const q=new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...r));g.applyMatrix4(q);}g.translate(...p);L.push([g,t]);};DRESS[type]((r,a,b,y,t,n=16)=>add(new THREE.CylinderGeometry(r,r,b-a,n).rotateX(Math.PI/2),t,[0,y,(a+b)/2]),(w,h,d,x,y,z,t,r)=>add(new THREE.BoxGeometry(w,h,d),t,[x,y,z],r),add);GM.set(k,L);}for(const [g,t] of GM.get(k)){const q=new THREE.Mesh(g,t);q.castShadow=true;m.add(q);}}return m;}
export const GRIP={pistol:[.0,.03,.2],rifle:[-.02,.36,.70],mg:[-.02,.34,.80],shotgun:[-.015,.40,.68],sniper:[-.025,.36,1.02]};
/* ---------- skeleton ---------- */
const X=new V3(1,0,0),Y=new V3(0,1,0),Z=new V3(0,0,1),t1=new V3(),t2=new V3(),t3=new V3(),t4=new V3(),t5=new V3(),q1=new Q(),q2=new Q(),q3=new Q(),qi=new Q(),I=new Q();
const PAR=[-1,0,1,2,2,4,5,2,7,8,0,10,11,0,13,14];
export class Human{
  constructor(skin,opt={}){this.root=new THREE.Group();this.opt=opt;this.setSkin(skin);this.ph=Math.random()*6;this.sp=0;this.aim=0;this.cr=0;this.air=0;this.lean=0;this.land=0;this.kick=0;this.t=Math.random()*9;this.mv=new V3();}
  setSkin(id){const s=SKINS.find(x=>x.id===id)||SKINS[0];if(this.mat)this.mat.dispose();if(this.mesh){this.root.remove(this.mesh,this.low);}this.skin=s;const J=META[s.base].j,mir=a=>[-a[0],a[1],a[2]];const E=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);
    this.J=J;const pos=this.bp=[[0,.95,0],[0,1.08,0],[0,1.24,0],[0,J.N-.02,-.015],mir(J.S),mir(J.E),mir(J.W),J.S,J.E,J.W,mir([.092,.91,0]),mir(J.K),mir(J.A),[.092,.91,0],J.K,J.A].map(a=>new V3(...a));
    this.bones=pos.map((p,i)=>{const b=new THREE.Bone();b.position.copy(PAR[i]<0?p:t1.copy(p).sub(pos[PAR[i]]));return b;});this.bones.forEach((b,i)=>{if(PAR[i]>=0)this.bones[PAR[i]].add(b);});
    this.mat=vmat(s);this.mesh=new THREE.SkinnedMesh(geo(s.base,'h'),this.mat);this.low=new THREE.SkinnedMesh(geo(s.base,'l'),this.mat);this.mesh.add(this.bones[0]);this.bones[0].updateMatrixWorld(true);this.sk=new THREE.Skeleton(this.bones);this.mesh.bind(this.sk,new THREE.Matrix4());this.low.bind(this.sk,new THREE.Matrix4());for(const m of [this.mesh,this.low]){m.castShadow=true;m.receiveShadow=true;m.frustumCulled=false;this.root.add(m);}this.low.visible=false;
    this.d={ua:pos[8].clone().sub(pos[7]),fa:pos[9].clone().sub(pos[8]),th:pos[14].clone().sub(pos[13]),sh:pos[15].clone().sub(pos[14])};this.L={ua:this.d.ua.length(),fa:this.d.fa.length(),th:this.d.th.length(),sh:this.d.sh.length()};this.mq=pos.map(()=>new Q());this.mp=pos.map(()=>new V3());if(this.gunM){this.root.add(this.gunM);}}
  hold(type,camo){const k=type+(camo||'');if(this.gk===k)return;this.gk=k;if(this.gunM)this.root.remove(this.gunM);this.gunM=type?gun(type,camo):null;this.gid=type;this.gt=type&&GUNS[type]&&GUNS[type].m||type;if(this.gunM)this.root.add(this.gunM);}
  lod(d){const l=d>34;if(l!==this.isLow){this.isLow=l;this.low.visible=l;this.mesh.visible=!l;}}
  set(i,q){const p=PAR[i];this.mq[i].copy(q);if(p<0)this.bones[i].quaternion.copy(q);else this.bones[i].quaternion.copy(qi.copy(this.mq[p]).invert().multiply(q));}
  fk(i){const p=PAR[i];this.mp[i].copy(this.bones[i].position);if(p>=0)this.mp[i].applyQuaternion(this.mq[p]).add(this.mp[p]);return this.mp[i];}
  limb(i,side,A,B,LA,LB,target,pole,endQ){/* two-bone reach */const S=this.fk(i);t1.copy(target).sub(S);let L=t1.length();const mx=(LA+LB)*.998;if(L>mx){t1.multiplyScalar(mx/L);L=mx;}const dir=t2.copy(t1).divideScalar(L||1),a=clamp((LA*LA+L*L-LB*LB)/(2*LA*L),-1,1);t3.copy(pole).addScaledVector(dir,-pole.dot(dir));if(t3.lengthSq()<1e-6)t3.set(0,0,1);t3.normalize();
    t4.copy(dir).multiplyScalar(a*LA).addScaledVector(t3,Math.sqrt(1-a*a)*LA);t5.copy(A);if(side<0)t5.x*=-1;t5.normalize();q1.setFromUnitVectors(t5,t2.copy(t4).normalize());this.set(i,q1);this.fk(i+1);t5.copy(B);if(side<0)t5.x*=-1;t5.normalize();q2.setFromUnitVectors(t5,t2.copy(t1).sub(t4).normalize());this.set(i+1,q2);this.fk(i+2);this.set(i+2,endQ||q2);}
  /* s: {vx,vz local speed, aim 0-1, pitch, crouch, air, pose, dead, slide} */
  update(dt,s){this.t+=dt;const k=1-Math.exp(-dt*11),v=Math.hypot(s.vx,s.vz);this.sp=lerp(this.sp,v,k);this.aim=lerp(this.aim,s.aim?1:0,1-Math.exp(-dt*14));this.cr=lerp(this.cr,s.crouch?1:0,k);this.air=lerp(this.air,s.air?1:0,1-Math.exp(-dt*14));this.sl=lerp(this.sl||0,s.slide?1:0,k);this.mv.lerp(t1.set(s.vx,0,s.vz),k);this.kick*=Math.exp(-dt*16);this.pt=lerp(this.pt||0,s.pitch||0,1-Math.exp(-dt*20));
    const sp=this.sp,run=clamp((sp-3.2)/4,0,1),mov=clamp(sp/1.6,0,1)*(1-this.air),st=lerp(.55,1.12,run)*(sp<3.2?clamp(sp/3.2,.4,1)*1.25:1);this.ph+=dt*sp/Math.max(.35,st)*Math.PI*.62;const ph=this.ph,pose=s.pose||'';
    const mdx=this.mv.x/(sp+.01),mdz=this.mv.z/(sp+.01),H=t1;const br=Math.sin(this.t*1.7)*.004;
    let hy=.95-this.cr*.34-this.sl*.50-mov*(.035+.03*run)+Math.abs(Math.cos(ph))*mov*(.03+.045*run)+br*(1-mov),hz=0,lean=mov*(.05+.20*run)*mdz+this.cr*.22-this.sl*.55,roll=0;
    if(pose==='ride'){hy=.95;lean=.05+(s.gal||0)*.30;hz=0;}else if(pose==='sit'){hy=.62;lean=-.14;}else if(pose==='dive'){hy=1;lean=1.32;}else if(pose==='chute'){hy=.98;lean=.06;roll=Math.sin(this.t*1.4)*.05;}
    const yawH=mov*Math.sin(ph)*.10*mdz;this.bones[0].position.set(0,hy,hz);this.mp[0].copy(this.bones[0].position);q3.setFromEuler(EU.set(lean*.55,yawH,roll+mov*Math.cos(ph)*.025));this.set(0,q3);
    this.tt=lerp(this.tt||0,s.tw||0,1-Math.exp(-dt*14));const TT=this.tt,tw=lerp(0,-.38,this.aim*(this.gt==='pistol'?0:1))+TT,pit=this.pt;this.fk(1);q3.setFromEuler(EU.set(lean*.8+pit*.22+this.cr*.1,tw*.4-yawH*.6,roll));this.set(1,q3);this.fk(2);q3.setFromEuler(EU.set(lean*.9+pit*.42+br*3,tw-yawH*1.2,roll));this.set(2,q3);this.fk(3);
    if(pose==='dive')q3.setFromEuler(EU.set(.55,0,0));else q3.setFromEuler(EU.set(lean*.25+pit*.72,tw*.12+(pose==='idle'?Math.sin(this.t*.45)*.22:0),0));this.set(3,q3);
    /* legs */
    for(const sd of [-1,1]){const i=sd<0?10:13,p=ph+(sd>0?0:Math.PI),c=Math.cos(p),sn=Math.sin(p);const T=TA,b=this.bp[15];if(pose==='ride'){T.set(sd*.37,.16,.10-(s.gal||0)*.12);PO.set(sd*.75,.1,1);}else if(pose==='sit'){T.set(sd*.16,.12,.62);PO.set(sd*.15,.5,1);}else if(pose==='dive'){T.set(sd*.24,1.02+Math.sin(this.t*3+sd)*.05,-.86);PO.set(0,-1,.2);}else if(pose==='chute'){T.set(sd*.12,.16+Math.sin(this.t*2+sd)*.05,-.08+sd*.07);PO.set(0,0,1);}
      else{const lift=Math.max(0,sn)*(.10+.30*run)*mov,S=st*.5*mov;T.set(sd*.125-c*S*mdx,b.y+lift,-c*S*mdz-lift*.4*run*mdz-.02);if(this.cr>.02&&mov<.4){T.z+=sd*.24*this.cr;}T.y=lerp(T.y,hy-.62+sd*.12,this.air);T.z=lerp(T.z,sd*.20-.1,this.air);if(this.sl>.05){T.z=lerp(T.z,sd>0?.72:.42,this.sl);T.y=lerp(T.y,.12,this.sl);}PO.set(sd*.18,0,1);}
      const toe=pose==='dive'?1.2:Math.max(0,sn)*.7*run*mov-(sn<0&&c>.6?.25*mov:0)+this.air*.5;q3.setFromEuler(EU.set(toe,sd*.12,0));QF.copy(q3);this.limb(i,sd,this.d.th,this.d.sh,this.L.th,this.L.sh,T,PO,QF);}
    /* arms and gun */
    const ch=this.mp[2],g=this.gunM;let R=null,Lh=null;
    if(pose==='ride'&&!(s.aim||s.reload)){const b=Math.sin((s.gp||0)*6.283)*.03*(s.gal||0);R=TR.set(-.07,1.10+b,.44);Lh=TL.set(.09,1.11+b,.46);if(g){g.visible=true;g.position.set(-.13,1.02,-.25);g.rotation.set(-1.15,.5,0);}}
    else if(pose==='sit'){R=TR.set(-.17,1.0,.46);Lh=TL.set(.17,1.0,.46);if(g)g.visible=false;}
    else if(pose==='dive'){R=TR.set(-.62,1.22+Math.sin(this.t*4)*.04,.62);Lh=TL.set(.62,1.22+Math.cos(this.t*4)*.04,.62);if(g)g.visible=false;}
    else if(pose==='chute'){R=TR.set(-.27,1.92,.06);Lh=TL.set(.27,1.92,.06);if(g)g.visible=false;}
    else if(g&&!s.noGun){g.visible=true;const a=this.aim,pi=this.gt==='pistol',ln=this.gt==='launcher';
      /* ready: gun low across the chest; aim: at the shoulder */
      const bob=mov*Math.sin(ph*2)*.012,swx=mov*Math.sin(ph)*.03;GP.set(lerp(pi?-.10:-.13,pi?-.05:-.135,a)+swx*(1-a),lerp(pi?1.16:1.08,1.46,a)-(.95-hy)*lerp(1,1,a)+bob+(ln?.03:0),lerp(pi?.32:.16,pi?.50:.24,a)-this.kick*.07+lean*.28);
      GE.set(lerp(pi?.5:.34,0,a)+pit*lerp(.3,1,a)-this.kick*.09,lerp(pi?0:.62,0,a),lerp(.0,0,a),'YXZ');q3.setFromEuler(GE);if(a>.3){const u=Math.sin(-pit)*a;GP.y+=u*.42;GP.z-=Math.abs(u)*.12;}
      if(s.reload){const r=Math.sin(clamp(s.reload,0,1)*Math.PI);q3.multiply(q2.setFromEuler(EU.set(-.35*r,.2*r,.55*r)));GP.y-=.06*r;}
      if(TT){q2.setFromAxisAngle(Y,TT);q3.premultiply(q2);GP.applyQuaternion(q2);}g.position.copy(GP);g.quaternion.copy(q3);const G=GRIP[this.gt]||GRIP.rifle;R=TR.set(0,-.06,G[0]-.045).applyQuaternion(q3).add(GP);Lh=TL.set(pi?.03:0,pi?-.06:-.02,pi?-.03:G[1]-.05).applyQuaternion(q3).add(GP);if(s.reload){const r=Math.sin(clamp(s.reload,0,1)*Math.PI);Lh.y-=.17*r;Lh.z-=.12*r;Lh.x+=.05*r;}}
    else{if(g)g.visible=false;const sw=-Math.cos(ph)*mov*(.20+.18*run);const hh=hy-.02+run*mov*.16;R=TR.set(-.27,hh,.05+sw*1);Lh=TL.set(.27,hh,.05-sw*1);if(pose==='idle'){R.set(-.29,.93,.02);Lh.set(.29,.93,.02);if(this.opt.em){const e=this.opt.em;if(e==='arms'){R.set(.14,1.2,.21);Lh.set(-.14,1.23,.17);}else if(e==='hip'){Lh.set(.21,1.03,.08);}else if(e==='wave'){R.set(-.36,1.72+Math.sin(this.t*7)*.02,.12);R.x+=Math.sin(this.t*7)*.08;}}}}
    if(pose==='dead'){R=TR.set(-.52,1.12,.05);Lh=TL.set(.46,1.38,.02);if(g)g.visible=false;}
    PO.set(-.55,-.8,-.35);if(TT&&g&&pose==='ride')PO.applyAxisAngle(Y,TT);if(pose==='chute'||pose==='dive')PO.set(-1,-.1,-.3);this.limb(4,-1,this.d.ua,this.d.fa,this.L.ua,this.L.fa,R,PO);PO.set(.55,-.8,-.25);if(TT&&g&&pose==='ride')PO.applyAxisAngle(Y,TT);if(pose==='chute'||pose==='dive')PO.set(1,-.1,-.3);this.limb(7,1,this.d.ua,this.d.fa,this.L.ua,this.L.fa,Lh,PO);}
  fade(v){if(this.mat.userData.fade)this.mat.userData.fade.value=v;else this.mat.userData.fade={value:v};if(this.gunM&&v>.4)this.gunM.visible=false;}
  flash(v){if(this.mat.userData.fl)this.mat.userData.fl.value=v;else this.mat.userData.fl={value:v};}
  dispose(){this.mat.dispose();this.sk.dispose();if(this.root.parent)this.root.parent.remove(this.root);}}
const EU=new THREE.Euler(),GE=new THREE.Euler(),TA=new V3(),PO=new V3(),TR=new V3(),TL=new V3(),GP=new V3(),QF=new Q();
/* ---------- horses ---------- */
const HP=[-1,0,1,2,3,0,5, 1,7,8, 1,10,11, 0,13,14, 0,16,17];
export class Horse{
  constructor(id){this.root=new THREE.Group();this.body=new THREE.Group();this.root.add(this.body);const s=HORSES.find(h=>h.id===id)||HORSES[0];this.skin=s;const J=META.horse.j,m=(p,k)=>new V3(p[0]*k,p[1],p[2]);const pos=this.bp=[new V3(0,1.25,-.1),new V3(0,1.25,.35),new V3(0,1.40,.66),new V3(0,1.62,.90),new V3(0,1.93,1.14),new V3(0,1.40,-.84),new V3(0,1.12,-.97)];for(const k of [-1,1])pos.push(new V3(k*.15,1.06,.555),m(J.kn,k),m(J.ft,k));for(const k of [-1,1])pos.push(new V3(k*.15,1.16,-.48),m(J.st,k),m(J.hk,k));
    this.bones=pos.map((p,i)=>{const b=new THREE.Bone();b.position.copy(p);if(HP[i]>=0)b.position.sub(pos[HP[i]]);return b;});this.bones.forEach((b,i)=>{if(HP[i]>=0)this.bones[HP[i]].add(b);});this.mat=vmat({...s,env:1.1,dirt:.5});this.mesh=new THREE.SkinnedMesh(geo('horse','h'),this.mat);this.low=new THREE.SkinnedMesh(geo('horse','l'),this.mat);this.mesh.add(this.bones[0]);this.bones[0].updateMatrixWorld(true);this.sk=new THREE.Skeleton(this.bones);for(const q of [this.mesh,this.low]){q.bind(this.sk,new THREE.Matrix4());q.castShadow=q.receiveShadow=true;q.frustumCulled=false;this.body.add(q);}this.low.visible=false;this.ph=Math.random();this.sp=0;this.t=Math.random()*9;this.gal=0;this.rear=0;this.bob=0;}
  lod(d){const l=d>42;this.low.visible=l;this.mesh.visible=!l;}
  /* s: {v speed, turn, air, graze} */
  update(dt,s){this.t+=dt;const k=1-Math.exp(-dt*6);this.sp=lerp(this.sp,s.v,1-Math.exp(-dt*9));const v=Math.abs(this.sp);const mov=clamp(v/1.2,0,1),tr=clamp((v-2.4)/2,0,1)*(1-clamp((v-7)/3,0,1)),ga=clamp((v-7)/3,0,1);this.gal=ga;const stride=lerp(lerp(1.7,2.7,clamp((v-2)/3,0,1)),5.4,ga);this.ph=(this.ph+dt*v/stride*(this.sp<0?-1:1)+1)%1;const ph=this.ph,B=this.bones,S=Math.sin,T=6.283;this.gz=lerp(this.gz||0,s.graze?1:0,1-Math.exp(-dt*1.5));this.tn=lerp(this.tn||0,s.turn||0,k);
    /* when each hoof lands: walk is a four-beat, trot is diagonal pairs, gallop gathers and stretches */
    const off=(w,t,g)=>{const a=tr>.5?t:w;return ga>.5?g:a;};const O=[off(.25,.5,.62),off(.75,0,.74),off(0,0,.10),off(.5,.5,.22)];
    this.bob=mov*(S(ph*T*2)*lerp(.012,.045,tr)*(1-ga)+S(ph*T+.9)*.085*ga);this.pitch=ga*S(ph*T+2.6)*.075+(s.pitch||0);this.body.position.y=this.bob+S(this.t*1.3)*.004;this.body.rotation.set(-this.pitch,0,-this.tn*.10*clamp(v/8,0,1));
    B[1].rotation.x=ga*S(ph*T+2.2)*.05;B[1].rotation.y=this.tn*.10;const nod=mov*(S(ph*T*2+1.)*.045*(1-ga)+S(ph*T+3.4)*.13*ga)+S(this.t*.7)*.02*(1-mov);B[2].rotation.set(nod+ga*.26+this.gz*.80+this.pitch*.6,this.tn*.25+S(this.t*.31)*.08*(1-mov),0);B[3].rotation.set(nod*.5+ga*.14+this.gz*.55,this.tn*.25+S(this.t*.31+.5)*.10*(1-mov),0);B[4].rotation.set(-nod*.8-ga*.24-this.gz*.25+S(this.t*.9)*.03*(1-mov),this.tn*.12,0);
    B[5].rotation.set(-.10-ga*.75-tr*.25+S(ph*T)*.06*mov,0,S(this.t*1.1)*.10*(1-mov)+S(ph*T*2)*.05*mov);B[6].rotation.set(-.05+ga*.45+S(this.t*1.4)*.05,0,S(this.t*1.1-.8)*.18);
    const amp=lerp(lerp(.30,.42,clamp((v-2)/3,0,1)),.78,ga)*mov,duty=lerp(.60,.34,clamp(v/9,0,1));
    for(let i=0;i<4;i++){const fr=i<2,b=(fr?7+i*3:13+(i-2)*3);let p=(ph+O[i])%1,a,l;if(p<duty){const u=p/duty;a=lerp(1,-1,u);l=0;}else{const u=(p-duty)/(1-duty);a=-Math.cos(u*Math.PI);l=S(u*Math.PI);}
      if(s.air){a=fr?.7:-.7;l=.55;}const lf=l*mov*lerp(.75,1.25,ga);if(s.air){B[b].rotation.x=fr?-.75:.55;B[b+1].rotation.x=fr?1.35:-.35;B[b+2].rotation.x=fr?.5:.5;continue;}
      if(fr){B[b].rotation.x=-a*amp*.95-lf*.38;B[b+1].rotation.x=lf*1.25;B[b+2].rotation.x=lf*.75-(l===0?a*.18*mov:0);}else{B[b].rotation.x=-a*amp*.72-lf*.30;B[b+1].rotation.x=-a*amp*.12+lf*.85;B[b+2].rotation.x=-lf*.95+a*amp*.25;}}}
  seat(o){/* where the rider's hips go */return o.set(0,.75,.06);}
  dispose(){this.mat.dispose();this.sk.dispose();if(this.root.parent)this.root.parent.remove(this.root);}}

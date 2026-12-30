// Wrestlers: the sculpted parts, their looks, and a skeleton that can be posed freely
import * as THREE from 'three';
import {V3,clamp,lerp} from './util.js';
import {SKIN,HAIRC,HAIRS} from './defs.js';
const Q=THREE.Quaternion;let META=null,BUF=null;
export async function loadModels(){const [m,b]=await Promise.all([fetch('data/models.json').then(r=>r.json()),fetch('data/models.bin').then(r=>r.arrayBuffer())]);META=m;BUF=b;}
const col=h=>new THREE.Color(h);
/* One material for every part: skin, singlet, shoes, headgear, hair and cloth are worked out per pixel */
const NOISE=`float h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`;

export function vmat(){const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,metalness:1,envMapIntensity:1});
  const u=m.userData.u={uSk:{value:col('#ffffff')},uHr:{value:col('#2a1c12')},uA:{value:col('#17479e')},uB:{value:col('#f2f2f2')},uSh:{value:col('#111111')},uGe:{value:col('#111111')},uDs:{value:0},uBk:{value:0},uBe:{value:0},uSw:{value:0},uRim:{value:0}};
  m.onBeforeCompile=q=>{Object.assign(q.uniforms,u);
    q.vertexShader=q.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 rme;varying vec3 vRme;varying vec3 vOb;uniform float uBk,uBe;').replace('#include <begin_vertex>',`#include <begin_vertex>
      vRme=rme;vOb=position;{vec3 p=position;float to=smoothstep(.16,.45,p.y)*(1.-smoothstep(1.30,1.50,p.y))*(1.-smoothstep(.42,.52,abs(p.x))),be=exp(-pow((p.y-1.08)/.13,2.))*(1.-smoothstep(.17,.24,abs(p.x)));transformed+=normal*(uBk*to*(.65+.35*smoothstep(.6,1.,p.y))+uBe*be*(p.z>0.?1.:.55));float kk=rme.z*255.;if(kk>125.&&kk<155.&&p.y>.66&&p.y<1.27&&abs(p.x)<(p.y>1.02?.215:.30))transformed-=normal*.010*smoothstep(.67,.71,p.y)*(1.-smoothstep(1.22,1.27,p.y));if(kk>236.&&kk<244.)transformed+=normal*(.0015+.34*max(uBk,0.));}`);
    q.fragmentShader=q.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vRme;varying vec3 vOb;uniform vec3 uSk,uHr,uA,uB,uSh,uGe;uniform float uDs,uSw,uRim;float gR,gB=0.,gK;\n'+NOISE)
    .replace('#include <color_fragment>',`#include <color_fragment>
      gR=vRme.x;float k=vRme.z*255.;gK=k;vec3 p=vOb;float far=1.-smoothstep(5.,18.,length(vViewPosition));
      if(k>85.&&k<120.){float w=n3(p*420.);diffuseColor.rgb*=.84+.34*w*far;gB=w*far*.8;}
      else if(k>227.&&k<233.){float sx=abs(p.x)<.2?p.x:(length(p.xy-vec2(sign(p.x)*.19,1.43))*.9+.2);float w=n3(p*420.),st=smoothstep(-.12,.12,sin(sx*114.+1.57));diffuseColor.rgb=mix(vec3(.012),vec3(.72),st)*(.86+.28*w*far);gB=w*far*.7;}
      else if(k>125.&&k<155.){float w=n3(p*620.),b=n3(p*46.),v=n3(p*13.);diffuseColor.rgb*=uSk*(.92+.12*b+.08*(w-.5)*far);diffuseColor.r*=1.+.06*v;gB=w*far*.22;gR*=.86+.3*b;float sw=smoothstep(.45,.9,n3(p*34.)*.6+n3(p*9.)*.5)*uSw;gR=mix(gR,.20,sw*.75);}
      else if(k>160.&&k<185.){float w=n3(p*vec3(520.,60.,520.));diffuseColor.rgb*=uHr*(.55+.95*w);gB=w*far;}
      else if(k>236.&&k<244.){float an=atan(p.x,p.z),s=0.,ax=abs(p.x);if(uDs<.5)s=0.;else if(uDs<1.5)s=smoothstep(.0,.004,ax-(.128-.05*smoothstep(1.12,1.0,p.y)+.05*smoothstep(1.2,1.34,p.y)));else if(uDs<2.5)s=smoothstep(.0,.003,.045-abs(p.y-1.19-.12*p.x))+smoothstep(.0,.003,.010-abs(p.y-1.125-.12*p.x));else if(uDs<3.5)s=step(.5,n3(p*vec3(16.,9.,16.))*.55+n3(p*42.)*.2+(1.12-p.y)*1.1);else if(uDs<4.5)s=smoothstep(0.,.003,p.x*.9+(p.y-1.12)*.55);else s=smoothstep(-.12,.16,1.06-p.y);
        diffuseColor.rgb=mix(uA,uB,clamp(s,0.,1.))*.80;float w=n3(p*vec3(700.,260.,700.));diffuseColor.rgb*=.90+.16*w*far;gB=w*far*.25;}
      else if(k>245.&&k<251.){float w=n3(p*260.);diffuseColor.rgb=uSh*(.78+.4*w)*(.55+.9*vColor.r);gB=w*far*.6;}
      else if(k>251.5){diffuseColor.rgb=uGe*(.85+.2*n3(p*60.));}`)
    .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      if(gB>0.){vec3 dx=dFdx(vViewPosition),dy=dFdy(vViewPosition);float hx=dFdx(gB),hy=dFdy(gB);vec3 r1=cross(dy,normal),r2=cross(normal,dx);float dt=dot(dx,r1);normal=normalize(abs(dt)*normal-sign(dt)*(hx*r1+hy*r2)*.0011);}`)
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(gR,.05,1.);').replace('#include <metalnessmap_fragment>','float metalnessFactor=vRme.y;')
    .replace('#include <emissivemap_fragment>','if(gK>125.&&gK<155.)totalEmissiveRadiance+=diffuseColor.rgb*vec3(.06,.016,.009);if(uRim>0.)totalEmissiveRadiance+=diffuseColor.rgb*uRim*pow(1.-abs(dot(normalize(vNormal),normalize(vViewPosition))),3.);');};
  m.customProgramCacheKey=()=>'mat1';return m;}
const GEO=new Map();
export function geo(id,lod='h'){const k=id+lod;if(GEO.has(k))return GEO.get(k);const m=META[id][lod],g=new THREE.BufferGeometry(),n=m.nv,P=new Int16Array(BUF,m.p,n*3),p=new Float32Array(n*3);for(let i=0;i<n*3;i++)p[i]=P[i]/12000;g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('normal',new THREE.BufferAttribute(new Int8Array(BUF,m.n,n*3).map(v=>-v),3,true));
  const C=new Uint8Array(BUF,m.c,n*3),c=new Float32Array(n*3),t=new THREE.Color();for(let i=0;i<n;i++){t.setRGB(C[i*3]/255,C[i*3+1]/255,C[i*3+2]/255,THREE.SRGBColorSpace);c[i*3]=t.r;c[i*3+1]=t.g;c[i*3+2]=t.b;}g.setAttribute('color',new THREE.BufferAttribute(c,3));g.setAttribute('rme',new THREE.BufferAttribute(new Uint8Array(BUF,m.m,n*3).slice(),3,true));
  const IX=new Uint16Array(BUF,m.i,m.nf*3).slice();for(let i=0;i<IX.length;i+=3){const t=IX[i];IX[i]=IX[i+1];IX[i+1]=t;}g.setIndex(new THREE.BufferAttribute(IX,1));
  g.setAttribute('skinIndex',new THREE.BufferAttribute(new Uint8Array(BUF,m.si,n*4).slice(),4));g.setAttribute('skinWeight',new THREE.BufferAttribute(new Uint8Array(BUF,m.sw,n*4).slice(),4,true));
  g.boundingSphere=new THREE.Sphere(new V3(0,1,0),2);GEO.set(k,g);return g;}
/* ---------- skeleton ----------
   0 hips, 1-2 spine, 3 head, 4-6 right arm, 7-9 left arm, 10-12 right leg, 13-15 left leg. The model faces +z and its left is +x. */
const PAR=[-1,0,1,2,2,4,5,2,7,8,0,10,11,0,13,14],D=Math.PI/180;
const t1=new V3(),t2=new V3(),t3=new V3(),t4=new V3(),t5=new V3(),q1=new Q(),q2=new Q(),q3=new Q(),qi=new Q(),EU=new THREE.Euler(0,0,0,'YXZ');
/** a pose already worked out in the world: what gets blended from one move to the next */
export class Res{constructor(){this.h=new V3();this.q=[new Q(),new Q(),new Q(),new Q()];this.t=[0,1,2,3].map(()=>new V3());this.p=[0,1,2,3].map(()=>new V3());this.f=[0,0];}/* t,p: right hand, left hand, right foot, left foot. q: hips, spine, chest, head (each relative to the one before, hips in the world) */
  copy(o){this.h.copy(o.h);for(let i=0;i<4;i++){this.q[i].copy(o.q[i]);this.t[i].copy(o.t[i]);this.p[i].copy(o.p[i]);}return this;}
  mix(a,b,k){this.h.lerpVectors(a.h,b.h,k);for(let i=0;i<4;i++){this.q[i].slerpQuaternions(a.q[i],b.q[i],k);this.t[i].lerpVectors(a.t[i],b.t[i],k);this.p[i].lerpVectors(a.p[i],b.p[i],k);}return this;}}
const RAD=[.115,.11,.115,.10,.06,.045,.035,.06,.045,.035,.09,.055,.055,.09,.055,.055];
export class Wrestler{
  constructor(look,opt={}){this.root=new THREE.Group();this.opt=opt;const J=this.J=META.j,mir=a=>[-a[0],a[1],a[2]];
    const pos=this.bp=[[0,.95,0],[0,1.08,0],[0,1.24,0],[0,J.N-.02,-.015],mir(J.S),mir(J.E),mir(J.W),J.S,J.E,J.W,mir([.092,.91,0]),mir(J.K),mir(J.A),[.092,.91,0],J.K,J.A].map(a=>new V3(...a));
    this.bones=pos.map((p,i)=>{const b=new THREE.Bone();b.position.copy(PAR[i]<0?p:t1.copy(p).sub(pos[PAR[i]]));return b;});this.bones.forEach((b,i)=>{if(PAR[i]>=0)this.bones[PAR[i]].add(b);});this.off=this.bones.map(b=>b.position.clone());
    this.root.add(this.bones[0]);this.root.updateMatrixWorld(true);this.sk=new THREE.Skeleton(this.bones);this.mat=vmat();this.parts={};
    this.d={ua:pos[8].clone().sub(pos[7]),fa:pos[9].clone().sub(pos[8]),th:pos[14].clone().sub(pos[13]),sh:pos[15].clone().sub(pos[14])};this.L={ua:this.d.ua.length(),fa:this.d.fa.length(),th:this.d.th.length(),sh:this.d.sh.length()};this.mq=pos.map(()=>new Q());this.mp=pos.map(()=>new V3());this.s=1;this.res=new Res();this.from=new Res();this.setLook(look);}
  part(n,id){const o=this.parts[n];if(o){this.root.remove(o);delete this.parts[n];}if(!id)return;const m=new THREE.SkinnedMesh(geo(id,'h'),this.mat);m.pid=id;m.bind(this.sk,new THREE.Matrix4());m.frustumCulled=false;m.castShadow=m.receiveShadow=true;this.parts[n]=m;this.root.add(m);}
  setLook(l){this.look=l;const u=this.mat.userData.u,ref=l.ref;const set=(n,id)=>{const o=this.parts[n];if(o&&o.pid===id)return;if(o){this.root.remove(o);delete this.parts[n];}if(id)this.part(n,id);};
    set('body',ref?null:'body');set('ref',ref?'ref':null);if(ref)set('hands',null);set('sing',ref?null:'sing');set('shoe','shoe');set('head','head'+(l.face||0));set('hair',HAIRS[l.hair||0].id);set('gear',l.gear&&!ref?'gear':null);
    u.uSk.value.set(SKIN[l.skin||0].c);u.uHr.value.set(HAIRC[l.hairc||0].c);u.uA.value.set(l.c1||'#17479e');u.uB.value.set(l.c2||'#f2f2f2');u.uDs.value=l.ds||0;u.uSh.value.set(l.shoe||'#15161a');u.uGe.value.set(l.gearc||l.c1||'#111');
    u.uBk.value=[-.006,.002,.011,.020][l.body===undefined?1:l.body];u.uBe.value=[0,0,.004,.055][l.body===undefined?1:l.body];this.s=(l.h||1);this.hs=l.kid?1+l.kid*.22:1;if(l.kid)u.uBk.value-=.006*l.kid;this.bones[3].scale.setScalar(this.hs*(l.kid?1:1));}
  dispose(){this.mat.dispose();this.sk.dispose();}
  set(i,q){const p=PAR[i];this.mq[i].copy(q);if(p<0)this.bones[i].quaternion.copy(q);else this.bones[i].quaternion.copy(qi.copy(this.mq[p]).invert().multiply(q));}
  fk(i){const p=PAR[i];this.mp[i].copy(this.off[i]).multiplyScalar(this.s);if(p>=0)this.mp[i].applyQuaternion(this.mq[p]).add(this.mp[p]);return this.mp[i];}
  limb(i,side,A,B,LA,LB,target,pole,foot){const S=this.fk(i);LA*=this.s;LB*=this.s;t1.copy(target).sub(S);let L=t1.length();const mx=(LA+LB)*.996;if(L>mx){t1.multiplyScalar(mx/L);L=mx;}const dir=t2.copy(t1).divideScalar(L||1),a=clamp((LA*LA+L*L-LB*LB)/(2*LA*L),-1,1);t3.copy(pole).addScaledVector(dir,-pole.dot(dir));if(t3.lengthSq()<1e-6)t3.set(0,0,1);t3.normalize();
    t4.copy(dir).multiplyScalar(a*LA).addScaledVector(t3,Math.sqrt(1-a*a)*LA);
    /* turn the limb with its bend, so knees and elbows hinge the right way */
    frame(q1,A,side,t2.copy(t4).normalize(),t3,foot);this.set(i,q1);this.fk(i+1);frame(q2,B,side,t2.copy(t1).sub(t4).normalize(),t3,foot);this.set(i+1,q2);this.fk(i+2);
    if(foot){const down=clamp(-t2.copy(t1).sub(t4).normalize().y,0,1),lo=target.y<.14*this.s;/* flat on the mat when the shin stands up, pointed when it lies down */const fw=t5.set(0,0,1).applyQuaternion(q2);if(lo&&down>.45){fw.y=0;fw.normalize();q3.setFromUnitVectors(ZZ,fw);qi.copy(q2).slerp(q3,clamp((down-.45)*4,0,1));q3.copy(qi);}else q3.copy(q2).multiply(qi.setFromAxisAngle(XX,lerp(1.0,.25,down)));this.set(i+2,q3);}else this.set(i+2,q2);}
  /** hips, spine and head */
  torso(r){this.bones[0].position.copy(r.h).divideScalar(this.s);this.mp[0].copy(r.h);this.set(0,r.q[0]);this.fk(1);this.set(1,q3.copy(this.mq[0]).multiply(r.q[1]));this.fk(2);this.set(2,q3.copy(this.mq[1]).multiply(r.q[2]));this.fk(3);this.set(3,q3.copy(this.mq[2]).multiply(r.q[3]));this.root.scale.setScalar(this.s);}
  legs(r){this.limb(10,-1,this.d.th,this.d.sh,this.L.th,this.L.sh,r.t[2],r.p[2],true);this.limb(13,1,this.d.th,this.d.sh,this.L.th,this.L.sh,r.t[3],r.p[3],true);}
  arms(r){this.limb(4,-1,this.d.ua,this.d.fa,this.L.ua,this.L.fa,r.t[0],r.p[0]);this.limb(7,1,this.d.ua,this.d.fa,this.L.ua,this.L.fa,r.t[1],r.p[1]);}
  /** how far the body sinks into the mat */
  sink(n=16){let m=0;for(let i=0;i<n;i++){const r=RAD[i]*this.s,y=this.mp[i].y-r;if(y<m)m=y;}t1.set(0,.15*this.s,0).applyQuaternion(this.mq[3]).add(this.mp[3]);return Math.min(m,t1.y-.10*this.s);}
}
const XX=new V3(1,0,0),ZZ=new V3(0,0,1),fa=new V3(),fb=new V3(),fc=new V3(),M1=new THREE.Matrix4(),M2=new THREE.Matrix4(),q5=new Q();
function frame(out,rest,side,dir,pole,foot){/* rotation taking the resting limb direction to dir, with its front toward the bend */
  fa.copy(rest);if(side<0)fa.x*=-1;fa.normalize();fb.set(0,0,foot?1:-1);basis(M1,fa,fb);fc.copy(pole);basis(M2,dir,fc);out.setFromRotationMatrix(M2.multiply(M1.transpose()));}
const bx=new V3(),by=new V3(),bz=new V3();
function basis(m,y,z){by.copy(y);bz.copy(z).addScaledVector(by,-z.dot(by));if(bz.lengthSq()<1e-7)bz.set(1,0,0).addScaledVector(by,-by.x);bz.normalize();bx.crossVectors(by,bz);m.makeBasis(bx,by,bz);}
export const eul=(a,q)=>q.setFromEuler(EU.set((a[0]||0)*D,(a[1]||0)*D,(a[2]||0)*D,'YXZ'));

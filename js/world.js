// The Neon Coast island: ground, buildings, props, sky, water and collision
import * as THREE from 'three';
import {WD} from './worlddata.js';
export const V3=THREE.Vector3;
export const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t;
export function rng(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
export function unb64(s){const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u.buffer;}
const HG=new Int16Array(unb64(WD.h)),SDG=new Int8Array(unb64(WD.sd)),MTG=new Uint8Array(unb64(WD.mt)),NX=WD.nx,NY=WD.ny;
export const BASE=6;
/* ---------- heights ---------- */
export function terrain(x,z){let u=(x+2000)/8,v=(z+1500)/8;if(u<0||v<0||u>=NX-1||v>=NY-1)return -20;const i=u|0,j=v|0;u-=i;v-=j;const k=j*NX+i,a=HG[k]/50,b=HG[k+1]/50,c=HG[k+NX]/50,d=HG[k+NX+1]/50;
  return u+v<1?a+(b-a)*u+(c-a)*v:d+(c-d)*(1-u)+(b-d)*(1-v);}
export const shore=(x,z)=>{const i=clamp(Math.round((x+2000)/8),0,NX-1),j=clamp(Math.round((z+1500)/8),0,NY-1);return SDG[j*NX+i]*4;};
export const mountain=(x,z)=>{const i=clamp(Math.round((x+2000)/8),0,NX-1),j=clamp(Math.round((z+1500)/8),0,NY-1);return MTG[j*NX+i]/255;};
/* ---------- collision ---------- */
const CELL=16,GRID=new Map();export const BOXES=[];
const key=(i,j)=>(i+512)*1024+(j+512);
export function addBox(x0,x1,y0,y1,z0,z1,o){const b={x0,x1,y0,y1,z0,z1,...o,id:BOXES.length,q:0};BOXES.push(b);
  for(let i=Math.floor(x0/CELL);i<=Math.floor(x1/CELL);i++)for(let j=Math.floor(z0/CELL);j<=Math.floor(z1/CELL);j++){const k=key(i,j);let c=GRID.get(k);if(!c)GRID.set(k,c=[]);c.push(b);}return b;}
let QID=0;
export function near(x,z,r,out){out.length=0;QID++;for(let i=Math.floor((x-r)/CELL);i<=Math.floor((x+r)/CELL);i++)for(let j=Math.floor((z-r)/CELL);j<=Math.floor((z+r)/CELL);j++){const c=GRID.get(key(i,j));if(c)for(const b of c)if(b.q!==QID&&!b.off){b.q=QID;out.push(b);}}return out;}
const BR={a:new V3(WD.bridge[0][0],0,-WD.bridge[0][1]),b:new V3(WD.bridge[1][0],0,-WD.bridge[1][1])};BR.d=BR.b.clone().sub(BR.a);BR.L=BR.d.length();BR.d.divideScalar(BR.L);
export const bridgeY=t=>6+20*Math.pow(Math.max(0,Math.sin(Math.PI*t)),.8);
function bridgeAt(x,z){const dx=x-BR.a.x,dz=z-BR.a.z,t=(dx*BR.d.x+dz*BR.d.z)/BR.L;if(t<0||t>1)return null;return Math.abs(-dx*BR.d.z+dz*BR.d.x)<12?bridgeY(t):null;}
export function ground(x,z,y=1e9){let h=terrain(x,z);const b=bridgeAt(x,z);if(b!==null&&b<=y+1.2&&b>h)h=b;return h;}
const tmp=[];
/** top of whatever is under a point, not higher than y+step */
export function floorAt(x,z,y,step=.55,r=.28){let h=ground(x,z,y);near(x,z,r,tmp);for(const b of tmp)if(x>b.x0-r&&x<b.x1+r&&z>b.z0-r&&z<b.z1+r&&b.y1<=y+step&&b.y1>h)h=b.y1;return h;}
/** push a standing cylinder out of walls */
export function collide(p,r,h,step=.55){let hit=false;near(p.x,p.z,r+.5,tmp);for(let k=0;k<2;k++)for(const b of tmp){if(b.y1<=p.y+step||b.y0>=p.y+h)continue;const cx=clamp(p.x,b.x0,b.x1),cz=clamp(p.z,b.z0,b.z1);let dx=p.x-cx,dz=p.z-cz,d=dx*dx+dz*dz;if(d>=r*r)continue;hit=true;
    if(d>1e-8){d=Math.sqrt(d);const m=(r-d)/d;p.x+=dx*m;p.z+=dz*m;}else{const a=p.x-b.x0,c=b.x1-p.x,e=p.z-b.z0,f=b.z1-p.z,m=Math.min(a,c,e,f);if(m===a)p.x=b.x0-r;else if(m===c)p.x=b.x1+r;else if(m===e)p.z=b.z0-r;else p.z=b.z1+r;}}return hit;}
export function ceilAt(x,z,y,r=.25){let c=1e9;near(x,z,r,tmp);for(const b of tmp)if(x>b.x0-r&&x<b.x1+r&&z>b.z0-r&&z<b.z1+r&&b.y0>=y&&b.y0<c)c=b.y0;return c;}
const RN=new V3();
/** ray against boxes and ground; returns distance (max if clear); RAYN holds the normal */
export const RAYN=RN;
export function ray(o,d,max,noGround){let best=max;RN.set(0,1,0);QID++;const q=QID;let i=Math.floor(o.x/CELL),j=Math.floor(o.z/CELL);const si=d.x>0?1:-1,sj=d.z>0?1:-1,tx=Math.abs(d.x)<1e-9?1e9:CELL/Math.abs(d.x),tz=Math.abs(d.z)<1e-9?1e9:CELL/Math.abs(d.z);
  let mx=Math.abs(d.x)<1e-9?1e9:((d.x>0?(i+1)*CELL:i*CELL)-o.x)/d.x,mz=Math.abs(d.z)<1e-9?1e9:((d.z>0?(j+1)*CELL:j*CELL)-o.z)/d.z,t=0;const ix=1/(d.x||1e-9),iy=1/(d.y||1e-9),iz=1/(d.z||1e-9);
  while(t<best){const c=GRID.get(key(i,j));if(c)for(const b of c){if(b.q===q||b.off)continue;b.q=q;const a0=(b.x0-o.x)*ix,a1=(b.x1-o.x)*ix,b0=(b.y0-o.y)*iy,b1=(b.y1-o.y)*iy,c0=(b.z0-o.z)*iz,c1=(b.z1-o.z)*iz;
      const nx=Math.min(a0,a1),ny=Math.min(b0,b1),nz=Math.min(c0,c1),n=Math.max(nx,ny,nz),f=Math.min(Math.max(a0,a1),Math.max(b0,b1),Math.max(c0,c1));if(n<=f&&f>0&&n>0&&n<best){best=n;n===nx?RN.set(-si,0,0):n===ny?RN.set(0,d.y>0?-1:1,0):RN.set(0,0,-sj);}}
    if(mx<mz){t=mx;mx+=tx;i+=si;}else{t=mz;mz+=tz;j+=sj;}}
  if(!noGround&&(d.y<.3||o.y<120)){let s=0,st=2;const lim=best;while(s<lim){s=Math.min(lim,s+st);const y=o.y+d.y*s;if(y<ground(o.x+d.x*s,o.z+d.z*s,y+.8)){let a=s-st,b=s;for(let k=0;k<7;k++){const m=(a+b)/2,yy=o.y+d.y*m;yy<ground(o.x+d.x*m,o.z+d.z*m,yy+.8)?b=m:a=m;}if(b<best){best=b;RN.set(0,1,0);}break;}st=Math.min(9,st*1.12);if(y>450&&d.y>0)break;}}
  return best;}
const _a=new V3(),_d=new V3();
export function los(ax,ay,az,bx,by,bz){_a.set(ax,ay,az);_d.set(bx-ax,by-ay,bz-az);const L=_d.length();if(L<.01)return true;_d.divideScalar(L);return ray(_a,_d,L)>=L-.05;}
/* ---------- roads, for driving and walking AI ---------- */
export const ROADX=[],ROADZ=[];for(let x=-1900;x<1900;x+=112)ROADX.push(x);for(let y=-1400;y<1400;y+=84)ROADZ.push(-y);
export const PLACES=[['Downtown',240,-40],['Mount Rook',-880,-440],['Skyway Airport',770,-760],['Iron Port',1300,-20],['Palm Heights',-560,470],['Gold Bay Marina',430,700],['Villa Key',1430,950],['Starlight Pier',-60,960],['North Shore',60,-900],['West Point',-1500,100]];
export const inAirport=(x,z)=>x>300&&x<1240&&z>-900&&z<-650,inPort=(x,z)=>x>1120&&x<1560&&z>-330&&z<260;
export const urban=(x,z)=>shore(x,z)>62&&mountain(x,z)<.12&&!inAirport(x,z)&&!inPort(x,z);
/* ---------- geometry batch ---------- */
export class Batch{constructor(){this.p=[];this.n=[];this.u=[];this.c=[];this.i=[];}
  quad(a,b,c,d,col,uv){const k=this.p.length/3;const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=d[0]-a[0],vy=d[1]-a[1],vz=d[2]-a[2];let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;
    this.p.push(...a,...b,...c,...d);for(let q=0;q<4;q++){this.n.push(nx,ny,nz);this.c.push(col.r,col.g,col.b);}if(uv)this.u.push(...uv);else this.u.push(0,0,1,0,1,1,0,1);this.i.push(k,k+1,k+2,k,k+2,k+3);}
  tri(a,b,c,col){this.quad(a,b,c,c,col);this.i.length-=3;}
  box(x0,x1,y0,y1,z0,z1,col,bottom){const q=(a,b,c,d,s)=>this.quad(a,b,c,d,col,s);const X=(x1-x0)/3,Y=(y1-y0)/3,Z=(z1-z0)/3;
    q([x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],[0,0,X,0,X,Y,0,Y]);q([x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0],[0,0,X,0,X,Y,0,Y]);q([x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[0,0,Z,0,Z,Y,0,Y]);q([x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],[0,0,Z,0,Z,Y,0,Y]);q([x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0],[0,0,X,0,X,Z,0,Z]);if(bottom)q([x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1]);}
  rbox(cx,cz,w,d,y0,y1,a,col){const c=Math.cos(a),s=-Math.sin(a),P=(u,v,y)=>[cx+u*c-v*s,y,cz+u*s+v*c],h=w/2,k=d/2;const q=(A,B,C,D)=>this.quad(A,B,C,D,col);q(P(-h,k,y0),P(h,k,y0),P(h,k,y1),P(-h,k,y1));q(P(h,-k,y0),P(-h,-k,y0),P(-h,-k,y1),P(h,-k,y1));q(P(h,k,y0),P(h,-k,y0),P(h,-k,y1),P(h,k,y1));q(P(-h,-k,y0),P(-h,k,y0),P(-h,k,y1),P(-h,-k,y1));q(P(-h,k,y1),P(h,k,y1),P(h,-k,y1),P(-h,-k,y1));}
  geo(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(this.u,2));g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));g.setIndex(this.i.length&&this.p.length/3>65535?new THREE.Uint32BufferAttribute(this.i,1):this.i);return g;}}
const col=h=>new THREE.Color(typeof h==='string'?'#'+h:h);
/* ---------- look ---------- */
export const TIMES={
  gold:{sky:'sky_gold',az:2.45,el:.42,sun:0xffd9a8,si:4.6,fog:0xe0bb9c,fd:.00042,env:1.15,lit:.35,exp:1.05,wet:.0,water:1,hemi:1.0},
  night:{sky:'sky_night',az:.6,el:.75,sun:0x8fa4ff,si:.95,fog:0x40234c,fd:.0010,env:1.7,lit:2.6,exp:1.35,wet:1,water:.45,hemi:1.7},
  storm:{sky:'sky_storm',az:-1.2,el:.8,sun:0xdfe8ee,si:2.0,fog:0x9aa4ab,fd:.0011,env:1.0,lit:.8,exp:1.0,wet:.8,water:.8,hemi:1.3}};
const U={uT:{value:0},uWet:{value:0},uDet:{value:null},uMask:{value:null},uWN:{value:null},uSky:{value:null}};
const CHUNK=400,CHUNKS=new Map();
function chunk(x,z){const k=Math.floor(x/CHUNK)+','+Math.floor(z/CHUNK);let c=CHUNKS.get(k);if(!c)CHUNKS.set(k,c={x:(Math.floor(x/CHUNK)+.5)*CHUNK,z:(Math.floor(z/CHUNK)+.5)*CHUNK,b:{},t:[],p:[],small:[]});return c;}
const bat=(c,n)=>c.b[n]||(c.b[n]=new Batch());
export const LOOT=[],PARK=[],LAMPS=[],INDOOR=[];
export async function buildWorld(scene,renderer,step,Q){
  const TL=new THREE.TextureLoader(),ani=Math.min(8,renderer.capabilities.getMaxAnisotropy());
  const tex=async(n,srgb,rep)=>{const t=await TL.loadAsync('tex/'+n);t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;if(rep)t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=ani;return t;};
  step(.08,'Loading the island');
  const [g00,g01,g10,g11,mask,det,wN,wC,shop,shopE,leaf,frond]=await Promise.all([tex('ground00.jpg',1),tex('ground01.jpg',1),tex('ground10.jpg',1),tex('ground11.jpg',1),tex('mask.png'),tex('detail.jpg',0,1),tex('waterN.jpg',0,1),tex('water.jpg',1),tex('shop.jpg',1,1),tex('shopE.jpg',1,1),tex('leaf.png',1),tex('frond.png',1)]);
  U.uDet.value=det;U.uMask.value=mask;U.uWN.value=wN;step(.25,'Building Downtown');
  const F=await Promise.all([0,1,2,3,4,5].map(k=>Promise.all([tex(`f${k}.jpg`,1,1),tex(`n${k}.jpg`,0,1),tex(`r${k}.jpg`,0,1),tex(`e${k}.jpg`,1,1)])));
  step(.4,'Building Downtown');const lit=[];
  const W=(m,fn)=>{m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW;varying vec3 vWN;').replace('#include <fog_vertex>','#include <fog_vertex>\nvec4 wq=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwq=instanceMatrix*wq;\n#endif\nvW=(modelMatrix*wq).xyz;vWN=normalize(mat3(modelMatrix)*objectNormal);');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vW;varying vec3 vWN;uniform float uT,uWet;uniform sampler2D uDet,uMask,uWN;');fn(s);};return m;};
  /* ground */
  const gm=t=>W(new THREE.MeshStandardMaterial({map:t,roughness:.95}),s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    float dist=length(vW-cameraPosition),nf=1.-smoothstep(60.,260.,dist);vec2 P=vec2(vW.x,-vW.z);float rg=.95;
    float d1=texture2D(uDet,P*.42).r,d2=texture2D(uDet,P*.057).r,dd=mix(1.,.55+.9*d1,nf)*(.72+.56*d2);
    vec2 muv=vec2((P.x+2000.)/4000.,(P.y+1500.)/3000.);float mk=smoothstep(.45,.6,texture2D(uMask,muv).r);
    vec2 g=vec2(P.x+1900.,P.y+1400.)/vec2(112.,84.),id=floor(g+.5);vec2 q=(g-id)*vec2(112.,84.);
    float hx=mod(id.x,4.)<.5?11.:7.5,hy=mod(id.y,5.)<.5?11.:7.5;vec2 a=abs(q);float aa=max(fwidth(P.x),fwidth(P.y))*.75+.015;
    float rx=1.-smoothstep(hx-aa,hx+aa,a.x),ry=1.-smoothstep(hy-aa,hy+aa,a.y),rd=max(rx,ry),sw=max(1.-smoothstep(hx+3.5-aa,hx+3.5+aa,a.x),1.-smoothstep(hy+3.5-aa,hy+3.5+aa,a.y));
    vec3 C=diffuseColor.rgb;vec3 side=vec3(.34,.325,.30);vec2 tl=abs(fract(P/1.75)-.5);side*=mix(1.,.8,nf*smoothstep(.47,.49,max(tl.x,tl.y)));
    vec3 road=vec3(.062,.064,.07);float crack=texture2D(uDet,P*.013+.3).r;road*=.7+.6*crack;
    float inX=rx*(1.-ry),inY=ry*(1.-rx);float line=0.,yel=0.;
    #define LN(v,c,w) (1.-smoothstep(w,w+aa,abs((v)-(c))))
    float ds=smoothstep(4.4,4.4+aa,mod(P.y,9.)),dt=smoothstep(4.4,4.4+aa,mod(P.x,9.));float sx=step(hy+5.,a.y),sy=step(hx+5.,a.x);
    if(hx>9.){yel+=inX*sx*(LN(a.x,.22,.08));line+=inX*sx*ds*LN(a.x,5.2,.09);}else line+=inX*sx*ds*LN(a.x,0.,.09);line+=inX*sx*LN(a.x,hx-.5,.07);
    if(hy>9.){yel+=inY*sy*(LN(a.y,.22,.08));line+=inY*sy*dt*LN(a.y,5.2,.09);}else line+=inY*sy*dt*LN(a.y,0.,.09);line+=inY*sy*LN(a.y,hy-.5,.07);
    float cw=inX*step(hy+1.,a.y)*step(a.y,hy+4.)*step(.5,fract(P.x/1.3))+inY*step(hx+1.,a.x)*step(a.x,hx+4.)*step(.5,fract(P.y/1.3));line+=cw*step(a.x,max(hx-.9,0.)+step(hx,a.x)*99.);
    road=mix(road,vec3(.62),clamp(line,0.,1.)*.8*(.6+.5*d1));road=mix(road,vec3(.62,.40,.07),clamp(yel,0.,1.)*.85);
    float curb=rd<.5&&sw>.5?(1.-smoothstep(.1,.35,min(abs(a.x-hx),abs(a.y-hy)))):0.;side=mix(side,vec3(.5),curb*nf);
    C=mix(C*dd,side*dd,sw*mk);C=mix(C,road*(.75+.5*d1),rd*mk);rg=mix(rg,.82,rd*mk);
    float pud=smoothstep(.50,.62,d2)*uWet*step(abs(vWN.y-1.),.03);rg=mix(rg,.12,pud*.9);C*=1.-uWet*.28;C*=mix(1.,.6,pud);diffuseColor.rgb=C;`).replace('#include <roughnessmap_fragment>','float roughnessFactor=rg;');});
  const half=(NX-1)/2,hz=(NY-1)/2;[[g00,0,0],[g01,1,0],[g10,0,1],[g11,1,1]].forEach(([t,a,b])=>{const X0=a?half:0,Z0=b?Math.floor(hz):0,X1=a?NX-1:half,Z1=b?NY-1:Math.floor(hz),nx=X1-X0+1,nz=Z1-Z0+1,p=new Float32Array(nx*nz*3),u=new Float32Array(nx*nz*2),ix=[];
    for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const k=j*nx+i,x=-2000+(X0+i)*8,z=-1500+(Z0+j)*8;p[k*3]=x;p[k*3+1]=HG[(Z0+j)*NX+X0+i]/50;p[k*3+2]=z;u[k*2]=(x+2000)/2000-a;u[k*2+1]=1-((z+1500)/1500-b);if(i<nx-1&&j<nz-1&&Math.max(HG[(Z0+j)*NX+X0+i],HG[(Z0+j+1)*NX+X0+i+1])>-900)ix.push(k,k+nx,k+1,k+1,k+nx,k+nx+1);}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('uv',new THREE.BufferAttribute(u,2));g.setIndex(ix);g.computeVertexNormals();const m=new THREE.Mesh(g,gm(t));m.receiveShadow=true;scene.add(m);});
  /* materials */
  const fm=F.map(([a,n,r,e])=>{const m=new THREE.MeshStandardMaterial({map:a,normalMap:n,roughnessMap:r,metalnessMap:r,metalness:1,roughness:1,emissiveMap:e,emissive:0xffffff,emissiveIntensity:0,vertexColors:true,envMapIntensity:1.25});lit.push([m,1]);return m;});
  const shopM=new THREE.MeshStandardMaterial({map:shop,emissiveMap:shopE,emissive:0xffffff,emissiveIntensity:0,roughness:.45,vertexColors:true});lit.push([shopM,1.3]);
  const noisy=(o)=>W(new THREE.MeshStandardMaterial({vertexColors:true,...o}),s=>{s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    {vec3 w=abs(vWN);vec2 q=w.y>.6?vW.xz:w.x>.6?vW.zy:vW.xy;float n1=texture2D(uDet,q*.33).r,n2=texture2D(uDet,q*.05).r;diffuseColor.rgb*=(.68+.38*n1)*(.72+.52*n2);}`);});
  const prop=noisy({roughness:.8}),glow=new THREE.MeshBasicMaterial({vertexColors:true,toneMapped:true});
  const cnv=document.createElement('canvas');cnv.width=64;cnv.height=64;{const x=cnv.getContext('2d');for(let i=0;i<64;i++){const s=Math.sin(i/64*Math.PI*2*4);x.fillStyle=`rgb(${200+s*55|0},${200+s*55|0},${200+s*55|0})`;x.fillRect(i,0,1,64);}x.fillStyle='rgba(20,20,20,.5)';x.fillRect(0,0,64,2);x.fillRect(0,62,64,2);}
  const ct=new THREE.CanvasTexture(cnv);ct.colorSpace=THREE.SRGBColorSpace;ct.wrapS=ct.wrapT=THREE.RepeatWrapping;const contM=noisy({map:ct,roughness:.55,metalness:.25});
  const MAT={shop:shopM,prop,glow,cont:contM};fm.forEach((m,i)=>MAT['w'+i]=m);
  const R=rng(77),grey=col(0x8a8782),dark=col(0x26282c),wh=col(0xe8e6e0);
  /* towers and blocks */
  for(const [st,cx,cy,w,d,z0,z1,rc,wc] of WD.prism){const cz=-cy,c=chunk(cx,cz),B=bat(c,'w'+st),W1=col(wc),round=!w,ps=[];if(round)for(let i=0;i<24;i++){const a=i/24*Math.PI*2;ps.push([cx+d*Math.cos(a),cz-d*Math.sin(a)]);}else ps.push([cx-w/2,cz+d/2],[cx+w/2,cz+d/2],[cx+w/2,cz-d/2],[cx-w/2,cz-d/2]);
    const base=z0<6.6,y0=base?z0+4.6:z0,o1=Math.floor(R()*8)/8,o2=Math.floor(R()*8)/8;ps.forEach((p,i)=>{const q=ps[(i+1)%ps.length],L=Math.hypot(q[0]-p[0],q[1]-p[1]),n=Math.max(round?.5:1,Math.round(L/3.4*(round?2:1))/(round?2:1))/8,m=Math.max(1,Math.round((z1-y0)/3.6))/8;
      B.quad([p[0],y0,p[1]],[q[0],y0,q[1]],[q[0],z1,q[1]],[p[0],z1,p[1]],W1,[o1,o2,o1+n,o2,o1+n,o2+m,o1,o2+m]);
      if(base){const k=Math.max(1,Math.round(L/6.6))/8,s=Math.floor(R()*8)/8;bat(c,'shop').quad([p[0],z0-.3,p[1]],[q[0],z0-.3,q[1]],[q[0],y0,q[1]],[p[0],y0,p[1]],wh,[s,0,s+k,0,s+k,1,s,1]);}});
    const PB=bat(c,'prop'),rcol=col(rc);if(round){for(let i=0;i<24;i+=2)PB.quad([cx,z1,cz],[...[ps[i][0],z1,ps[i][1]]],[ps[(i+1)%24][0],z1,ps[(i+1)%24][1]],[ps[(i+2)%24][0],z1,ps[(i+2)%24][1]],rcol);addBox(cx-d*.92,cx+d*.92,z0-2,z1,cz-d*.92,cz+d*.92);}
    else{const x0=cx-w/2,x1=cx+w/2,a0=cz-d/2,a1=cz+d/2;PB.quad([x0,z1,a1],[x1,z1,a1],[x1,z1,a0],[x0,z1,a0],rcol);addBox(x0,x1,z0-2,z1,a0,a1);
      for(const [e0,e1,f0,f1] of [[x0,x1,a0,a0+.4],[x0,x1,a1-.4,a1],[x0,x0+.4,a0,a1],[x1-.4,x1,a0,a1]]){PB.box(e0,e1,z1,z1+1.05,f0,f1,grey);if(w>8)addBox(e0,e1,z1,z1+1.05,f0,f1);}
      if(w>9)for(let k=0;k<3;k++){const px=cx+(R()-.5)*w*.6,pz=cz+(R()-.5)*d*.6,s=1.2+R()*1.6,hh=1.2+R()*1.6;PB.box(px-s,px+s,z1,z1+hh,pz-s*.8,pz+s*.8,grey);addBox(px-s,px+s,z1,z1+hh,pz-s*.8,pz+s*.8);}
      if(w>8&&R()<.5)LOOT.push([cx+(R()-.5)*w*.5,z1,cz+(R()-.5)*d*.5,1]);}
    if(z1>190){PB.box(cx-.5,cx+.5,z1,z1+30,cz-.5,cz+.5,grey);bat(c,'glow').box(cx-1,cx+1,z1+29,z1+31,cz-1,cz+1,col(0xff2a18));}}
  step(.55,'Opening the neighborhoods');
  /* houses you can walk into */
  const wood=col(0x7a5a3c),FURN=[0x51606e,0x7c4a3a,0x4a6656,0x8a7a5c].map(col);
  for(const [cx,cy,w,d,cw,cr,j] of WD.house){const cz=-cy,c=chunk(cx,cz),B=bat(c,'prop'),C=col(cw),Rf=col(cr),x0=cx-w/2,x1=cx+w/2,z0=cz-d/2,z1=cz+d/2,y=BASE,h=3.1,t=.22;const front=-j;
    const wall=(ax,a0,a1,at,ops)=>{const put=(u0,u1,y0,y1)=>{if(u1-u0<.05)return;ax==='x'?(B.box(u0,u1,y0,y1,at-t/2,at+t/2,C,1),addBox(u0,u1,y0,y1,at-t/2,at+t/2)):(B.box(at-t/2,at+t/2,y0,y1,u0,u1,C,1),addBox(at-t/2,at+t/2,y0,y1,u0,u1));};let u=a0;for(const [c0,c1,b0,b1] of ops){put(u,c0,y,y+h);if(b0>0)put(c0,c1,y,y+b0);put(c0,c1,y+b1,y+h);u=c1;}put(u,a1,y,y+h);};
    const win=u=>[u-.85,u+.85,.95,2.15],door=u=>[u-.75,u+.75,0,2.3];
    const fz=front>0?z1:z0,bz=front>0?z0:z1;wall('x',x0,x1,fz,[win(cx-w*.3),door(cx),win(cx+w*.3)]);wall('x',x0,x1,bz,[win(cx-w*.25),door(cx+w*.28)]);wall('z',z0,z1,x0,[win(cz)]);wall('z',z0,z1,x1,[win(cz)]);
    B.box(x0,x1,y,y+.06,z0,z1,wood);const e=.7,ry=y+h,X0=x0-e,X1=x1+e,Z0=z0-e,Z1=z1+e,rt=ry+2.3,ra=x0+d*.38,rb=x1-d*.38;B.quad([X0,ry,Z1],[X1,ry,Z1],[rb,rt,cz],[ra,rt,cz],Rf);B.quad([X1,ry,Z0],[X0,ry,Z0],[ra,rt,cz],[rb,rt,cz],Rf);B.tri([X1,ry,Z1],[X1,ry,Z0],[rb,rt,cz],Rf);B.tri([X0,ry,Z0],[X0,ry,Z1],[ra,rt,cz],Rf);B.quad([X0,ry,Z0],[X1,ry,Z0],[X1,ry,Z1],[X0,ry,Z1],wh);
    addBox(X0,X1,ry,ry+.35,Z0,Z1);addBox(x0+1.2,x1-1.2,ry+.35,ry+1.2,z0+1.6,z1-1.6);
    const px=cx-w*.12;const gap=cz+(R()-.5)*2;for(const [a,b] of [[z0,gap-.8],[gap+.8,z1]]){B.box(px-.08,px+.08,y,y+h,a,b,wh);addBox(px-.08,px+.08,y,y+h,a,b);}
    const f=FURN[R()*4|0];const furn=(a,b,cc,dd,hh,k)=>{B.box(a-b/2,a+b/2,y+.06,y+hh,cc-dd/2,cc+dd/2,k);addBox(a-b/2,a+b/2,y,y+hh,cc-dd/2,cc+dd/2);};furn(x1-1.0,.95,cz-.2,2.1,.75,f);furn(x1-3,1.1,cz-.2,.7,.45,wood);furn(x0+1.25,1.7,bz+(bz<cz?1.4:-1.4),2.1,.6,FURN[(R()*4)|0]);furn(px+.75,.6,fz+(fz<cz?1.6:-1.6),1.4,1.9,wood);
    INDOOR.push([x0,x1,z0,z1,y+h]);LOOT.push([x1-2.2,y+.06,cz+1.6*(R()<.5?1:-1),0]);if(R()<.6)LOOT.push([x0+2.6,y+.06,cz+(R()-.5)*2,0]);
    if(R()<.35)PARK.push([cx+(R()-.5)*4,cz+front*(d/2+5.2),R()<.5?0:Math.PI]);}
  for(const [x,y] of WD.pools){const c=chunk(x,-y),B=bat(c,'prop');B.box(x-4,x+4,5.9,6.14,-y-2.5,-y+2.5,wh);bat(c,'pool').box(x-3.3,x+3.3,5.9,6.17,-y-1.9,-y+1.9,col(0xffffff));}
  MAT.pool=new THREE.MeshStandardMaterial({color:0x1fb6c8,roughness:.05,metalness:.1});
  /* port */
  const CO=[0xc65a44,0x3f7da8,0xd6a238,0x54977a,0xc8c8c4,0x9e4f78].map(col);
  for(const [x,y,l,q] of WD.cont){const z=-y,B=bat(chunk(x,z),'cont');B.box(x-3.9,x+3.9,6+l*2.7,8.6+l*2.7,z-6.4,z+6.4,CO[q]);addBox(x-3.9,x+3.9,6+l*2.7,8.6+l*2.7,z-6.4,z+6.4);if(l===0&&R()<.14)LOOT.push([x+R()*3,6,z+7.4,0]);}
  const or=col(0xd86a1c);for(const y of [-190,-60,70,200]){const x=1455,z=-y,B=bat(chunk(x,z),'prop');for(const sx of [-9,9])for(const sz of [-8,8]){B.box(x+sx-.8,x+sx+.8,4,46,z+sz-.8,z+sz+.8,or);addBox(x+sx-.8,x+sx+.8,4,46,z+sz-.8,z+sz+.8);}B.box(x-35,x+85,44,47,z-2,z+2,or,1);B.box(x-10,x+10,46,50,z-9,z+9,or,1);}
  const ship=([x,y,a,L,w,cargo,hc])=>{const z=-y,c=chunk(x,z),B=bat(c,'prop'),ca=Math.cos(a),sa=Math.sin(a),T=(u,v,h)=>[x+u*ca-v*sa,h,z-(u*sa+v*ca)],O=[[-L/2,-w/2],[L*.32,-w/2],[L/2,0],[L*.32,w/2],[-L/2,w/2]],h=w*.35,H1=col(hc);for(let i=0;i<5;i++){const p=O[i],q=O[(i+1)%5];B.quad(T(p[0]*.96,p[1]*.85,-1),T(q[0]*.96,q[1]*.85,-1),T(...q,h),T(...p,h),H1);}B.quad(T(...O[0],h),T(...O[1],h),T(...O[3],h),T(...O[4],h),wh);B.tri(T(...O[1],h),T(...O[2],h),T(...O[3],h),wh);
    const bx=(u,v,l,ww,y0,y1,k)=>{const p=T(u,v,0);B.rbox(p[0],p[2],l,ww,y0,y1,a,k);};if(cargo){bx(-L*.38,0,L*.09,w*.8,h,h+w*.9,wh);for(let u=-L*.29;u<L*.3;u+=13.5)for(let q=-w*.4;q<w*.41;q+=2.7)bx(u,q,12.5,2.5,h,h+2.6*(1+(R()*5|0)),CO[R()*6|0]);}else{bx(0,0,L*.45,w*.6,h,h+w*.45,wh);bx(-L*.03,0,L*.42,w*.62,h+w*.15,h+w*.3,dark);}};WD.ship.forEach(ship);
  /* pier, wheel, bridge, lighthouse */
  {const [xp,yp]=WD.pier,z=-(yp-120),B=bat(chunk(xp,z),'prop');B.box(xp-17,xp+17,4.5,6,z-135,z+135,col(0xa58a70),1);addBox(xp-17,xp+17,3,6,z-135,z+135);for(let q=0;q<9;q++){const s=q%2?9:-9,zz=-(yp-20-q*21),hh=4+R()*2;bat(chunk(xp,zz),'shop').box(xp+s-5,xp+s+5,6,6+hh,zz-5,zz+5,wh);B.box(xp+s-5.6,xp+s+5.6,6+hh,6.4+hh,zz-5.6,zz+5.6,CO[q%6]);addBox(xp+s-5,xp+s+5,6,6.4+hh,zz-5,zz+5);LOOT.push([xp-s*.5,6,zz,0]);}
    const wz=-(yp-228),G=bat(chunk(xp,wz),'glow'),pk=col(0xff2f86),cy=col(0x22c8ff);for(const [o,k] of [[-2,pk],[2,cy]])for(let i=0;i<48;i++){const a=i/48*6.2832,b=(i+1)/48*6.2832;for(const r of [36,33.4])G.quad([xp+(r-.4)*Math.cos(a),46+(r-.4)*Math.sin(a),wz+o],[xp+(r-.4)*Math.cos(b),46+(r-.4)*Math.sin(b),wz+o],[xp+(r+.4)*Math.cos(b),46+(r+.4)*Math.sin(b),wz+o],[xp+(r+.4)*Math.cos(a),46+(r+.4)*Math.sin(a),wz+o],k);}
    for(let i=0;i<24;i++){const a=i*Math.PI/12,x=xp+36*Math.cos(a),yy=46+36*Math.sin(a);B.box(x-1.7,x+1.7,yy-4,yy-.6,wz-2,wz+2,CO[i%6],1);const n=[-Math.sin(a)*.15,Math.cos(a)*.15];B.quad([xp-n[0],46-n[1],wz],[x-n[0],yy-n[1],wz],[x+n[0],yy+n[1],wz],[xp+n[0],46+n[1],wz],wh);}for(const s of [-1,1])for(const o of [-4,4])B.quad([xp+s*18-1,6,wz+o],[xp+s*18+1,6,wz+o],[xp+1,46,wz+o],[xp-1,46,wz+o],wh);}
  {const c=chunk((BR.a.x+BR.b.x)/2,(BR.a.z+BR.b.z)/2),B=bat(c,'prop'),nx=-BR.d.z,nz=BR.d.x,P=(t,o,y)=>[BR.a.x+BR.d.x*BR.L*t+nx*o,bridgeY(t)+y,BR.a.z+BR.d.z*BR.L*t+nz*o],rd=col(0x3a3b3e),or2=col(0xe0562a);for(let i=0;i<60;i++){const a=i/60,b=(i+1)/60;B.quad(P(a,12,0),P(b,12,0),P(b,-12,0),P(a,-12,0),rd);for(const o of [-12,11.6]){B.quad(P(a,o,0),P(b,o,0),P(b,o,1),P(a,o,1),wh);B.quad(P(b,o,0),P(a,o,0),P(a,o,1),P(b,o,1),wh);}B.quad(P(a,12,-2),P(b,12,-2),P(b,12,0),P(a,12,0),grey);B.quad(P(b,-12,-2),P(a,-12,-2),P(a,-12,0),P(b,-12,0),grey);if(i%2)B.quad(P(a,.2,.03),P(b,.2,.03),P(b,-.2,.03),P(a,-.2,.03),col(0xe0b040));}
    for(const t of [.28,.72])for(const s of [-13,13]){const p=P(t,s,0);B.box(p[0]-1.8,p[0]+1.8,-10,100,p[2]-1.8,p[2]+1.8,or2);addBox(p[0]-1.8,p[0]+1.8,-10,100,p[2]-1.8,p[2]+1.8);for(let k=1;k<9;k++)for(const g of [-1,1]){const e=P(clamp(t+g*k*11.5/BR.L,0,1),s,0);const a=[p[0],96-k*2,p[2]];B.quad([a[0],a[1]-.15,a[2]],[e[0],e[1]-.15,e[2]],[e[0],e[1]+.15,e[2]],[a[0],a[1]+.15,a[2]],wh);B.quad([e[0],e[1]-.15,e[2]],[a[0],a[1]-.15,a[2]],[a[0],a[1]+.15,a[2]],[e[0],e[1]+.15,e[2]],wh);}}}
  {const x=WD.light,B=bat(chunk(x,0),'prop'),yy=terrain(x,0)-1;for(let k=0;k<8;k++){const r=4.5-k*.3;B.box(x-r,x+r,yy+k*5,yy+5+k*5,-r,r,k%2?wh:col(0xc23a30));}bat(chunk(x,0),'glow').box(x-2.5,x+2.5,yy+40,yy+45,-2.5,2.5,col(0xffd890));addBox(x-4.5,x+4.5,yy,yy+40,-4.5,4.5);}
  /* airport */
  {const B=bat(chunk(470,-690),'prop');B.box(462,478,6,46,-698,-682,wh);B.box(458,482,46,56,-702,-678,dark,1);addBox(462,478,6,46,-698,-682);
   for(const [x,y,a,z0,cc,s] of WD.plane){const z=-y,B=bat(chunk(x,z),'prop'),ca=Math.cos(a),sa=Math.sin(a),T=(u,v,w)=>[x+s*(u*ca-v*sa),z0+w*s,z-s*(u*sa+v*ca)],n=12,Rr=[[-18,.3,3.6],[-12,1.7,3],[-6,2,2.6],[12,2,2.6],[16,1.5,2.4],[18.5,.2,2.1]];const lt=col(0xf0f0f0),gr=col(0xc8cacf);
    for(let i=0;i<5;i++)for(let q=0;q<n;q++){const f=(k,q)=>T(Rr[k][0],Rr[k][1]*Math.cos(q*2*Math.PI/n),Rr[k][2]+Rr[k][1]*Math.sin(q*2*Math.PI/n));B.quad(f(i,q),f(i+1,q),f(i+1,q+1),f(i,q+1),lt);}
    for(const q of [-1,1]){const w=[T(4,0,2),T(-3,0,2),T(-8,q*17,3.4),T(-5.5,q*17,3.4)],t=[T(-13,0,3.5),T(-17,0,3.6),T(-19,q*7,4),T(-17.5,q*7,4)];for(const k of [w,t]){B.quad(...k,gr);B.quad(k[3],k[2],k[1],k[0],gr);}const e=T(0,q*6,0);B.rbox(e[0],e[2],4*s,1.8*s,z0+s*.8,z0+2.2*s,a,gr);}
    const f=[T(-11,0,4),T(-17,0,4),T(-19.5,0,11),T(-16.5,0,11)];B.quad(...f,col(cc));B.quad(f[3],f[2],f[1],f[0],col(cc));if(z0<20){const l=Math.abs(ca)>.5;addBox(x-(l?23:2.5),x+(l?23:2.5),z0+.6,z0+6.3,z-(l?2.5:23),z+(l?2.5:23));}}
   for(let i=0;i<34;i++){const x=470+R()*620,z=-(672+R()*90);if(i%2){const B=bat(chunk(x,z),'cont');B.box(x-3,x+3,6,8.6,z-1.3,z+1.3,CO[i%6]);addBox(x-3,x+3,6,8.6,z-1.3,z+1.3);}LOOT.push([x+4.5,6,z,0]);}}
  step(.68,'Putting out street cover');
  /* street life: lamps, cover, parked cars */
  const pole=col(0x3c4046),jer=col(0xb8b4aa),lampC=col(0xffd9a0),bin=col(0x2f5d4a),crate=col(0x8a6a44),hyd=col(0xc4332a);
  ROADX.forEach((x,i)=>ROADZ.forEach((z,j)=>{const hx=i%4?7.5:11,hy=j%5?7.5:11;
    for(const [ox,oz,dx] of [[hx+1.2,28,-1],[-hx-1.2,56,1]]){const px=x+ox,pz=z-oz;if(!urban(px,pz))continue;const c=chunk(px,pz),B=bat(c,'prop');B.box(px-.09,px+.09,6,13,pz-.09,pz+.09,pole);B.box(Math.min(px,px+dx*2.6),Math.max(px,px+dx*2.6),12.85,13,pz-.07,pz+.07,pole);bat(c,'lamp').box(px+dx*2.4-.35,px+dx*2.4+.35,12.7,12.85,pz-.16,pz+.16,lampC,1);addBox(px-.12,px+.12,6,13,pz-.12,pz+.12);LAMPS.push([px+dx*2.4,12.6,pz]);}
    if(!urban(x+20,z-20)||!urban(x-20,z+20))return;const c=chunk(x,z),B=bat(c,'prop');
    if(R()<.34){const v=R()<.5,s=R()<.5?-1:1;for(let k=0;k<3;k++){const px=x+(v?(k-1)*3.4:s*(hx-1.5)),pz=z+(v?s*(hy+7):(k-1)*3.4+s*14),a=v?1.45:.32,b=v?.32:1.45;B.box(px-a,px+a,6,7.05,pz-b,pz+b,jer);addBox(px-a,px+a,6,7.05,pz-b,pz+b);}}
    for(const [sx,sz] of [[1,1],[-1,-1],[1,-1]]){if(R()<.4){const px=x+sx*(hx+2.2),pz=z+sz*(hy+3+R()*20),k=R();if(k<.4){B.box(px-.9,px+.9,6,7.35,pz-1.3,pz+1.3,bin);addBox(px-.9,px+.9,6,7.35,pz-1.3,pz+1.3);}else if(k<.8){B.box(px-.6,px+.6,6,7.2,pz-.6,pz+.6,crate);addBox(px-.6,px+.6,6,7.2,pz-.6,pz+.6);if(k<.6){B.box(px-.5,px+.5,7.2,8.2,pz-.5,pz+.5,crate);addBox(px-.5,px+.5,7.2,8.2,pz-.5,pz+.5);}}else{B.box(px-.2,px+.2,6,6.8,pz-.2,pz+.2,hyd);}if(R()<.25)LOOT.push([px+sx*1.6,6,pz,0]);}}
    if(R()<.42){const s=R()<.5?1:-1;PARK.push([x+s*(hx-1.3),z-22-R()*30,s>0?Math.PI/2:-Math.PI/2]);}}));
  for(const [cx,cy,z,park] of WD.blk){if(park){const cz=-cy;for(let k=0;k<3;k++)LOOT.push([cx+(R()-.5)*60,6,cz+(R()-.5)*36,k===0?1:0]);}}
  /* mountain camps */
  for(let k=0,n=0;k<4000&&n<46;k++){const x=-1450+R()*1150,z=-1000+R()*900,h=terrain(x,z);if(mountain(x,z)<.2||h<20)continue;const sl=Math.max(Math.abs(terrain(x+4,z)-h),Math.abs(terrain(x,z+4)-h));if(sl>1.3)continue;n++;const B=bat(chunk(x,z),'prop');if(n%2){B.box(x-1.1,x+1.1,h-1,h+1.3,z-1.1,z+1.1,crate);addBox(x-1.1,x+1.1,h-1,h+1.3,z-1.1,z+1.1);}else{const s=1.6+R()*2.4;B.rbox(x,z,s*2,s*1.7,h-2,h+s*.9,R()*3,col(0x857463));addBox(x-s*.8,x+s*.8,h-2,h+s*.9,z-s*.75,z+s*.75);}LOOT.push([x+3,terrain(x+3,z),z,n%5===0?1:0]);}
  MAT.lamp=new THREE.MeshStandardMaterial({color:0x554d40,emissive:0xffc98a,emissiveIntensity:0});lit.push([MAT.lamp,2.4]);
  step(.8,'Planting palm trees');
  /* plants */
  const T=new Int16Array(unb64(WD.trees)),PL=new Int16Array(unb64(WD.palms));for(let i=0;i<T.length;i+=3){const x=T[i]/8,z=-T[i+1]/8;chunk(x,z).t.push([x,z,T[i+2]/8]);}for(let i=0;i<PL.length;i+=3){const x=PL[i]/8,z=-PL[i+1]/8;chunk(x,z).p.push([x,z,PL[i+2]/8]);}
  const bark=col(0x6b5138);const trunk=(r0,r1,segs,bend)=>{const b=new Batch(),n=6;const P=(k,q)=>{const t=k/segs,r=r0+(r1-r0)*t+(segs>3&&k%2?r0*.12:0),a=q/n*6.2832;return[Math.cos(a)*r+bend*t*t,t,Math.sin(a)*r];};for(let k=0;k<segs;k++)for(let q=0;q<n;q++)b.quad(P(k,q+1),P(k,q),P(k+1,q),P(k+1,q+1),bark);const g=b.geo();return g;};
  const cards=(()=>{const p=[],n=[],u=[],ix=[];const r=rng(5);for(let i=0;i<11;i++){const a=r()*6.28,e=(r()-.5)*1.5,cx=(r()-.5)*.42,cy=.72+(r()-.35)*.38,cz=(r()-.5)*.42,s=.34+r()*.12;const X=[Math.cos(a),0,Math.sin(a)],Y=[-Math.sin(a)*Math.sin(e),Math.cos(e),Math.cos(a)*Math.sin(e)];const k=p.length/3;for(const [q,w] of [[-1,-1],[1,-1],[1,1],[-1,1]]){const v=[0,1,2].map(m=>X[m]*q*s+Y[m]*w*s);p.push(cx+v[0],cy+v[1],cz+v[2]);const N=new V3(cx+v[0],(cy+v[1]-.6)*1.2+.25,cz+v[2]).normalize();n.push(N.x,N.y,N.z);u.push((q+1)/2,(w+1)/2);}ix.push(k,k+1,k+2,k,k+2,k+3);}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setIndex(ix);return g;})();
  const fr=(()=>{const p=[],n=[],u=[],ix=[];const r=rng(9);for(let i=0;i<14;i++){const a=i*2.4+r()*.3,up=.12+r()*.55,L=.34+r()*.07,c=Math.cos(a),s=Math.sin(a);for(let k=0;k<=4;k++){const t=k/4,x=L*t,y=1+L*(up*t*1.4-1.25*t*t);for(const q of [-1,1]){p.push(.03+c*x-s*q*.085,y-Math.abs(q)*.02,s*x+c*q*.085);n.push(c*.3,.9,s*.3);u.push((q+1)/2,t);}if(k){const b=i*10+k*2;ix.push(b-2,b-1,b+1,b-2,b+1,b);}}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setIndex(ix);return g;})();
  const sway=m=>W(m,s=>{s.uniforms.uT=U.uT;s.vertexShader='uniform float uT;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfloat ph=instanceMatrix[3][0]*.3+instanceMatrix[3][2]*.2;transformed.x+=sin(uT*1.3+ph+position.y*3.)*.016*position.y;transformed.z+=cos(uT*1.1+ph)*.012*position.y;');s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize(vNormal);');});
  const lm=sway(new THREE.MeshStandardMaterial({map:leaf,alphaTest:.45,side:THREE.DoubleSide,roughness:.85})),pm=sway(new THREE.MeshStandardMaterial({map:frond,alphaTest:.4,side:THREE.DoubleSide,roughness:.6})),tm=noisy({roughness:.95}),tg=trunk(.035,.02,2,0),pg=trunk(.03,.018,7,.03);
  const M=new THREE.Matrix4(),q=new THREE.Quaternion(),up=new V3(0,1,0),cc=new THREE.Color();
  const group=new THREE.Group();scene.add(group);const CH=[...CHUNKS.values()];
  for(const c of CH){const g=c.g=new THREE.Group();g.matrixAutoUpdate=false;for(const [n,b] of Object.entries(c.b)){if(!b.p.length)continue;const m=new THREE.Mesh(b.geo(),MAT[n]);m.castShadow=n!=='glow'&&n!=='lamp';m.receiveShadow=true;m.matrixAutoUpdate=false;g.add(m);}
    for(const [L,a,b,ga,gb,ry] of [[c.t,tm,lm,tg,cards,.13],[c.p,tm,pm,pg,fr,.0]]){if(!L.length)continue;const A=new THREE.InstancedMesh(ga,a,L.length),K=new THREE.InstancedMesh(gb,b,L.length);L.forEach(([x,z,s],i)=>{q.setFromAxisAngle(up,x*7.3+z*3.1);M.compose(new V3(x,terrain(x,z)-.1,z),q,new V3(s,s*(ry?1.05:1),s));A.setMatrixAt(i,M);K.setMatrixAt(i,M);K.setColorAt(i,cc.setHSL(.24+((x*13.7%1)+1)%1*.05,.28,.62+((z*7.7%1)+1)%1*.2));if(c.nocol!==1)addBox(x-.22,x+.22,terrain(x,z)-1,terrain(x,z)+s*.7,z-.22,z+.22,{tree:1});});for(const o of [A,K]){o.castShadow=true;o.receiveShadow=o===A;o.computeBoundingSphere();o.matrixAutoUpdate=false;g.add(o);c.small.push(o);}}
    group.add(g);}
  /* water */
  const wm=W(new THREE.MeshStandardMaterial({map:wC,roughness:.09,metalness:.0,envMapIntensity:1.15}),s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`vec2 wu=clamp(vec2((vW.x+2000.)/4000.,(1500.-vW.z)/3000.),.002,.998);diffuseColor.rgb=texture2D(map,wu).rgb;`).replace('#include <normal_fragment_maps>',`vec3 n1=texture2D(uWN,vW.xz*.021+vec2(uT*.009,uT*.006)).xyz*2.-1.,n2=texture2D(uWN,vW.xz*.083-vec2(uT*.017,-uT*.011)).xyz*2.-1.,n3=texture2D(uWN,vW.xz*.0031+uT*.0008).xyz*2.-1.;float wd=length(vW-cameraPosition);vec2 nn=(n1.xy*.55+n2.xy*.4*exp(-wd*.004)+n3.xy*.5)*mix(.32,.10,smoothstep(100.,1500.,wd));normal=normalize((viewMatrix*vec4(normalize(vec3(nn.x,1.,nn.y)),0.)).xyz);`);});
  const water=new THREE.Mesh(new THREE.PlaneGeometry(26000,26000).rotateX(-Math.PI/2),wm);water.receiveShadow=true;scene.add(water);
  /* sky */
  const skyM=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{t:{value:null},gain:{value:1},fc:{value:new THREE.Color()}},vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w*.99999;}',fragmentShader:'varying vec3 d;uniform sampler2D t;uniform float gain;uniform vec3 fc;void main(){vec3 n=normalize(d);float e=asin(clamp(n.y,0.,1.))/1.5708;vec2 uv=vec2(atan(n.x,n.z)/6.28318+.5,clamp(e,.004,.996));vec3 c=texture2DGradEXT(t,uv,vec2(0.),vec2(0.)).rgb;c=c*c*.35+c*.72;c+=max(vec3(0.),c-.82)*6.;c=mix(fc,c,smoothstep(-.02,.09,n.y));gl_FragColor=vec4(c*gain,1.);}'.replace('texture2DGradEXT(t,uv,vec2(0.),vec2(0.))','texture2D(t,uv)')});
  const sky=new THREE.Mesh(new THREE.SphereGeometry(9000,48,24),skyM);sky.frustumCulled=false;sky.renderOrder=-10;scene.add(sky);
  const sun=new THREE.DirectionalLight(0xffffff,3);sun.castShadow=true;scene.add(sun,sun.target);const hemi=new THREE.HemisphereLight(0xbfd4ff,0x8a7458,.3);scene.add(hemi);
  scene.fog=new THREE.FogExp2(0xffffff,.0005);const pm2=new THREE.PMREMGenerator(renderer),skyT={};let env=null;
  const lights=[];for(let i=0;i<(Q.lamps||0);i++){const l=new THREE.PointLight(0xffc48a,0,26,1.6);scene.add(l);lights.push(l);}
  const w={scene,U,sky,water,sun,CH,lit,time:'',sunDir:new V3(),mats:MAT,
    async setTime(n){if(!TIMES[n])n='gold';const t=TIMES[n];w.time=n;w.T=t;if(!skyT[n]){skyT[n]=await tex(t.sky+'.jpg',1);skyT[n].wrapS=THREE.RepeatWrapping;skyT[n].generateMipmaps=false;skyT[n].minFilter=THREE.LinearFilter;}skyM.uniforms.t.value=skyT[n];skyM.uniforms.fc.value.set(t.fog);
      w.sunDir.set(Math.sin(t.az)*Math.cos(t.el),Math.sin(t.el),Math.cos(t.az)*Math.cos(t.el));sun.color.set(t.sun);sun.intensity=t.si;hemi.intensity=t.hemi;scene.fog.color.set(t.fog);scene.fog.density=t.fd;U.uWet.value=t.wet;wm.color.setScalar(t.water);renderer.toneMappingExposure=t.exp;for(const [m,k] of lit)m.emissiveIntensity=t.lit*k;
      const s2=new THREE.Scene();const sk=sky.clone();sk.scale.setScalar(.01);s2.add(sk);const fl=new THREE.Mesh(new THREE.CircleGeometry(80,24).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:new THREE.Color(t.fog).multiplyScalar(n==='night'?.25:.42)}));fl.position.y=-3;s2.add(fl);if(env)env.dispose();env=pm2.fromScene(s2,.01,.1,200);scene.environment=env.texture;scene.environmentIntensity=t.env;},
    shadows(size,r){sun.castShadow=size>0;if(!size)return;sun.shadow.mapSize.set(size,size);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null;}const c=sun.shadow.camera;c.left=c.bottom=-r;c.right=c.top=r;c.near=1;c.far=700;c.updateProjectionMatrix();sun.shadow.bias=-.00025;sun.shadow.normalBias=.06;w.sr=r;w.ss=size;},
    update(dt,cam,focus){U.uT.value+=dt;sky.position.copy(cam.position);water.position.set(Math.round(cam.position.x/100)*100,0,Math.round(cam.position.z/100)*100);const s=(w.sr||100)*2/(w.ss||2048)*8;const fx=Math.round(focus.x/s)*s,fz=Math.round(focus.z/s)*s,fy=Math.round(focus.y/4)*4;sun.target.position.set(fx,fy,fz);sun.position.set(fx,fy,fz).addScaledVector(w.sunDir,350);
      const far=w.view||2600,tf=w.trees||800;for(const c of CH){const d=Math.hypot(c.x-cam.position.x,c.z-cam.position.z);c.g.visible=d<far+280;for(const o of c.small)o.visible=d<tf+280;}
      if(lights.length&&w.T.lit>1){w.lt=(w.lt||0)-dt;if(w.lt<=0){w.lt=.4;const n=LAMPS.map((l,i)=>[(l[0]-focus.x)**2+(l[2]-focus.z)**2,i]).sort((a,b)=>a[0]-b[0]);lights.forEach((l,i)=>{const p=LAMPS[n[i][1]];l.position.set(...p);l.intensity=70;});}}else for(const l of lights)l.intensity=0;}};
  step(.93,'Lighting the city');return w;}

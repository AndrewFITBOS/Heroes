// The shape of the country: hills, river, roads and places. Everything else is planted on this
import {clamp,lerp,ss,rng} from './util.js';
export const HALF=1200,CELL=4,N=601,MN=1201;
const P2=new Uint8Array(512);{const r=rng(41),a=[...Array(256).keys()];for(let i=255;i>0;i--){const j=r()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]];}for(let i=0;i<512;i++)P2[i]=a[i&255];}
export function vn(x,y){const i=Math.floor(x),j=Math.floor(y);x-=i;y-=j;const u=x*x*x*(x*(x*6-15)+10),v=y*y*y*(y*(y*6-15)+10),g=(a,b)=>P2[P2[(i+a)&255]+((j+b)&255)]/255;return lerp(lerp(g(0,0),g(1,0),u),lerp(g(0,1),g(1,1),u),v);}
export const fbm=(x,y,o=4)=>{let s=0,a=.5,t=0;for(let i=0;i<o;i++){s+=a*vn(x,y);t+=a;a*=.5;x=x*2.03+17.1;y=y*2.03+5.3;}return s/t;};
export const SITES={camp:{x:-420,z:180,r:74,f:60,h:15,name:'Greywatch Camp'},village:{x:-30,z:-60,r:70,f:60,h:6.5,name:'Aldermere'},castle:{x:-800,z:-330,r:86,f:120,h:58,name:'Castle Creed'},rival:{x:820,z:-430,r:86,f:120,h:60,name:'Blackmoor Keep'},fort:{x:430,z:170,r:58,f:60,h:13,name:'Raider Fort'},farm:{x:-380,z:590,r:62,f:60,h:10,name:'Hollow Farm'},beacon:{x:-190,z:350,r:13,f:95,h:50,name:'Raven Beacon'},mill:{x:-640,z:480,r:16,f:60,h:26,name:'Old Mill'}};
export const RIVER=[[260,-1260],[180,-900],[-20,-620],[20,-360],[118,-150],[122,60],[40,260],[70,470],[260,600],[300,820],[180,1040],[220,1260]];
export const LAKE={x:330,z:660,r:125};
export const ROADS=[[[-420,180],[-352,150],[-290,70],[-190,-10],[-100,-40],[-30,-34],[60,-2],[96,0]],[[146,0],[210,16],[300,80],[372,140],[430,170]],[[-420,110],[-440,40],[-520,-70],[-600,-190],[-700,-270],[-800,-255]],[[-350,196],[-300,238],[-262,300],[-215,332],[-192,344]],[[-424,250],[-440,340],[-400,450],[-384,540]],[[-440,340],[-540,400],[-625,462]],[[430,120],[470,20],[560,-120],[700,-300],[820,-352]],[[-34,-130],[-60,-240],[-150,-420],[-140,-640],[-240,-900]],[[-384,650],[-300,760],[-120,820],[90,860]]];
const segD=(x,z,L)=>{let b=1e9;for(let i=0;i<L.length-1;i++){const [ax,az]=L[i],[bx,bz]=L[i+1],dx=bx-ax,dz=bz-az,t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz),0,1),q=(x-ax-dx*t)**2+(z-az-dz*t)**2;if(q<b)b=q;}return Math.sqrt(b);};
/* round the corners */
const curve=L=>{for(let k=0;k<3;k++){const o=[L[0]];for(let i=0;i<L.length-1;i++){const a=L[i],b=L[i+1];o.push([a[0]*.75+b[0]*.25,a[1]*.75+b[1]*.25],[a[0]*.25+b[0]*.75,a[1]*.25+b[1]*.75]);}o.push(L[L.length-1]);L=o;}return L;};
export const RV=curve(RIVER),RD=ROADS.map(curve);
const bbox=L=>{let a=1e9,b=-1e9,c=1e9,d=-1e9;for(const p of L){a=Math.min(a,p[0]);b=Math.max(b,p[0]);c=Math.min(c,p[1]);d=Math.max(d,p[1]);}return[a,b,c,d];};const RB=RD.map(bbox);
export const riverD=(x,z)=>Math.min(segD(x,z,RV)-13-4*vn(x*.012,z*.012),Math.hypot(x-LAKE.x,z-LAKE.z)-LAKE.r*(.8+.4*vn(x*.011+9,z*.011)));
export const roadD=(x,z,m=40)=>{let b=m;for(let i=0;i<RD.length;i++){const q=RB[i];if(x<q[0]-m||x>q[1]+m||z<q[2]-m||z>q[3]+m)continue;b=Math.min(b,segD(x,z,RD[i]));}return b;};
export const H=new Float32Array(N*N),MASK=new Uint8Array(MN*MN*4),FOR=new Float32Array(N*N);
const raw=(x,z)=>{const e=Math.max(Math.abs(x),Math.abs(z)),m=ss(820,1230,e+90*(fbm(x*.004,z*.004,3)-.5)*2);let h=6+34*Math.pow(fbm(x*.0021+4,z*.0021+7,5),1.55)*1.6+5*(fbm(x*.012,z*.012,3)-.5);if(m<=0)return h;const r=1-Math.abs(2*fbm(x*.0036+31,z*.0036+11,5)-1),r2=1-Math.abs(2*fbm(x*.013+5,z*.013+77,4)-1);return h+m*(55+215*r*r+(62*r2*r2+16*(fbm(x*.05,z*.05,3)-.5))*ss(.05,.6,m));};
export async function shape(tick){
  for(let j=0;j<N;j++){for(let i=0;i<N;i++){const x=-HALF+i*CELL,z=-HALF+j*CELL;let h=raw(x,z);const d=riverD(x,z);const b=ss(120,8,d);h=lerp(h,2.4+1.4*fbm(x*.02,z*.02,2),b*.92);for(const k in SITES){const s=SITES[k],q=Math.hypot(x-s.x,z-s.z);if(q<s.r+s.f)h=lerp(s.h,h,ss(s.r,s.r+s.f,q));}if(d<9)h=lerp(h,-3.4,ss(9,-9,d));const bd=Math.min(segD(x,z,[[62,0],[92,0]]),segD(x,z,[[150,0],[182,0]]));if(bd<24)h=lerp(4.6,h,ss(5,24,bd));H[j*N+i]=h;}if(j%60===0)await tick(j/N);}
  /* roads: level them a little so they ride smoothly */
  const H0=H.slice();for(let j=2;j<N-2;j++)for(let i=2;i<N-2;i++){const x=-HALF+i*CELL,z=-HALF+j*CELL,d=roadD(x,z,14);if(d>=12||H0[j*N+i]<1.2)continue;let s=0;for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++)s+=H0[(j+a)*N+i+b];H[j*N+i]=lerp(s/25,H0[j*N+i],ss(4,12,d));}
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=-HALF+i*CELL,z=-HALF+j*CELL;let f=ss(.50,.60,fbm(x*.0052+50,z*.0052+23,4));const e=Math.max(Math.abs(x),Math.abs(z));f=Math.max(f,ss(850,980,e)*ss(.34,.5,fbm(x*.01,z*.01,3)));for(const k in SITES){const s=SITES[k];f*=ss(s.r+8,s.r+46,Math.hypot(x-s.x,z-s.z));}f*=ss(8,26,riverD(x,z));f*=1-ss(150,210,H[j*N+i]);FOR[j*N+i]=f;}
  for(let j=0;j<MN;j++){const z=-HALF+j*2;for(let i=0;i<MN;i++){const x=-HALF+i*2,k=(j*MN+i)*4;const n=vn(x*.12,z*.12)-.5;let d=1-ss(1.9,3.9,roadD(x,z,8)+n*1.7);for(const q of ['camp','fort'])d=Math.max(d,(1-ss(26,58,Math.hypot(x-SITES[q].x,z-SITES[q].z)+n*22))*.80);d=Math.max(d,(1-ss(16,40,Math.hypot(x-SITES.village.x,z-SITES.village.z-24)+n*16))*.85);for(const q of ['castle','rival'])d=Math.max(d,(1-ss(48,62,Math.hypot(x-SITES[q].x,z-SITES[q].z)+n*8))*.9);d=Math.max(d,(1-ss(4,9,Math.hypot(x-SITES.beacon.x,z-SITES.beacon.z)+n*4)));const w=riverD(x,z);d=Math.max(d,(1-ss(0,5.5,w+n*3))*.95);
      const fx=x-SITES.farm.x,fz=z-SITES.farm.z;let wh=0;if((fx>34&&fx<150&&fz>-70&&fz<40)||(fx<-34&&fx>-140&&fz>-30&&fz<80))wh=1;const vx=x+30,vz=z+60;if(vx<-78&&vx>-190&&vz<-20&&vz>-120)wh=1;wh*=ss(4,7,roadD(x,z,9));MASK[k]=d*255;MASK[k+1]=FOR[Math.min(N-1,j>>1)*N+Math.min(N-1,i>>1)]*255;MASK[k+2]=wh*255;MASK[k+3]=255;}if(j%120===0)await tick(1+j/MN);}
}
export function terrain(x,z){let u=(x+HALF)/CELL,v=(z+HALF)/CELL;if(u<0||v<0||u>=N-1||v>=N-1)return 200;const i=u|0,j=v|0;u-=i;v-=j;const k=j*N+i,a=H[k],b=H[k+1],c=H[k+N],d=H[k+N+1];return u+v<1?a+(b-a)*u+(c-a)*v:d+(c-d)*(1-u)+(b-d)*(1-v);}
export const maskAt=(x,z,c)=>MASK[(clamp(Math.round((z+HALF)/2),0,MN-1)*MN+clamp(Math.round((x+HALF)/2),0,MN-1))*4+c]/255;
export const forest=(x,z)=>FOR[clamp(Math.round((z+HALF)/CELL),0,N-1)*N+clamp(Math.round((x+HALF)/CELL),0,N-1)];
export const slope=(x,z)=>Math.hypot(terrain(x+2,z)-terrain(x-2,z),terrain(x,z+2)-terrain(x,z-2))/4;

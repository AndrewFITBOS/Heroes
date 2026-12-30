// Small helpers shared by everything
import * as THREE from 'three';
export const V3=THREE.Vector3;
export const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x);};
export function rng(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
export const pick=a=>a[Math.random()*a.length|0];
export const ang=a=>{a=(a+Math.PI)%6.28318530718;return (a<0?a+6.28318530718:a)-Math.PI;};

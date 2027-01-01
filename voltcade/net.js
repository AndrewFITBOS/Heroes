// Voltcade's own friends, party, chat and voice. The party stays together while people move between games.
// Players connect straight to each other through PeerJS. Same workings as the friends inside each game, with its own codes.
let PFX='',GN='',MAX=4,XC=()=>({}),CX=()=>({}),CF=g=>g;
/** each game says its own prefix, name, party size, card details and settings checks */
export function setup(o){PFX=o.pfx;GN=o.name;MAX=o.max||4;XC=o.card||XC;CX=o.clean||CX;CF=o.cfg||CF;NET.cfg=CF({});}
const CH='ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const cleanName=n=>cleanText(String(n||'').replace(/[^A-Za-z0-9_ -]/g,'').trim().slice(0,14)).replace(/\*/g,'x');
const BAD=['fuck','shit','bitch','asshole','ass','dick','pussy','bastard','slut','whore','cunt','fag','faggot','nigg','nigger','nigga','retard','cock','kys'];
export function cleanText(t){t=String(t||'').replace(/[<>]/g,'').slice(0,140);for(const w of BAD)t=t.replace(new RegExp('\\b'+w.split('').join('[\\W_]?')+'(s|es|ed|ing|er|y)?\\b','gi'),m=>m[0]+'*'.repeat(Math.max(1,m.length-1)));return t.trim();}
export const okCode=c=>/^[A-HJKMNP-Z2-9]{6}$/.test(c||'');
export const NET={on:false,why:'',peer:null,code:'',links:new Map(),status:new Map(),host:null,party:[],cfg:{},voice:{on:true,mute:false,stream:null,calls:new Map(),aud:new Map(),muted:new Set(),talk:new Map()},inMatch:false,ev:{},dms:new Map(),invites:[],reqs:[]};
let SV,save;const ev=(n,...a)=>NET.ev[n]&&NET.ev[n](...a);
export const isHost=()=>!NET.host,inParty=()=>NET.party.length>1,me=()=>NET.code;
const card=()=>({c:NET.code,n:SV.name,l:SV.level,...XC(SV)});
const cc=p=>({c:okCode(p&&p.c)?p.c:'',n:cleanName(p&&p.n)||'Player',l:Math.min(999,Math.max(1,+(p&&p.l)||1)),...CX(p||{})});
const isFriend=c=>SV.friends.some(f=>f.c===c);
function send(l,m){try{if(l&&l.open)l.send(m);}catch(e){}}
export function to(c,m){send(NET.links.get(c),m);}
/** everyone in the party except me; non-hosts go through the host */
export function cast(m){if(!inParty())return;if(isHost()){for(const p of NET.party)if(p.c!==NET.code)to(p.c,m);}else to(NET.host,{t:'relay',m});}
export const toHost=m=>{if(!isHost())to(NET.host,m);};
export async function start(sv,saveFn){SV=sv;save=saveFn;if(!okCode(SV.code)){SV.code='';const r=crypto.getRandomValues(new Uint32Array(6));for(const x of r)SV.code+=CH[x%CH.length];save();}
  NET.code=SV.code;NET.party=[card()];if(typeof RTCPeerConnection==='undefined'||(!window.__FakePeer&&(window.claude||/claude/i.test(location.hostname)))){NET.why='blocked';ev('ui');return;}
  try{if(!window.__FakePeer&&!window.Peer)await new Promise((ok,no)=>{const s=document.createElement('script');s.src='../creed/lib/peerjs.min.js';s.onload=ok;s.onerror=no;document.head.appendChild(s);});open();}catch(e){NET.why='offline';ev('ui');}}
let tries=0;
function open(){const P=window.__FakePeer||window.Peer;let p;try{p=new P(PFX+NET.code,{debug:0});}catch(e){NET.why='blocked';ev('ui');return;}NET.peer=p;
  p.on('open',()=>{NET.on=true;NET.why='';tries=0;ev('ui');sweep();});
  p.on('error',e=>{const t=e&&e.type;if(t==='peer-unavailable'){const m=new RegExp(PFX+'([A-Z0-9]{6})').exec(e.message||'');if(m){NET.status.delete(m[1]);if(pend.has(m[1])){const f=pend.get(m[1]);pend.delete(m[1]);f(null);}}ev('ui');return;}
    if(t==='unavailable-id'){NET.why='twice';ev('ui');setTimeout(()=>{try{p.destroy();}catch(e){}open();},9000);return;}
    if(t==='browser-incompatible'){NET.why='blocked';ev('ui');return;}NET.on=false;NET.why='offline';ev('ui');if(tries++<20)setTimeout(()=>{if(NET.peer===p&&!NET.on){try{p.destroy();}catch(e){}open();}},Math.min(30000,3000*tries));});
  p.on('disconnected',()=>{setTimeout(()=>{try{if(!p.destroyed)p.reconnect();}catch(e){}},1500);});
  p.on('connection',l=>{l.on('open',()=>{});l.on('data',m=>recv(l,m));l.on('close',()=>gone(l));l.on('error',()=>gone(l));});
  p.on('call',c=>{const id=String(c.peer).slice(PFX.length);if(!NET.party.some(p=>p.c===id)){c.close();return;}mic().then(s=>{c.answer(s||undefined);hear(c,id);});});}
const pend=new Map();
/** open (or reuse) a link to someone's code; resolves null if they are not online */
export function link(c){const l=NET.links.get(c);if(l&&l.open)return Promise.resolve(l);if(!NET.on||!NET.peer||c===NET.code)return Promise.resolve(null);
  return new Promise(ok=>{let done=false;const fin=v=>{if(done)return;done=true;pend.delete(c);ok(v);};pend.set(c,fin);let k;try{k=NET.peer.connect(PFX+c,{serialization:'json',reliable:true});}catch(e){return fin(null);}if(!k)return fin(null);
    k.on('open',()=>{NET.links.set(c,k);k.code=c;send(k,{t:'hi',p:card(),st:stat()});fin(k);ev('ui');});k.on('data',m=>recv(k,m));k.on('close',()=>gone(k));k.on('error',()=>gone(k));setTimeout(()=>fin(null),9000);});}
const stat=()=>({m:NET.inMatch?1:0,n:NET.party.length});
export function sweep(){for(const f of SV.friends)link(f.c);for(const o of SV.sent||[])link(o).then(l=>{if(l)send(l,{t:'freq',p:card()});});}
setInterval(()=>{if(SV&&NET.on)sweep();},25000);
export function pushStat(){if(!SV)return;for(const f of SV.friends)to(f.c,{t:'st',st:stat(),p:card()});if(isHost()){NET.party[0]=card();sync();}else to(NET.host,{t:'card',p:card()});}
function gone(l){const c=l.code;if(!c||NET.links.get(c)!==l)return;NET.links.delete(c);NET.status.delete(c);if(NET.host===c)headless(c);
  else if(isHost()&&NET.party.some(p=>p.c===c)){const p=NET.party.find(p=>p.c===c);NET.party=NET.party.filter(p=>p.c!==c);ev('toast',p.n+' left your party');ev('left',c);cast({t:'left',c});sync();}ev('ui');}
let calls=0;/* leaving or joining on purpose stops any regrouping */
function headless(c){const my=++calls;const L=NET.party.filter(p=>p.c!==c),old=name(c);NET.host=null;NET.party=[card()];const n=L[0]&&L[0].c;
  if(L.length<2||!n){hang();ev('toast',old+' left, so you are on your own again.');ev('ui');return;}
  if(n===NET.code)ev('toast',old+' left. You lead the party now.');else{ev('toast',old+' left. '+L[0].n+' leads the party now.');let k=0;const go=()=>{if(my!==calls||inParty()||NET.host||k++>10)return;link(n).then(l=>{if(l&&my===calls&&!inParty()){joining=n;send(l,{t:'join',p:card()});}});setTimeout(go,2500);};setTimeout(go,900);}ev('ui');}
function sync(){for(const p of NET.party)if(p.c!==NET.code)to(p.c,{t:'party',list:NET.party,cfg:NET.cfg});ev('ui');ring();}
export function setCfg(o){Object.assign(NET.cfg,o);if(isHost()&&inParty())sync();else ev('ui');}
const LIM=new Map();function flood(c,n=12){const t=performance.now(),a=(LIM.get(c)||[]).filter(x=>t-x<6000);a.push(t);LIM.set(c,a);return a.length>n;}
function recv(l,m){if(!m||typeof m!=='object')return;
  if(m.t==='hi'){const p=cc(m.p);if(!p.c||String(l.peer).slice(PFX.length)!==p.c){try{l.close();}catch(e){}return;}l.code=p.c;NET.links.set(p.c,l);NET.status.set(p.c,{...m.st,p});if(!m.r)send(l,{t:'hi',r:1,p:card(),st:stat()});upd(p);ev('ui');return;}
  const c=l.code;if(!c)return;
  switch(m.t){
   case 'st':{const p=cc(m.p);NET.status.set(c,{m:m.st&&m.st.m?1:0,n:+(m.st&&m.st.n)||1,p});upd(p);ev('ui');return;}
   case 'freq':{const p=cc(m.p);if(p.c!==c||SV.blocked.includes(c)||flood(c,4))return;if(isFriend(c)){send(l,{t:'fok',p:card()});return;}if(SV.sent.includes(c)){befriend(p);send(l,{t:'fok',p:card()});return;}if(!NET.reqs.some(r=>r.c===c)){NET.reqs.push(p);ev('toast',p.n+' wants to be friends. Open Friends to answer.');}ev('ui');return;}
   case 'fok':{if(SV.sent.includes(c)){befriend(cc(m.p));ev('toast','You and '+cc(m.p).n+' are friends now');}return;}
   case 'dm':{if(!isFriend(c)||flood(c))return;const x=cleanText(m.x);if(!x)return;log(c,{me:0,x});ev('dm',c,x);return;}
   case 'inv':{if(!isFriend(c)||flood(c,5))return;NET.invites=NET.invites.filter(i=>i.c!==c);NET.invites.push({c,n:name(c),j:okCode(m.j)?m.j:c,t:Date.now()});ev('invite',c);ev('ui');return;}
   case 'join':{const p=cc(m.p);if(p.c!==c||SV.blocked.includes(c))return;if(NET.host===c)headless(c);/* the leader refreshed the page */if(!isHost()){send(l,{t:'nojoin',why:'at',c:NET.host});return;}if(NET.inMatch){send(l,{t:'nojoin',why:'match'});return;}if(NET.party.length>=MAX){send(l,{t:'nojoin',why:'full'});return;}NET.party=NET.party.filter(q=>q.c!==c);NET.party.push(p);ev('toast',p.n+' joined your party');sync();return;}
   case 'nojoin':if(joining!==c)return;if(m.why==='at'&&okCode(m.c)&&m.c!==NET.code){join(m.c);return;}ev('toast',m.why==='match'?'They are in a match right now. Try again after it.':'That party is full or busy.');joining=null;return;
   case 'party':{if(joining===c){joining=null;NET.host=c;}if(NET.host!==c||!Array.isArray(m.list))return;NET.party=m.list.slice(0,MAX).map(cc);NET.cfg=CF(m.cfg||{});if(!NET.party.some(p=>p.c===NET.code)){NET.host=null;NET.party=[card()];hang();ev('toast','You left the party');}ev('ui');ring();return;}
   case 'card':if(isHost()){const i=NET.party.findIndex(p=>p.c===c);if(i>0){NET.party[i]={...cc(m.p),c};sync();}}return;
   case 'leave':if(isHost()){NET.party=NET.party.filter(p=>p.c!==c);ev('left',c);cast({t:'left',c});sync();}return;
   case 'bye':if(NET.host===c)headless(c);return;
   case 'kick':if(NET.host===c){NET.host=null;NET.party=[card()];hang();ev('toast','You were removed from the party');ev('ui');}return;
   case 'relay':if(isHost()&&NET.party.some(p=>p.c===c)&&m.m&&typeof m.m==='object'){const x={...m.m,f:c};for(const p of NET.party)if(p.c!==c&&p.c!==NET.code)to(p.c,x);game(x,c);}return;
   default:if(NET.party.some(p=>p.c===c))game(m,isHost()?c:(m.f||c));}}
function game(m,c){if(!NET.party.some(p=>p.c===c))return;if(m.t==='chat'){if(flood('p'+c))return;const x=cleanText(m.x);if(x)ev('chat',name(c),x,c);return;}if(m.t==='tk'){NET.voice.talk.set(c,m.on?1:0);ev('talk');return;}ev('game',m,c);}
export const name=c=>c===NET.code?SV.name:((NET.party.find(p=>p.c===c)||SV.friends.find(f=>f.c===c)||{}).n||'Player');
function upd(p){const f=SV.friends.find(f=>f.c===p.c);if(f&&(f.n!==p.n||f.l!==p.l)){f.n=p.n;f.l=p.l;save();}}
function befriend(p){if(!p.c||isFriend(p.c)||SV.friends.length>=100)return;SV.friends.push({c:p.c,n:p.n,l:p.l});SV.sent=SV.sent.filter(c=>c!==p.c);NET.reqs=NET.reqs.filter(r=>r.c!==p.c);save();ev('ui');}
function log(c,o){const a=NET.dms.get(c)||[];a.push(o);if(a.length>60)a.shift();NET.dms.set(c,a);if(!o.me)o.nw=1;}
/* ---------- buttons ---------- */
export async function addFriend(code){code=String(code||'').toUpperCase().replace(/[^A-Z0-9]/g,'');if(!okCode(code))return'Friend codes have 6 letters and numbers.';if(code===NET.code)return'That is your own code.';if(isFriend(code))return'You are already friends.';if(!NET.on)return msg();SV.blocked=SV.blocked.filter(b=>b!==code);const r=NET.reqs.find(r=>r.c===code);if(r){accept(code);return'';}if(!SV.sent.includes(code)){SV.sent.push(code);if(SV.sent.length>20)SV.sent.shift();save();}const l=await link(code);if(l){send(l,{t:'freq',p:card()});return'Request sent!';}return'They are offline. Your request will reach them when you are both online.';}
export function accept(c){const r=NET.reqs.find(r=>r.c===c);if(!r)return;befriend(r);link(c).then(l=>send(l,{t:'fok',p:card()}));/* so they see it even if they asked long ago */link(c).then(l=>send(l,{t:'freq',p:card()}));}
export function decline(c){NET.reqs=NET.reqs.filter(r=>r.c!==c);ev('ui');}
export function unfriend(c,block){SV.friends=SV.friends.filter(f=>f.c!==c);if(block&&!SV.blocked.includes(c))SV.blocked.push(c);save();ev('ui');}
export function dm(c,x){x=cleanText(x);if(!x)return false;const l=NET.links.get(c);if(!l||!l.open)return false;send(l,{t:'dm',x});log(c,{me:1,x});ev('ui');return true;}
export function invite(c){const l=NET.links.get(c);if(!l||!l.open)return'They are offline.';send(l,{t:'inv',j:NET.host||NET.code});return'Invite sent';}
let joining=null;
export async function join(code){code=String(code||'').toUpperCase().replace(/[^A-Z0-9]/g,'');NET.invites=NET.invites.filter(i=>i.c!==code);if(!okCode(code))return'Party codes have 6 letters and numbers.';if(code===NET.code)return'That is your own code. Give it to a friend.';if(!NET.on)return msg();leave();const l=await link(code);if(!l)return'Could not find that party. Check the code and that they are online.';joining=code;send(l,{t:'join',p:card()});return'';}
export function leave(){calls++;joining=null;if(NET.host){to(NET.host,{t:'leave'});NET.host=null;}else if(inParty())for(const p of NET.party)if(p.c!==NET.code)to(p.c,{t:'bye'});NET.party=[card()];hang();ev('ui');}
export function kick(c){if(!isHost())return;to(c,{t:'kick'});NET.party=NET.party.filter(p=>p.c!==c);sync();}
export function chat(x){x=cleanText(x);if(!x||!inParty())return;cast({t:'chat',x});ev('chat',SV.name,x,NET.code);}
export const msg=()=>NET.why==='blocked'?'Friends work on the website version of '+GN+'. This copy cannot connect players to each other.':NET.why==='twice'?GN+' is open in another tab or device with this account. Close that one first.':NET.why==='offline'?'Could not reach the friends service. Check your internet.':NET.on?'':'Connecting…';
/* ---------- voice ---------- */
const V=NET.voice;let mp=null,ax=null;
export function mic(){if(V.stream||!V.on)return Promise.resolve(V.on?V.stream:null);if(mp)return mp;if(!navigator.mediaDevices)return Promise.resolve(null);return mp=navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}}).then(s=>{V.stream=s;s.getAudioTracks()[0].enabled=!V.mute;meter(s);mp=null;ev('ui');return s;}).catch(()=>{V.denied=true;mp=null;ev('ui');return null;});}
function meter(s){try{ax=ax||new AudioContext();const a=ax.createAnalyser();a.fftSize=512;ax.createMediaStreamSource(s).connect(a);const d=new Uint8Array(512);let on=0,q=0;V.mt=setInterval(()=>{a.getByteTimeDomainData(d);let m=0;for(const x of d)m=Math.max(m,Math.abs(x-128));if(m>9&&!V.mute)q=5;else q--;const n=q>0?1:0;if(n!==on){on=n;V.talk.set(NET.code,n);cast({t:'tk',on:n});ev('talk');}},120);}catch(e){}}
function hear(c,id){V.calls.set(id,c);c.on('stream',s=>{let a=V.aud.get(id);if(!a){a=document.createElement('audio');a.autoplay=true;V.aud.set(id,a);document.body.appendChild(a);}a.srcObject=s;a.muted=V.muted.has(id)||!V.on;a.play().catch(()=>{});});c.on('close',()=>drop(id));c.on('error',()=>drop(id));}
function drop(id){V.calls.delete(id);const a=V.aud.get(id);if(a){a.srcObject=null;a.remove();V.aud.delete(id);}V.talk.delete(id);ev('talk');}
/** call everyone in the party whose code sorts after mine, so each pair has one call */
function ring(){const ids=NET.party.map(p=>p.c);for(const id of [...V.calls.keys()])if(!ids.includes(id)){try{V.calls.get(id).close();}catch(e){}drop(id);}if(!inParty()||!V.on)return;mic().then(s=>{if(!s)return;for(const id of ids)if(id>NET.code&&!V.calls.has(id)){try{const c=NET.peer.call(PFX+id,s);if(c)hear(c,id);}catch(e){}}});}
setInterval(()=>{if(SV&&inParty())ring();},6000);
function hang(){for(const [id,c] of [...V.calls]){try{c.close();}catch(e){}drop(id);}if(V.stream){V.stream.getTracks().forEach(t=>t.stop());V.stream=null;clearInterval(V.mt);}}
export function voice(o){if('on'in o){V.on=o.on;for(const a of V.aud.values())a.muted=!V.on;if(!V.on)hang();else ring();}if('mute'in o){V.mute=o.mute;if(V.stream)V.stream.getAudioTracks()[0].enabled=!V.mute;}if(o.player){V.muted.has(o.player)?V.muted.delete(o.player):V.muted.add(o.player);const a=V.aud.get(o.player);if(a)a.muted=V.muted.has(o.player);}ev('ui');}

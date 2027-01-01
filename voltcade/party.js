// The Voltcade party: see who is online, invite them, and move between games together
import * as N from './net.js'; const { NET } = N;
/* $, GAMES, now, frame, el and invite come from app.js */
const KEY = 'voltcade_me_v1', DEF = { v: 1, name: '', level: 1, code: '', friends: [], sent: [], blocked: [] };
let SV; try { SV = { ...DEF, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch (e) { SV = { ...DEF }; }
for (const k of ['friends', 'sent', 'blocked']) if (!Array.isArray(SV[k])) SV[k] = [];
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(SV)); } catch (e) {} };
/* the first time, use the name you already have in one of the games */
if (!SV.name) { for (const k of ['stormfall_save_v1', 'heroes_save_v1', 'matwars_save_v1', 'creed_save_v1']) { try { const n = N.cleanName(JSON.parse(localStorage.getItem(k) || '{}').name); if (n.length > 1 && !/^(Player|Hero|Rookie|Soldier)$/.test(n)) { SV.name = n; break; } } catch (e) {} } SV.name = SV.name || 'Player ' + (10 + Math.random() * 90 | 0); save(); }
const gameOf = id => GAMES.find(g => g.id === id), leader = () => NET.party[0] || {};
let room = '', busy = 0, err = '', CHAT = [];
N.setup({ pfx: 'voltcade-v1-', name: 'Voltcade', max: 8, card: () => ({ g: now ? now.id : '', r: room, m: busy }), clean: p => ({ g: gameOf(p.g) ? p.g : '', r: /^[A-Z0-9]{5,6}$/.test(p.r || '') ? p.r : '', m: p.m ? 1 : 0 }), cfg: () => ({}) });

/* ---------- talking to the game that is open, so friends land in the same room in it ---------- */
/* Stormfall keeps its parts to itself, so this presses the buttons on its own Play with friends screen */
function storm(w) {
  const q = s => w.document.querySelector(s), body = q('#mpBody'), lob = q('#lobby'); if (!body || !lob || !q('#mpBtn')) return null;
  const cd = q('#mpBody .mpcode'), code = cd ? cd.textContent.trim() : '', host = !!q('#mpStart'), vb = q('#mpVoice'), on = !vb || / On$/.test(vb.textContent.trim());
  const open = n => { if (q('#mpModal').classList.contains('hidden')) q('#mpBtn').click(); const i = q('#mpName'); if (i && !i.value.trim()) { i.value = n; i.dispatchEvent(new w.Event('input')); } };
  return { ready: !lob.classList.contains('hidden') || !!code, room: host ? code : '', busy: lob.classList.contains('hidden') ? 1 : 0, at: c => !host && code === c, von: () => on,
    host(n) { open(n); const b = q('#mpCreate'); if (b) b.click(); }, join(c, n) { const l = q('#mpLeave'); if (l) l.click(); open(n); const i = q('#mpCode'); if (i) { i.value = c; q('#mpJoin').click(); } },
    voice(v) { if (!vb) return false; if (on !== v) vb.click(); } };
}
function bridge() {
  let w; try { w = frame && frame.contentWindow; if (!w || !w.document) return null; } catch (e) { return null; }
  if (!now) return null;
  const A = { creed: '__C', matwars: '__W', heroes: '__H' }[now.id], x = A && w[A];
  if (x && x.N && x.NET && x.NET.code) return { ready: x.NET.on, room: x.NET.host ? '' : x.NET.code, busy: !!x.NET.inMatch, at: c => x.NET.host === c, host() {}, join: c => x.N.join(c), von: () => x.NET.voice.on, voice(on) { if (x.NET.voice.on !== on) x.N.voice({ on }); } };
  if (now.id === 'stormfall') return storm(w);
  return null;
}
let nextJoin = 0, goes = 0, hosted = 0, joinedKey = '', quiet = false, had = true;
function tick() {
  const b = bridge(), was = room + busy, L = leader(), me = NET.code; busy = b && b.busy ? 1 : 0;
  if (!b) room = ''; else if (!N.inParty()) { room = ''; hosted = 0; if (quiet && b.voice(had) !== false) quiet = false; }
  else {
    if (!quiet) { had = b.von(); quiet = true; } b.voice(false);/* the party already talks through Voltcade, so nobody is heard twice */
    if (N.isHost()) { if (b.ready && !b.room && !b.busy && hosted < 3 && Date.now() > nextJoin) { hosted++; nextJoin = Date.now() + 12000; b.host(SV.name); } if (b.room) hosted = 9; room = b.ready ? b.room : ''; }
    else {
      room = ''; const k = L.g + L.r; if (!L.r) { joinedKey = ''; goes = 0; }
      if (b.ready && L.g === now.id && L.r) { if (b.at(L.r)) joinedKey = k; else if (joinedKey !== k && !L.m && !b.busy && goes < 4 && Date.now() > nextJoin) { goes++; nextJoin = Date.now() + 9000; b.join(L.r, SV.name); } }
    }
  }
  if (room + busy !== was) { N.pushStat(); draw(); }
}
setInterval(tick, 1200);

/* ---------- moving together: where the leader goes, the party goes ---------- */
let follow = '', seenLead = '';
function check() {
  const on = N.inParty(), L = leader(), lead = on && !N.isHost();
  if (!lead) { follow = ''; seenLead = ''; return; }
  const k = L.c + ':' + L.g; if (k === follow) return; const first = seenLead !== L.c; follow = k; seenLead = L.c; joinedKey = ''; nextJoin = goes = hosted = 0;
  const g = gameOf(L.g); if (!g) { if (!first) say(L.n + ' is picking a game'); return; } if (now && now.id === g.id) return;
  const b = bridge(); if (b && b.busy) { card(L.n + ' picked ' + g.name + '. Go too?', 'Go', () => { location.hash = g.id; }, 'Stay here').classList.add('go'); return; }
  say(L.n + ' picked ' + g.name); location.hash = g.id;
}
addEventListener('vcgame', () => { goes = hosted = 0; document.querySelectorAll('.card.go').forEach(c => c.remove()); room = ''; busy = 0; joinedKey = ''; nextJoin = 0; quiet = false; setTimeout(() => { N.pushStat(); draw(); if (N.inParty() && !N.isHost() && now && leader().g !== now.id) N.cast({ t: 'went', g: now.id }); }); });

/* ---------- small cards over whatever is on screen ---------- */
/* keep the cards on top of everything, and inside an open window so they can still be tapped */
function top_() { const c = $('cards'), d = document.querySelector('dialog[open]') || document.body; try { if (c.matches(':popover-open')) c.hidePopover(); } catch (e) {} if (c.parentNode !== d) d.append(c); try { c.showPopover(); } catch (e) {} }
for (const d of document.querySelectorAll('dialog')) d.addEventListener('close', () => { if ($('cards').children.length) top_(); });
new MutationObserver(() => { if (!$('cards').children.length) try { $('cards').hidePopover(); } catch (e) {} }).observe($('cards'), { childList: true });
function say(t) { const d = el('div', 'card', t); $('cards').append(d); top_(); while ($('cards').children.length > 4) $('cards').firstChild.remove(); setTimeout(() => d.remove(), 5200); }
function card(t, yes, fn, no) { const d = el('div', 'card ask'), y = el('button', 'solid', yes), n = el('button', '', no || 'No'); d.append(el('span', '', t), y, n); y.onclick = () => { d.remove(); fn(); }; n.onclick = () => { d.remove(); if (d.no) d.no(); if (frame) frame.focus(); }; $('cards').append(d); top_(); setTimeout(() => d.remove(), 45000); return d; }

/* ---------- the friends window ---------- */
const btn = (t, fn, cls) => { const b = el('button', cls || '', t); b.type = 'button'; b.onclick = fn; return b; };
const row = (a, b, ...k) => { const r = el('div', 'row'), w = el('div'); w.append(el('b', '', a), el('small', '', b)); r.append(w, ...k.filter(Boolean)); return r; };
const form = (id, ph, label, max, fn) => { const f = el('form', 'line'), i = el('input'); i.id = id; i.placeholder = ph; i.maxLength = max; i.autocomplete = 'off'; i.setAttribute('aria-label', ph); const b = el('button', '', label); f.append(i, b); f.onsubmit = e => { e.preventDefault(); const v = i.value; i.value = ''; fn(v); }; return f; };
const doing = p => p && p.g ? (p.m ? 'In a match in ' : 'In ') + gameOf(p.g).name : 'Picking a game';
let sure = '';
function draw() {
  const inP = N.inParty(), host = N.isHost(), on = SV.friends.filter(f => NET.status.has(f.c)), B = $('badge'); const nB = NET.reqs.length + NET.invites.length || (inP ? NET.party.length : on.length);
  B.hidden = !nB; B.textContent = nB; $('tab').classList.toggle('ptd', inP); $('tab').dataset.n = inP ? NET.party.length : '';
  if (!$('party').open) return;
  const ae = document.activeElement, keep = ae && ae.tagName === 'INPUT' ? [ae.id, ae.value, ae.selectionStart] : null;
  $('pMsg').textContent = N.msg(); const P = $('pParty'), F = $('pFriends'), sc = P.querySelector('.log'), V = NET.voice; P.textContent = F.textContent = '';
  /* your party */
  P.append(el('h3', '', inP ? 'Your party: ' + NET.party.length : 'Your party'));
  if (!inP) P.append(el('p', '', 'Just you right now. Invite a friend, and you will stay together in every game until you leave.'));
  else {
    for (const p of NET.party) { const me = p.c === NET.code, fr = SV.friends.some(f => f.c === p.c), r = row(p.n + (me ? ' (you)' : ''), (p === NET.party[0] ? 'Leader. ' : '') + doing(p), !me && !fr && btn('Add friend', async () => { err = await N.addFriend(p.c); draw(); }), !me && btn(V.muted.has(p.c) ? 'Unmute' : 'Mute', () => N.voice({ player: p.c })), !me && host && btn('Remove', () => N.kick(p.c))); if (V.talk.get(p.c)) r.classList.add('talk'); r.dataset.c = p.c; P.append(r); }
    P.append(el('p', '', host ? 'You lead. Pick a game and everybody comes with you.' : leader().n + ' leads and picks the games. You can still open any game yourself.'));
    const L = leader(); if (!host && L.g && (!now || now.id !== L.g)) P.append(btn('Go to ' + gameOf(L.g).name, () => { $('party').close(); location.hash = L.g; }, 'solid'));
    const a = el('div', 'acts'); a.append(btn('My mic: ' + (!V.on ? 'off' : V.denied ? 'blocked' : V.mute ? 'muted' : 'on'), () => { if (!V.on) N.voice({ on: true }); else N.voice({ mute: !V.mute }); }), btn('Voice: ' + (V.on ? 'on' : 'off'), () => N.voice({ on: !V.on })), btn('Leave party', () => { N.leave(); CHAT = []; draw(); })); P.append(a);
    const log = el('div', 'log'); for (const [n, x] of CHAT) { const d = el('div'); d.append(el('b', '', n + ' '), document.createTextNode(x)); log.append(d); } if (!CHAT.length) log.append(el('small', '', 'Party chat')); P.append(log, form('pChat', 'Say something', 'Send', 140, v => N.chat(v))); log.scrollTop = 1e6;
  }
  P.append(btn('Link or QR code', () => { $('party').close(); invite(null, NET.on ? NET.host || NET.code : ''); }));
  /* friends */
  for (const i of NET.invites) F.append(row(i.n, 'wants you in the party', btn('Join', () => accept(i), 'solid'), btn('No', () => { NET.invites = NET.invites.filter(q => q !== i); draw(); })));
  for (const q of NET.reqs) F.append(row(q.n, 'wants to be friends', btn('Accept', () => N.accept(q.c), 'solid'), btn('No', () => N.decline(q.c))));
  F.append(el('h3', '', 'Friends')); const fs = [...SV.friends].sort((a, b) => NET.status.has(b.c) - NET.status.has(a.c) || a.n.localeCompare(b.n));
  for (const f of fs) { const s = NET.status.get(f.c), inn = NET.party.some(p => p.c === f.c); const r = row(f.n, s ? 'Online. ' + doing(s.p) + (s.n > 1 && !inn ? ', party of ' + s.n : '') : 'Offline', s && !inn && btn('Invite', e => { const t = N.invite(f.c); e.target.textContent = t === 'Invite sent' ? 'Sent' : 'Offline'; e.target.disabled = true; setTimeout(draw, 3500); }, 'solid'), btn(sure === f.c ? 'Tap again' : 'Remove', () => { if (sure !== f.c) { sure = f.c; draw(); return; } sure = ''; N.unfriend(f.c); }, 'thin')); if (s) r.classList.add('on'); F.append(r); }
  if (!fs.length) F.append(el('p', '', 'No friends here yet. Swap codes once, or send them your link, and you will see when they are online.'));
  F.append(el('h3', '', 'Add a friend'), form('pAdd', 'Their code', 'Add', 8, async v => { err = 'Looking...'; draw(); err = await N.addFriend(v) || 'You are friends now.'; draw(); }), el('p', 'note', err));
  const c = el('div', 'line code'); c.append(el('b', '', NET.code || '......'), btn('Copy', e => { navigator.clipboard && navigator.clipboard.writeText(NET.code).then(() => { e.target.textContent = 'Copied'; }, () => {}); })); F.append(el('h3', '', 'Your code'), c);
  F.append(el('h3', '', 'Your name'), (() => { const i = el('input'); i.id = 'pName'; i.maxLength = 14; i.value = SV.name; i.autocomplete = 'off'; i.setAttribute('aria-label', 'Your name'); i.onchange = () => { const n = N.cleanName(i.value); if (n.length > 1) { SV.name = n; save(); N.pushStat(); } draw(); }; return i; })(), el('p', 'note', 'Friends see this, so do not use your real full name.'));
  if (keep && $(keep[0])) { const i = $(keep[0]); i.value = keep[1]; i.focus(); try { i.setSelectionRange(keep[2], keep[2]); } catch (e) {} }
}
async function accept(i) { NET.invites = NET.invites.filter(q => q !== i); const r = await N.join(i.j || i.c); if (r) say(r); draw(); }
$('pClose').onclick = () => $('party').close(); addEventListener('vcparty', () => { document.querySelectorAll('.card.inv').forEach(c => c.remove()); N.sweep(); draw(); });
let dT = 0; const later = () => { clearTimeout(dT); dT = setTimeout(() => { check(); draw(); remember(); }, 60); };
Object.assign(NET.ev, { ui: later, toast: say, talk: () => { for (const r of document.querySelectorAll('#pParty .row')) r.classList.toggle('talk', !!NET.voice.talk.get(r.dataset.c)); $('tab').classList.toggle('talk', [...NET.voice.talk].some(([c, v]) => v && c !== NET.code)); },
  invite: c => { const i = NET.invites.find(q => q.c === c); if (!i || $('party').open) return; const d = card(i.n + ' wants you in the party', 'Join', () => accept(i)); d.classList.add('inv'); d.no = () => { NET.invites = NET.invites.filter(q => q !== i); draw(); }; },
  chat: (n, x, c) => { CHAT.push([n, x]); if (CHAT.length > 80) CHAT.shift(); if (!$('party').open && c !== NET.code) say(n + ': ' + x); draw(); },
  game: (m, c) => { if (m.t === 'went' && gameOf(m.g)) { if (!now || now.id !== m.g) card(N.name(c) + ' went to ' + gameOf(m.g).name + '. Go too?', 'Go', () => { location.hash = m.g; }, 'Stay').classList.add('go'); } }, left: () => {} });

/* ---------- links that put someone in a party, and getting back in after a refresh ---------- */
const SS = { get() { try { return JSON.parse(sessionStorage.getItem('voltcade_party') || 'null'); } catch (e) { return null; } }, set(v) { try { v ? sessionStorage.setItem('voltcade_party', JSON.stringify(v)) : sessionStorage.removeItem('voltcade_party'); } catch (e) {} } };
let back0 = SS.get(), ready = false; function remember() { if (!ready) return; SS.set(N.inParty() ? { c: NET.host || (NET.party[1] || {}).c, t: Date.now() } : null); }
const hashCode = () => { const m = /^#join=([A-Za-z0-9]{6})$/.exec(location.hash); return m ? m[1].toUpperCase() : ''; };
async function fromLink() {
  const c = hashCode(); if (!c) return; history.replaceState(null, '', location.pathname + location.search); if (c === NET.code) return;
  card('Join your friend’s party?', 'Join', async () => { for (let i = 0; i < 75 && !NET.on; i++) await new Promise(r => setTimeout(r, 400)); const r = await N.join(c); if (r) say(r); else { say('Joining the party'); N.addFriend(c); } }, 'Not now');
}
addEventListener('hashchange', fromLink);
N.start(SV, save).then(() => { draw(); fromLink(); let k = 0; const t = setInterval(() => { if (!NET.on && k++ < 60) return; clearInterval(t); ready = true; remember(); if (back0 && Date.now() - back0.t < 6e5 && !N.inParty() && NET.on) { let n = 0; const again = () => { if (N.inParty() || NET.host || n++ > 4) return; N.join(back0.c).catch(() => {}); setTimeout(again, 5000); }; again(); } }, 700); });
window.__V = { N, NET, SV, bridge, tick, draw };

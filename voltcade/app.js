'use strict';
const $ = id => document.getElementById(id), HOME = 'https://andrewfitbos.github.io/Heroes/voltcade/';
const store = { get() { try { return localStorage.getItem('voltcade_last'); } catch (e) { return null; } }, set(v) { try { localStorage.setItem('voltcade_last', v); } catch (e) {} } };
const base = /\.github\.io$/.test(location.hostname) ? location.origin + location.pathname.replace(/index\.html$/, '') : HOME;
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
let now = null, frame = null, tipT = 0;

/* ---------- The wall of games ---------- */
function wall() {
  const last = store.get(), w = $('wall'); w.textContent = '';
  for (const g of GAMES) {
    const b = el('button', 'game'); b.id = 'g-' + g.id; b.setAttribute('aria-label', 'Play ' + g.name);
    const img = el('img'); img.src = g.art; img.alt = ''; img.style.objectPosition = g.spot || 'center';
    const t = el('div', 'txt'); t.append(el('div', 'name', g.name), el('span', 'blurb', g.blurb), el('span', 'who', g.players));
    b.append(img, t); if (g.id === last) b.append(el('div', 'last', 'Last played'));
    b.onclick = () => { if (g.out) { store.set(g.id); window.open(g.url, '_blank', 'noopener'); wall(); $('g-' + g.id).focus({ preventScroll: true }); } else location.hash = g.id; }; w.append(b);
  }
  w.append(el('div', 'soon', 'More games soon'));
}

/* ---------- Opening and closing a game. The address decides which is open, so Back works and a link can open one game. ---------- */
function route() {
  const g = GAMES.find(x => x.id === decodeURIComponent(location.hash.slice(1))) || null;
  if (g === now) return;
  if (g && g.out) { store.set(g.id); location.replace(g.url); return; }
  document.querySelectorAll('dialog[open]').forEach(d => d.close());
  if (frame) { frame.remove(); frame = null; }
  const was = now; now = g; dispatchEvent(new Event('vcgame')); $('stage').hidden = !g; $('hub').hidden = !!g; document.title = g ? g.name + ' | Voltcade' : 'Voltcade';
  if (!g) { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); wall(); if (was) $('g-' + was.id)?.focus({ preventScroll: true }); return; }
  store.set(g.id);
  const L = $('load'); L.className = ''; L.style.backgroundImage = `linear-gradient(#15130cb0,#15130cb0),url("${g.art}")`; L.firstElementChild.textContent = g.name;
  const f = frame = el('iframe'); f.title = g.name; f.allow = 'microphone; fullscreen; autoplay; gamepad; clipboard-read; clipboard-write; web-share; screen-wake-lock';
  f.onload = () => { L.className = 'off'; f.focus(); };
  f.src = g.url; $('stage').prepend(f);
  $('tab').classList.add('new'); clearTimeout(tipT); tipT = setTimeout(() => $('tab').classList.remove('new'), 6000);
}
const back = () => { if (frame) frame.focus(); };
const goHome = () => { location.hash = ''; };

/* ---------- Menu inside a game ---------- */
$('tab').onclick = () => { $('menu').querySelector('h2').textContent = now.name; $('mFull').textContent = document.fullscreenElement ? 'Leave full screen' : 'Full screen'; $('menu').showModal(); };
$('mFull').hidden = !document.documentElement.requestFullscreen;
$('mKeep').onclick = () => $('menu').close();
$('mFull').onclick = () => { (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {}); $('menu').close(); };
$('mInvite').onclick = () => { $('menu').close(); $('party').showModal(); dispatchEvent(new Event('vcparty')); };
$('mHome').onclick = goHome;
$('menu').onclose = $('share').onclose = $('party').onclose = back;

/* ---------- Invite: a QR code for the app, or for one game ---------- */
let link = base;
function invite(g, code) {
  link = base + (code ? '#join=' + code : g ? '#' + g.id : '');
  const q = qrcode(0, 'M'); q.addData(link); q.make();
  $('qr').innerHTML = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
  $('sWhat').textContent = code ? 'Point a phone camera at this, or send the link. It opens Voltcade and puts them in your party.' : 'Point a phone camera at this. It opens ' + (g ? g.name + ' in Voltcade.' : 'Voltcade with every game in it.');
  $('sSend').textContent = navigator.share ? 'Send the link' : 'Copy the link'; $('share').showModal();
}
$('invite').onclick = () => { $('party').showModal(); dispatchEvent(new Event('vcparty')); }; $('sClose').onclick = () => $('share').close();
$('sSend').onclick = async () => {
  try {
    if (navigator.share) await navigator.share({ title: 'Voltcade', text: 'Come play on Voltcade', url: link });
    else { await navigator.clipboard.writeText(link); $('sSend').textContent = 'Copied'; }
  } catch (e) { if (e.name !== 'AbortError') $('sWhat').textContent = link; }
};

/* ---------- Putting it on a home screen ---------- */
let ask = null; const inApp = matchMedia('(display-mode:standalone),(display-mode:fullscreen)').matches || navigator.standalone;
const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
if (ios && !inApp) $('install').hidden = false;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; $('install').hidden = false; });
addEventListener('appinstalled', () => { $('install').hidden = true; });
$('install').onclick = async () => {
  if (ask) { ask.prompt(); await ask.userChoice; ask = null; $('install').hidden = true; return; }
  $('hText').textContent = 'Tap the Share button in your browser, then choose Add to Home Screen. Voltcade then opens from its own icon like any other app.'; $('how').showModal();
};
$('hClose').onclick = () => $('how').close();

addEventListener('hashchange', route); wall(); route();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});

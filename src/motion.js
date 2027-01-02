// Mouvement : gestes des icônes, glissement des onglets, passage d'un écran à l'autre.
// Tout est décoratif : sans View Transitions, ou si le téléphone demande moins d'animations, l'écran change d'un coup.
const root = document.documentElement;
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const top = () => [...document.querySelectorAll('.layer')].at(-1);
if (!document.startViewTransition) root.classList.add('plain'); // simple apparition à la place
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------- Icônes : chaque geste a le sien (data-hit, voir style.css) ---------- */
let last = null;
addEventListener('pointerdown', (e) => { last = e.target; }, true);
addEventListener('click', (e) => {
  last = e.target;
  const b = e.target.closest?.('button,a,summary'), svg = b?.querySelector('svg[data-n]');
  if (!svg) return;
  delete b.dataset.hit; void b.offsetWidth; // relance l'animation si on retouche tout de suite
  b.dataset.hit = b.getAttribute('aria-pressed') === 'true' ? 'off' : svg.dataset.n;
  clearTimeout(b.hit); b.hit = setTimeout(() => delete b.dataset.hit, 700);
}, true);

/* ---------- Onglets : le nouveau contenu arrive du côté où il se trouve ---------- */
let clean;
/** what : 'dir' (barre du bas) ou 'sub' (onglets d'une page). */
export function slide(what, from, to) {
  delete root.dataset.dir; delete root.dataset.sub; clearTimeout(clean);
  if (from === to) return;
  root.dataset[what] = to > from ? 'next' : 'prev';
  clean = setTimeout(() => { delete root.dataset[what]; }, 400);
}

/* ---------- Écrans : l'affiche touchée devient la fiche ---------- */
const origins = new WeakMap(); // écran ouvert -> affiche d'où il vient
let busy = false, tapped = null;
/** Image de l'affiche qui ouvre la fiche, déjà chargée : { src } (src vide pour une affiche sans image), ou null. */
export const opening = () => tapped && { src: tapped.currentSrc ?? null };
const coverOf = (el) => (el?.isConnected ? el.closest?.('.tile,.slide,.mini,.card,.ticket,.reco,.to-rate li') : null)?.querySelector('.cover') ?? null;
const name = (el, n) => { if (el) el.style.viewTransitionName = n; };
const PARTS = { '.txt': 'txt', '.watch': 'watch', '.float button': 'shut', '.panel': 'panel' };
const tag = (l, on) => { if (!l) return; name(l, on ? 'layer' : ''); for (const [s, n] of Object.entries(PARTS)) name(l.querySelector(s), on ? n : ''); };
const inView = (el) => { if (!el?.isConnected) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth; };
/** kind : film (depuis l'affiche), sheet (panneau du bas) ou push. fn change l'écran. */
/** must : à faire même si un autre écran arrive (retour arrière) ; sinon un second appui trop rapide est ignoré. */
export function enter(kind, fn, must) {
  if (busy) return must && fn();
  const from = kind === 'film' ? coverOf(last) : null;
  const go = () => { tapped = from; fn(); };
  if (calm() || !document.startViewTransition) { go(); setTimeout(() => { tapped = null; }, 100); return; }
  name(from, 'hero');
  run(`${kind}-in`, async (done) => {
    go(); await wait(0); tapped = null; name(from, '');
    const now = top(), art = now?.querySelector('.art');
    tag(now, true);
    if (from && art) { origins.set(now, from); name(art, 'hero'); await Promise.race([art.querySelector('img')?.decode().catch(() => {}), wait(80)]); }
    done(() => { tag(now, false); name(art, ''); });
  }, () => name(from, ''));
}
export function leave(kind, fn) {
  const old = top();
  if (!old || calm() || !document.startViewTransition) return fn();
  const art = old.querySelector('.art'), from = art && old.querySelector('.screen').scrollTop < 160 ? origins.get(old) : null;
  tag(old, true); if (from) name(art, 'hero');
  run(`${kind}-out`, async () => { fn(); await wait(0); if (inView(from)) name(from, 'hero'); }, () => { tag(old, false); name(art, ''); name(from, ''); });
}
function run(kind, change, end) {
  let after;
  busy = true; root.dataset.vt = kind;
  const t = document.startViewTransition(async () => { try { await change((f) => { after = f; }); } finally { busy = false; } });
  t.ready.catch(() => {}); // passée par le navigateur (autre transition, page cachée) : l'écran a quand même changé
  t.finished.catch(() => {}).finally(() => { end(); after?.(); if (root.dataset.vt === kind) delete root.dataset.vt; });
}

/** Match au bouton : la carte part du même côté qu'au doigt. */
export function fling(yes, done) {
  const c = document.querySelector('.card:not(.under)');
  if (calm() || !c) return done();
  if (c.classList.contains('fling')) return;
  c.style.setProperty(yes ? '--yes' : '--no', 1); c.classList.add('fling');
  c.style.transform = `translateX(${yes ? 520 : -520}px) rotate(${yes ? 18 : -18}deg)`;
  setTimeout(done, 160);
}

import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { cat, open, me, myLib, say, setEntry, who } from './lib/store.js';
import { LOGO } from './logo.js';
import { slide } from './motion.js';
import { LEVELS, level } from './lib/taste.js';
import { AVATARS } from './avatars.jsx';
import { SERIES, letter } from './avatars-serie.js';
import { availability, availabilityLabel, brandStyle } from './lib/providers.js';

const PATHS = {
  explorer: 'M4 11.5 12 5l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5h-5v5H5a1 1 0 0 1-1-1z',
  match: 'M12 20S4 15.2 4 9.4A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 8 2.4C20 15.2 12 20 12 20z',
  chercher: 'M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM15.5 15.5 20 20',
  recos: 'M20 4 3.5 10.5l6.5 3 3 6.5zM10 13.5 20 4',
  biblio: 'M7 4h10a1 1 0 0 1 1 1v15l-6-4.2L6 20V5a1 1 0 0 1 1-1z',
  oeil: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  carteplus: 'M19 10V6a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4M17.5 14v7M14 17.5h7',
  dos: 'M15 5l-7 7 7 7', bas: 'M7 10l5 5 5-5', croix: 'M6 6l12 12M18 6 6 18', coche: 'M5 12.5 10 17.5 19.5 7',
  annuler: 'M8 5 4 9l4 4M4 9h10a5 5 0 0 1 0 10h-4', plus: 'M12 5v14M5 12h14', lien: 'M8 16 17 7M9 7h8v8', play: 'M8 5.5v13l10.5-6.5z',
  modif: 'M4 20l1-4.2L16.2 4.6a1.7 1.7 0 0 1 2.4 0l.8.8a1.7 1.7 0 0 1 0 2.4L8.2 19zM14 6.8l3.2 3.2',
  des: 'M5 5h14v14H5zM9 9h.01M15 15h.01M12 12h.01M15 9h.01M9 15h.01',
};
PATHS.coeur = PATHS.match;
PATHS.pouce = 'M7.5 11v9H5a1.2 1.2 0 0 1-1.2-1.2v-6.6A1.2 1.2 0 0 1 5 11zM7.5 11l3.8-7.2a2.4 2.4 0 0 1 2.4 2.4V9.4h4.4a2 2 0 0 1 2 2.3l-1 6.6A2 2 0 0 1 17 20H7.5';
PATHS.bof = PATHS.pouce;
/** Icônes pleines de la barre du bas. */
const SOLID = {
  explorer: 'M12 3.6 3.6 10.3V19A1.4 1.4 0 0 0 5 20.4h4.3v-5.6h5.4v5.6H19a1.4 1.4 0 0 0 1.4-1.4v-8.7z',
  match: 'M12 20.4S3.6 15.6 3.6 9.4A4.6 4.6 0 0 1 12 6.7a4.6 4.6 0 0 1 8.4 2.7C20.4 15.6 12 20.4 12 20.4z',
  recos: 'M19.6 3.6 3.4 9.8l6.2 3.1zM20.6 4.6 11.2 14.4l3.1 6.2z',
  biblio: 'M7 3.6h10a1.6 1.6 0 0 1 1.6 1.6v15.2L12 15.9l-6.6 4.5V5.2A1.6 1.6 0 0 1 7 3.6z',
};
export const Solid = ({ n }) => <svg data-n={n} class="icon" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-linejoin="round" aria-hidden="true"><path d={SOLID[n]} /></svg>;
export const Icon = ({ n, s = 24 }) => (
  <svg data-n={n} class={n === 'bof' ? 'icon flip' : 'icon'} width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={PATHS[n]} /></svg>
);
/** Vu, en cours, à voir : en contour au repos, pleines une fois cochées. */
const ON = {
  oeil: ['M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z', 'M12 9.6a2.4 2.4 0 1 0 0 4.8 2.4 2.4 0 0 0 0-4.8z', true],
  carteplus: ['M7 4h10a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z', 'M8.7 12.2l2.4 2.4 4.3-5'],
  play: [PATHS.play, ''], coeur: [PATHS.coeur, ''], pouce: [PATHS.pouce, 'M7.5 11.6v7.8'], bof: [PATHS.pouce, 'M7.5 11.6v7.8'],
};
export const Toggle = ({ n, on, s = 24 }) => (!on ? <Icon n={n} s={s} /> : (
  <svg data-n={n} class={n === 'bof' ? 'icon flip' : 'icon'} width={s} height={s} viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d={ON[n][0]} fill="currentColor" stroke="currentColor" /><path pathLength="1" d={ON[n][1]} fill={ON[n][2] ? 'var(--hot-ink)' : 'none'} stroke="var(--hot-ink)" stroke-width={ON[n][2] ? 0 : 2} /></svg>
));
export const Star = ({ on }) => (
  <svg width="1em" height="1em" viewBox="0 0 24 24" class={on ? 'star on' : 'star'} aria-hidden="true"><path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4L2.8 9.5l6.4-.8z" /></svg>
);
/** Note du public sur 10, rendue sur 5 étoiles au dixième près. */
export const Public = ({ v }) => <p class="public" role="img" aria-label={`Note du public : ${v} sur 10`}><span>{[1, 2, 3, 4, 5].map((i) => <Star key={i} />)}<i style={`width:${v * 10}%`}>{[1, 2, 3, 4, 5].map((i) => <Star key={i} on />)}</i></span>{String(v).replace('.', ',')}</p>;
/** Mon avis : un appui le donne, un second le retire. */
export const RateInput = ({ r, onRate }) => (
  <div class="rate" role="group" aria-label="Ton avis">
    {LEVELS.map((v) => <button key={v.lv} type="button" aria-pressed={level(r) === v.lv} onClick={() => onRate(level(r) === v.lv ? 0 : v.r)}><Toggle n={v.icon} on={level(r) === v.lv} s={22} />{v.me}</button>)}
  </div>
);
/** L'avis de quelqu'un d'autre : « a adoré ». */
export const Verdict = ({ r, mine }) => { const v = LEVELS[level(r) - 1]; return <span class="verdict"><Toggle n={v.icon} on s={15} />{mine ? v.me : v.other}</span>; };

/**
 * Série dans le style du logo, ou initiale en relief : tracé dans la couleur du membre sur fond sombre, ou l'inverse (fond: 'c').
 * Première série (AVATARS) : toujours sur fond en couleur, gardée pour qui en porte un.
 */
export const Avatar = ({ m, s = 36 }) => {
  const old = AVATARS[m.av], d = SERIES[m.av]?.[1] ?? letter(m.name);
  return <span class={`avatar c${m.color % 6}${old || m.fond === 'c' ? '' : ' drawn'}`} style={`width:${s}px;height:${s}px;font-size:${s * 0.45}px`} aria-hidden="true">{old ? <svg viewBox="0 0 48 48" width="100%" height="100%">{old[1]}</svg>
    : d ? <svg viewBox="0 0 48 48" width="100%" height="100%" fill="currentColor"><path d={d} /></svg> : ([...m.name.trim()][0] ?? '?').toUpperCase()}</span>;
};

const hash = (s) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
/** Affiche TMDB, ou affiche typographique quand il n'y en a pas (ou hors ligne). */
export function Cover({ t, w = 342, eager }) {
  const [bad, setBad] = useState(false);
  const src = cat.poster(t.p, w);
  useEffect(() => setBad(false), [src]);
  if (src && !bad) return <img class="cover" src={src} alt={t.ti} loading={eager ? 'eager' : 'lazy'} draggable={false} onError={() => setBad(true)} />;
  const h = hash(t.k), long = t.ti.length > 20 || t.ti.split(' ').some((x) => x.length > 8);
  return (
    <span class={`cover typo p${h % 6} s${(h >> 4) % 4}${long ? ' long' : ''}`} role="img" aria-label={t.ti}><i /><b>{t.ti}</b></span>
  );
}
export const kind = (t) => (t.k[0] === 'm' ? 'Film' : 'Série');
/** Coche ou décoche vu / en cours / à voir. Si le titre était déjà classé, on peut annuler : un avis peut être en jeu. */
export function mark(t, s) {
  navigator.vibrate?.(15);
  const e = myLib.value[t.k], off = e?.s === s;
  setEntry(t, off ? null : { s, d: s === 'seen' ? e?.d ?? today() : null });
  if (e) say(off ? 'Retiré' : { seen: 'Dans tes vus', doing: 'En cours', todo: 'Dans À voir' }[s], () => setEntry(t, e));
}
/** Carte des listes : l'affiche, les plateformes en haut à droite, œil = vu, carte avec un plus = à voir. Ni nom ni note. */
export function Tile({ t, onClick, mark: marks = true, logos = true }) {
  const e = myLib.value[t.k], set = (s) => mark(t, s);
  return (
    <div class="tile">
      <button class="open" aria-label={label(t)} onClick={onClick}><Cover t={t} /></button>
      {logos && <Logos t={t} max={2} />}
      {marks && <div class="marks">
        <button aria-label={`Vu : ${t.ti}`} aria-pressed={e?.s === 'seen'} onClick={() => set('seen')}><Toggle n="oeil" on={e?.s === 'seen'} s={21} /></button>
        <button aria-label={`À voir : ${t.ti}`} aria-pressed={e?.s === 'todo'} onClick={() => set('todo')}><Toggle n="carteplus" on={e?.s === 'todo'} s={21} /></button>
      </div>}
    </div>
  );
}
const label = (t) => `${t.ti}${t.y ? `, ${t.y}` : ''}`;
/** Grande carte des nouveautés : image sans texte, plateformes, note et nom posés dessus. */
export function Slide({ t, onClick, eager }) {
  const [p, err] = useLoad(() => cat.bare(t.k), [t.k]);
  return (
    <div class="slide">
      <button class="open" aria-label={label(t)} onClick={onClick}>{p === undefined && !err ? <span class="cover" /> : <Cover t={{ ...t, p: p ?? t.p }} w={500} eager={eager} />}<b class="name">{t.ti}</b></button>
      <Logos t={t} max={3} />
      {t.v && <span class="vote" role="img" aria-label={`Note du public : ${t.v} sur 10`}><Star on />{String(t.v).replace('.', ',')}</span>}
    </div>
  );
}
export const Logo = ({ p }) => (p.l && cat.poster(p.l, 92) ? <img class="logo" src={cat.poster(p.l, 92)} alt="" /> : <span class="logo" style={brandStyle(p.n)} aria-hidden="true">{p.n[0]}</span>);
export function Where({ d }) {
  if (!d) return <span class="where wait">…</span>;
  const a = availability(d.prov, me.value?.plat, d.out);
  return <span class={`where ${a.kind}`}>{availabilityLabel(a)}</span>;
}
/** Onglets soulignés, le même sélecteur partout. items : [valeur, libellé, compteur?, compteur en jaune?] */
export const Tabs = ({ items, value, onChange }) => (
  <div class="kinds">{items.map(([k, n, c, hot]) => <button key={k} aria-pressed={value === k} onClick={() => { slide('sub', items.findIndex((i) => i[0] === value), items.findIndex((i) => i[0] === k)); onChange(k); }}>{n}{c != null && <span class={hot ? 'hot' : ''}>{c}</span>}</button>)}<Ink at={value} /></div>
);
/** Le trait jaune : glisse sous l'onglet choisi. */
function Ink({ at }) {
  const el = useRef();
  const place = () => { const b = el.current?.parentNode.querySelector('[aria-pressed=true]'); if (b) { el.current.style.width = `${b.offsetWidth}px`; el.current.style.translate = `${b.offsetLeft}px`; } };
  useLayoutEffect(place, [at]);
  useEffect(() => { const ro = new ResizeObserver(place); [...el.current.parentNode.children].forEach((c) => c !== el.current && ro.observe(c)); return () => ro.disconnect(); }, []);
  return <i class="ink" ref={el} />;
}

/** Logos des plateformes, les tiens d'abord. Chargés quand l'affiche approche de l'écran. */
function Logos({ t, max }) {
  const [near, setNear] = useState(false), el = useRef();
  useEffect(() => {
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { setNear(true); io.disconnect(); } }, { rootMargin: '300px' });
    io.observe(el.current);
    return () => io.disconnect();
  }, []);
  const [prov] = useLoad(() => (near ? cat.where(t.k) : Promise.resolve(null)), [near, t.k]);
  const a = prov && availability(prov, me.value?.plat);
  const list = a ? [...a.owned, ...a.incl.filter((p) => !a.owned.includes(p))] : [];
  const paid = a?.kind === 'paid';
  return <span class="logos" ref={el} role={list.length || paid ? 'img' : undefined} aria-label={list.map((p) => p.n).join(', ') || (paid ? 'Location' : undefined)}>{list.slice(0, max).map((p) => <Logo key={p.n} p={p} />)}{paid && <small>Location</small>}</span>;
}
/** Photo d'une personne, ou son initiale. */
export const Portrait = ({ p }) => (p.p && cat.poster(p.p, 185) ? <img src={cat.poster(p.p, 185)} alt="" loading="lazy" /> : <i>{p.n[0]}</i>);
/** Portrait et nom ; touche : sa filmographie. */
export const Face = ({ p, children }) => <button onClick={() => open({ v: 'person', id: `p${p.i}`, p: { i: p.i, n: p.n, p: p.p } })}><Portrait p={p} /><b>{p.n}</b>{children}</button>;
export const Mark = () => <span class="logo-app" dangerouslySetInnerHTML={{ __html: LOGO }} />;
export const Empty = ({ title, children }) => <div class="empty"><h2>{title}</h2>{children}</div>;

/** Charge une donnée asynchrone : [valeur, erreur, recharger]. */
export function useLoad(fn, deps) {
  const [s, set] = useState({}), [n, again] = useState(0);
  useEffect(() => {
    let live = true;
    set({});
    fn().then((v) => live && set({ v }), (e) => live && set({ e }));
    return () => { live = false; };
  }, [...deps, n]);
  return [s.v, s.e, () => again(n + 1)];
}
export const ago = (ms) => {
  const d = Math.round((Date.now() - ms) / 864e5);
  return d < 1 ? "aujourd'hui" : d === 1 ? 'hier' : d < 7 ? `il y a ${d} jours` : new Date(ms).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
};
export const today = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };

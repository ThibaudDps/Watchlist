import { useEffect, useState } from 'preact/hooks';
import { cat, me, who } from './lib/store.js';
import { availability, availabilityLabel } from './lib/providers.js';

const PATHS = {
  soir: 'M4 7h16v3.2a1.8 1.8 0 0 0 0 3.6V17H4v-3.2a1.8 1.8 0 0 0 0-3.6zM14.5 7v2m0 2v2m0 2v2',
  chercher: 'M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM15.5 15.5 20 20',
  recos: 'M20 4 3.5 10.5l6.5 3 3 6.5zM10 13.5 20 4',
  biblio: 'M5 4v16M10 4v16M14 4.8l4.8 14.8',
  dos: 'M15 5l-7 7 7 7', croix: 'M6 6l12 12M18 6 6 18', coche: 'M5 12.5 10 17.5 19.5 7',
  coeur: 'M12 20S4 15.2 4 9.4A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 8 2.4C20 15.2 12 20 12 20z',
  annuler: 'M8 5 4 9l4 4M4 9h10a5 5 0 0 1 0 10h-4', plus: 'M12 5v14M5 12h14', lien: 'M8 16 17 7M9 7h8v8', play: 'M8 5.5v13l10.5-6.5z',
  des: 'M5 5h14v14H5zM9 9h.01M15 15h.01M12 12h.01M15 9h.01M9 15h.01',
};
export const Icon = ({ n, s = 24 }) => (
  <svg class="icon" width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={PATHS[n]} /></svg>
);
export const Star = ({ on }) => (
  <svg width="1em" height="1em" viewBox="0 0 24 24" class={on ? 'star on' : 'star'} aria-hidden="true"><path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4L2.8 9.5l6.4-.8z" /></svg>
);
export const Stars = ({ r }) => <span class="stars" role="img" aria-label={`${r} sur 5`}>{[1, 2, 3, 4, 5].map((i) => <Star key={i} on={i <= r} />)}</span>;
export const RateInput = ({ r, onRate }) => (
  <div class="rate" role="group" aria-label="Ta note">
    {[1, 2, 3, 4, 5].map((i) => <button key={i} type="button" aria-label={`${i} sur 5`} aria-pressed={i === r} onClick={() => onRate(i === r ? 0 : i)}><Star on={i <= r} /></button>)}
  </div>
);

export const Avatar = ({ m, s = 36 }) => <span class={`avatar c${m.color % 6}`} style={`width:${s}px;height:${s}px;font-size:${s * 0.45}px`} aria-hidden="true">{(m.name[0] ?? '?').toUpperCase()}</span>;
export const Faces = ({ ids, s = 28 }) => <span class="faces">{ids.map((id) => <Avatar key={id} m={who(id)} s={s} />)}</span>;

const hash = (s) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
/** Affiche TMDB, ou affiche typographique quand il n'y en a pas (ou hors ligne). */
export function Cover({ t, w = 342 }) {
  const [bad, setBad] = useState(false);
  const src = cat.poster(t.p, w);
  useEffect(() => setBad(false), [src]);
  if (src && !bad) return <img class="cover" src={src} alt={t.ti} loading="lazy" draggable={false} onError={() => setBad(true)} />;
  const h = hash(t.k), long = t.ti.length > 20 || t.ti.split(' ').some((x) => x.length > 8);
  return (
    <span class={`cover typo p${h % 6} s${(h >> 4) % 4}${long ? ' long' : ''}`} role="img" aria-label={t.ti}><i /><b>{t.ti}</b></span>
  );
}
export const kind = (t) => (t.k[0] === 'm' ? 'Film' : 'Série');
export const Tile = ({ t, onClick, children }) => (
  <button class="tile" onClick={onClick} aria-label={`${t.ti}${t.y ? `, ${t.y}` : ''}`}><Cover t={t} />{children}</button>
);
export const Logo = ({ p }) => (p.l && cat.poster(p.l, 92) ? <img class="logo" src={cat.poster(p.l, 92)} alt="" /> : <span class="logo" aria-hidden="true">{p.n[0]}</span>);
export function Where({ d }) {
  if (!d) return <span class="where wait">Plateformes…</span>;
  const a = availability(d.prov, me.value?.plat);
  return <span class={`where ${a.kind}`}>{availabilityLabel(a)}</span>;
}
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

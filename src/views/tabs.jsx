import { useEffect, useRef, useState } from 'preact/hooks';
import { signal } from '@preact/signals';
import { cat, open, back, inbox, recos, meId, me, who, myLib, libs, openReco, others } from '../lib/store.js';
import { norm } from '../lib/voices.js';
import { GENRES, genresFor } from '../lib/night.js';
import { Icon, Tile, Avatar, Star, Stars, Empty, Where, useLoad, ago } from '../ui.jsx';

const show = (t) => open({ v: 'title', t });

/* ---------- Recherche ---------- */
export function SearchView() {
  const [q, setQ] = useState(''), [term, setTerm] = useState(''), box = useRef();
  useEffect(() => { box.current?.focus(); }, []);
  useEffect(() => { const id = setTimeout(() => setTerm(q.trim()), 300); return () => clearTimeout(id); }, [q]);
  const [list, err, retry] = useLoad(() => (term.length > 1 ? cat.search(term) : Promise.resolve(null)), [term]);
  return (
    <div class="screen">
      <header class="bar"><button class="round" onClick={back} aria-label="Retour"><Icon n="dos" /></button><label class="search"><Icon n="chercher" s={20} /><input ref={box} id="recherche" type="search" enterkeyhint="search" placeholder="Film ou série" aria-label="Chercher" value={q} onInput={(e) => setQ(e.target.value)} /></label></header>
      {err ? <Oops err={err} retry={retry} /> : list?.length === 0 ? <Empty title="Aucun résultat" /> : list && <div class="grid">{list.map((t) => <Tile key={t.k} t={t} onClick={() => show(t)} />)}</div>}
    </div>
  );
}
const Oops = ({ err, retry }) => <Empty title={err.status === 401 ? 'Clé TMDB refusée' : 'Hors ligne'}><button class="ghost" onClick={retry}>Réessayer</button></Empty>;

/* ---------- Explorer : l'accueil ---------- */
const Y = new Date().getFullYear();
const YEARS = [{ n: 'Toutes' }, ...[0, 1, 2].map((i) => ({ n: String(Y - i), from: `${Y - i}-01-01`, to: `${Y - i}-12-31` })),
  { n: `${Y - 7} à ${Y - 3}`, from: `${Y - 7}-01-01`, to: `${Y - 3}-12-31` }, { n: 'Années 2010', from: '2010-01-01', to: '2019-12-31' }, { n: 'Années 2000', from: '2000-01-01', to: '2009-12-31' }, { n: 'Années 90', from: '1990-01-01', to: '1999-12-31' }, { n: 'Avant 1990', to: '1989-12-31' }];
const SORTS = [{ n: 'Récents', v: 'recent' }, { n: 'Populaires', v: 'popular' }, { n: 'Mieux notés', v: 'best' }];
const x = signal({ type: 'm', g: 'Tous', y: 0, p: 'mine', s: 0 });
const setX = (p) => { x.value = { ...x.value, ...p }; };
const mine = () => me.value.plat ?? [];
const platName = () => { const { p } = x.value; return p === 'mine' ? (mine().length ? 'Mes abos' : null) : p === 'all' ? null : p.n; };

export function FilterView({ f }) {
  const [plats] = useLoad(() => (f === 'p' ? cat.platforms() : Promise.resolve([])), []);
  const film = x.value.type === 'm';
  const list = {
    g: () => genresFor(film).map((g) => [g.n, x.value.g === g.n, { g: g.n }]),
    y: () => YEARS.map((v, i) => [v.n, x.value.y === i, { y: i }]),
    s: () => SORTS.map((v, i) => [v.n, x.value.s === i, { s: i }]),
    p: () => [...(mine().length ? [['Mes abos', x.value.p === 'mine', { p: 'mine' }]] : []), ['Toutes', x.value.p === 'all' || (x.value.p === 'mine' && !mine().length), { p: 'all' }], ...(plats ?? []).map((p) => [p.n, x.value.p?.n === p.n, { p }])],
  }[f]();
  return (
    <div class="low" onClick={(e) => e.target === e.currentTarget && back()}>
      <div class="panel" role="dialog" aria-label={LABEL[f]}><h2>{LABEL[f]}</h2><div class="chips">{list.map(([n, on, v]) => <button class="chip" key={n} aria-pressed={on} onClick={() => { setX(v); back(); }}>{n}</button>)}</div></div>
    </div>
  );
}
const LABEL = { g: 'Genre', y: 'Année', p: 'Plateforme', s: 'Trier' };

/** Charge une liste page par page ; « Voir plus » ajoute la suite. */
function usePages(load, key) {
  const [s, set] = useState({ key: null, list: null, page: 0, end: false, err: null, busy: false }), run = useRef(0);
  const more = async (page, old) => {
    const id = ++run.current;
    set({ key, list: old, page: page - 1, end: false, err: null, busy: true });
    try {
      const got = await load(page), known = new Set((old ?? []).map((t) => t.k)), add = got.filter((t) => !known.has(t.k));
      if (id === run.current) set({ key, list: [...(old ?? []), ...add], page, end: !add.length, err: null, busy: false });
    } catch (err) { if (id === run.current) set({ key, list: old, page: page - 1, end: false, err, busy: false }); }
  };
  useEffect(() => { more(1, null); }, [key]);
  return { ...s, list: s.key === key ? s.list : null, next: () => more(s.page + 1, s.list) };
}
const Wall = ({ p }) => (p.err && !p.list ? <Oops err={p.err} retry={p.next} /> : p.list?.length === 0 ? <Empty title="Rien ici"><button class="ghost" onClick={() => setX({ g: 'Tous', y: 0, p: 'all' })}>Effacer les filtres</button></Empty> : <>
  <div class="grid">{(p.list ?? Array(9).fill(null)).map((t, i) => (t ? <Tile key={t.k} t={t} onClick={() => show(t)} /> : <span class="tile wait" key={i} />))}</div>
  {p.list && !p.end && <button class="ghost more" disabled={p.busy} onClick={p.next}>{p.busy ? '…' : 'Voir plus'}</button>}</>);

function Slides({ list }) {
  return <div class="slides">{(list ?? [null, null]).map((t, i) => (t ? <Slide key={t.k} t={t} eager={i < 2} /> : <span class="slide wait" key={i} />))}</div>;
}
function Slide({ t, eager }) {
  const [d] = useLoad(() => cat.details(t.k), [t.k]);
  return <div class="slide"><Tile t={t} w={500} eager={eager} onClick={() => show(t)}><span class="over"><Where d={d} />{t.v && <span class="vote"><Star on />{String(t.v).replace('.', ',')}</span>}</span></Tile></div>;
}
function Streaming() {
  const v = x.value, film = v.type === 'm';
  const genres = GENRES.find((g) => g.n === v.g)?.[v.type];
  const platforms = v.p === 'mine' ? mine() : v.p === 'all' ? [] : [v.p];
  const opt = { film, genres, platforms }, key = JSON.stringify([film, v.g, platforms.map((p) => p.id)]);
  const [top] = useLoad(() => cat.fresh(opt), [key]);
  const p = usePages((page) => cat.browse({ ...opt, from: YEARS[v.y].from, to: YEARS[v.y].to, sort: SORTS[v.s].v, page }), key + v.y + v.s);
  const chips = [['g', v.g !== 'Tous' && v.g], ['y', v.y > 0 && YEARS[v.y].n], ['p', platName()], ['s', v.s > 0 && SORTS[v.s].n]];
  return <>
    {!v.y && !v.s && top?.length !== 0 && <section><h2>Nouveautés</h2><Slides key={key} list={top} /></section>}
    <section><h2>{film ? 'Films' : 'Séries'}</h2>
      <div class="chips scroll">{chips.map(([f, on]) => <button key={f} class="chip" aria-pressed={Boolean(on)} aria-label={`${LABEL[f]} ${on || ''}`} onClick={() => open({ v: 'filter', f })}>{on || LABEL[f]}<Icon n="bas" s={18} /></button>)}</div>
      <Wall p={p} /></section>
  </>;
}
function Cinema() {
  const p = usePages((page) => cat.cinema(page), 'cine'), [next] = useLoad(() => cat.soon(), []);
  return <><section><h2>En salle</h2><Wall p={p} /></section>
    {next?.length > 0 && <section><h2>Bientôt</h2><div class="rail">{next.map((t) => <Tile key={t.k} t={t} mark={false} onClick={() => show(t)} />)}</div></section>}</>;
}
export function Explore() {
  const v = x.value, to = (type) => setX({ type, g: genresFor(type === 'm').some((g) => g.n === v.g) ? v.g : 'Tous' });
  return (
    <main>
      <h1>On regarde quoi ?</h1>
      <div class="kinds">{[['m', 'Films'], ['t', 'Séries'], ['c', 'Au cinéma']].map(([k, n]) => <button key={k} aria-pressed={v.type === k} onClick={() => to(k)}>{n}</button>)}</div>
      {v.type === 'c' ? <Cinema /> : <Streaming />}
    </main>
  );
}

/* ---------- Recos ---------- */
const side = signal('in');
function Status({ r, m }) {
  const e = libs.value[m]?.[r.t.k], n = who(m).name;
  if (!e) return <li>{n} {r.open?.[m] ? "l'a ouverte" : "ne l'a pas encore ouverte"}</li>;
  return <li><b>{n}</b> {e.s === 'todo' ? 'veut le voir' : e.s === 'doing' ? 'est dedans' : e.r ? <Stars r={e.r} /> : "l'a vu"}</li>;
}
function Reco({ r }) {
  const mine = r.from === meId.value, e = myLib.value[r.t.k];
  const [d] = useLoad(() => (mine ? Promise.resolve(null) : cat.details(r.t.k)), [r.t.k]);
  const go = () => { if (!mine) openReco(r); show(r.t); };
  return (
    <li class={!mine && !r.open?.[meId.value] ? 'reco new' : 'reco'}>
      <Tile t={r.t} onClick={go} mark={!mine} />
      <div>
        <p class="from">{mine ? <>À {r.to.map((i) => who(i).name).join(' et ')}</> : <><Avatar m={who(r.from)} s={26} />{who(r.from).name}</>}<span class="soft">{ago(r.at)}</span></p>
        <h3><button onClick={go}>{r.t.ti}</button></h3>
        {r.msg && <blockquote>{r.msg}</blockquote>}
        {mine ? <ul class="status">{r.to.map((m) => <Status key={m} r={r} m={m} />)}</ul> : <>
          <Where d={d} />
        </>}
      </div>
    </li>
  );
}
export function Recos() {
  const list = side.value === 'in' ? inbox.value : recos.value.filter((r) => r.from === meId.value);
  return (
    <main>
      <h1>Recos</h1>
      <div class="seg two"><button aria-pressed={side.value === 'in'} onClick={() => { side.value = 'in'; }}>Pour toi</button><button aria-pressed={side.value === 'out'} onClick={() => { side.value = 'out'; }}>Envoyées</button></div>
      {list.length ? <ul class="recos">{list.map((r) => <Reco key={r.id} r={r} />)}</ul>
        : <Empty title={side.value === 'in' ? 'Aucune reco' : 'Rien envoyé'}></Empty>}
    </main>
  );
}

/* ---------- Bibliothèque ---------- */
const f = signal({ s: 'seen', kind: '', sort: 'date', q: '', m: null });
export function Library() {
  const v = f.value, set = (p) => { f.value = { ...f.value, ...p }; };
  const owner = v.m && who(v.m).name !== '?' ? v.m : meId.value;
  const all = Object.values(libs.value[owner] ?? {});
  const list = all.filter((e) => e.s === v.s && (!v.kind || e.t.k[0] === v.kind) && norm(e.t.ti).includes(norm(v.q)))
    .sort((a, b) => (v.sort === 'note' ? (b.r ?? 0) - (a.r ?? 0) : v.sort === 'titre' ? a.t.ti.localeCompare(b.t.ti, 'fr') : (b.d ?? '').localeCompare(a.d ?? '') || b.at - a.at));
  const n = (s) => all.filter((e) => e.s === s).length;
  return (
    <main>
      <h1>Biblio</h1>
      <div class="chips scroll">{[me.value, ...others.value].map((m) => <button key={m.id} class="chip" aria-pressed={owner === m.id} onClick={() => set({ m: m.id })}><Avatar m={m} s={24} />{m.id === meId.value ? 'Toi' : m.name}</button>)}</div>
      <div class="seg">{[['seen', 'Vus'], ['doing', 'En cours'], ['todo', 'À voir']].map(([s, l]) => <button key={s} aria-pressed={v.s === s} onClick={() => set({ s })}>{l} <span>{n(s)}</span></button>)}</div>
      <div class="filters">
        <input id="filtre" type="search" placeholder="Filtrer" aria-label="Filtrer par titre" value={v.q} onInput={(e) => set({ q: e.target.value })} />
        <select id="type" aria-label="Type" value={v.kind} onChange={(e) => set({ kind: e.target.value })}><option value="">Tout</option><option value="m">Films</option><option value="t">Séries</option></select>
        <select id="tri" aria-label="Trier" value={v.sort} onChange={(e) => set({ sort: e.target.value })}><option value="date">Récents</option><option value="note">Notes</option><option value="titre">Titre</option></select>
      </div>
      {list.length ? <div class="grid small">{list.map((e) => <Tile key={e.t.k} t={e.t} mark={false} onClick={() => show(e.t)}>{e.r > 0 && <Stars r={e.r} />}</Tile>)}</div>
        : <Empty title={v.q || v.kind ? 'Aucun résultat' : 'Rien ici'} />}
    </main>
  );
}

import { useEffect, useRef, useState } from 'preact/hooks';
import { signal } from '@preact/signals';
import { cat, open, back, inbox, unread, sent, dropReco, meId, me, who, myLib, setEntry, libs, openReco, others, jump, goTab, trail } from '../lib/store.js';
import { availability } from '../lib/providers.js';
import { ENOUGH, because, level, liked, taste } from '../lib/taste.js';
import { GENRES, genresFor } from '../lib/night.js';
import { Face, Portrait, Icon, Tile, Slide, Avatar, Cover, RateInput, Verdict, Empty, Where, Tabs, useLoad, ago, kind } from '../ui.jsx';

const show = (t) => open({ v: 'title', t });

/* ---------- Recherche : le champ en haut d'Explorer ---------- */
const query = signal('');
const searching = () => Boolean(trail.value.at(-1)?.search);
function SearchField() {
  const box = useRef(), on = searching();
  // Première lettre : les résultats remplacent la page, le retour d'Android la ramène. Champ vidé : pareil.
  const type = (q) => { query.value = q; if (q && !on) jump('explorer', null, () => {}, true); else if (!q && on) back(); };
  return (
    <form class="search" role="search" onSubmit={(e) => { e.preventDefault(); box.current.blur(); }}>
      <label><Icon n="chercher" s={20} /><input ref={box} id="recherche" type="search" enterkeyhint="search" autocomplete="off" placeholder="On regarde quoi ?" aria-label="Chercher un titre, un acteur ou un réalisateur" value={on ? query.value : ''} onInput={(e) => type(e.target.value)} /></label>
      {on && <button type="button" aria-label="Effacer la recherche" onClick={() => type('')}><Icon n="croix" s={18} /></button>}
    </form>
  );
}
function Results() {
  const q = query.value, [term, setTerm] = useState(q.trim());
  useEffect(() => { const id = setTimeout(() => setTerm(q.trim()), 300); return () => clearTimeout(id); }, [q]);
  const [list, err, retry] = useLoad(() => (term.length > 1 ? cat.search(term) : Promise.resolve(null)), [term]);
  if (err) return <Oops err={err} retry={retry} />;
  if (!list) return null;
  if (!list.titles.length && !list.people.length) return <Empty title="Aucun résultat" />;
  return <>
    {list.people.length > 0 && <ul class="cast people-row">{list.people.map((p) => <li key={p.i}><Face p={p}><span>{jobName(p.job)}</span></Face></li>)}</ul>}
    {list.titles.length > 0 && <div class="grid">{list.titles.map((t) => <Tile key={t.k} t={t} onClick={() => show(t)} />)}</div>}
  </>;
}
const jobName = (j) => ({ Acting: 'À l’écran', Directing: 'Réalisation', Writing: 'Scénario' }[j] ?? '');

/* ---------- Une personne et sa filmographie ---------- */
export function PersonView({ p }) {
  const [d, err, retry] = useLoad(() => cat.person(p.i), [p.i]), [side, setSide] = useState(null), [max, setMax] = useState(30);
  const both = d?.acted.length > 0 && d.made.length > 0;
  const on = side ?? (d && (d.job === 'Acting' ? d.acted.length : !d.made.length) ? 'acted' : 'made'), list = d?.[on];
  return (
    <div class="screen">
      <header class="bar"><button class="round" onClick={back} aria-label="Retour"><Icon n="dos" /></button></header>
      <div class="who"><Portrait p={{ ...p, p: p.p ?? d?.p }} /><h1>{p.n}</h1></div>
      {err ? <Oops err={err} retry={retry} /> : !d ? <div class="grid">{Array(6).fill(0).map((_, i) => <span class="tile wait" key={i} />)}</div> : <>
        {both && <Tabs items={[['acted', 'À l’écran', d.acted.length], ['made', 'Derrière la caméra', d.made.length]]} value={on} onChange={(k) => { setSide(k); setMax(30); }} />}
        {list.length ? <section><div class="grid">{list.slice(0, max).map((t) => <Tile key={t.k} t={t} onClick={() => show(t)} />)}</div>
          {list.length > max && <button class="more" onClick={() => setMax(max + 30)}>Voir plus</button>}</section> : <Empty title="Rien ici" />}</>}
    </div>
  );
}
const Oops = ({ err, retry }) => <Empty title={err.status === 401 ? 'Clé TMDB refusée' : 'Hors ligne'}><button class="ghost" onClick={retry}>Réessayer</button></Empty>;

/* ---------- Explorer : l'accueil ---------- */
const Y = new Date().getFullYear();
const YEARS = [{ n: 'Toutes' }, ...[0, 1, 2].map((i) => ({ n: String(Y - i), from: `${Y - i}-01-01`, to: `${Y - i}-12-31` })),
  { n: `${Y - 7} à ${Y - 3}`, from: `${Y - 7}-01-01`, to: `${Y - 3}-12-31` }, { n: 'Années 2010', from: '2010-01-01', to: '2019-12-31' }, { n: 'Années 2000', from: '2000-01-01', to: '2009-12-31' }, { n: 'Années 90', from: '1990-01-01', to: '1999-12-31' }, { n: 'Avant 1990', to: '1989-12-31' }];
const SORTS = [{ n: 'Récents', v: 'recent' }, { n: 'Populaires', v: 'popular' }, { n: 'Mieux notés', v: 'best' }];
const x = signal({ type: 'm', g: 'Tous', y: 0, p: 'all', s: 0 });
const setX = (p) => { x.value = { ...x.value, ...p }; };
// g : le nom d'un genre de la liste, ou { n, m | t } pour un genre précis touché sur une fiche.
const genreName = (g) => (g.n ?? g);
/** Depuis une fiche : Explorer filtré sur ce genre, films ou séries selon le titre. */
export function exploreGenre(t, n, id) {
  const type = t.k[0], before = x.value;
  const known = GENRES.find((g) => g[type]?.length === 1 && g[type][0] === id);
  x.value = { type, g: known?.n ?? { n, [type]: [id] }, y: 0, p: 'all', s: 0 };
  jump('explorer', t.ti, () => { x.value = before; });
}
const mine = () => me.value.plat ?? [];
const platName = (p) => (p === 'mine' ? (mine().length ? 'Mes abos' : null) : p === 'all' ? null : p.n);

/* Un seul panneau de filtres pour Explorer et Biblio : chaque filtre dit ses choix et ce qu'ils changent. */
const platChoices = (cur, set, plats) => [...(mine().length ? [['Mes abos', cur === 'mine', () => set({ p: 'mine' })]] : []), ['Toutes', cur === 'all' || (cur === 'mine' && !mine().length), () => set({ p: 'all' })], ...plats.map((p) => [p.n, cur?.n === p.n, () => set({ p })])];
const yearChoices = (cur, set) => YEARS.map((v, i) => [v.n, cur === i, () => set({ y: i })]);
const CHOICES = {
  explorer: {
    g: () => [...(x.value.g.n ? [[x.value.g.n, true, () => {}]] : []), ...genresFor(x.value.type === 'm').filter((g) => g.n !== x.value.g.n).map((g) => [g.n, x.value.g === g.n, () => setX({ g: g.n })])],
    y: () => yearChoices(x.value.y, setX), p: (plats) => platChoices(x.value.p, setX, plats),
    s: () => SORTS.map((v, i) => [v.n, x.value.s === i, () => setX({ s: i })]),
  },
  biblio: {
    m: () => [me.value, ...others.value].map((m) => [m.id === meId.value ? 'Toi' : m.name, owner() === m.id, () => setF({ m: m.id })]),
    k: () => KINDS.map(([k, n]) => [n, f.value.k === k, () => setF({ k })]),
    g: () => GENRES.map((g) => [g.n, f.value.g === g.n, () => setF({ g: g.n })]),
    y: () => yearChoices(f.value.y, setF), p: (plats) => platChoices(f.value.p, setF, plats),
    s: () => ORDERS.map(([k, n]) => [n, f.value.sort === k, () => setF({ sort: k })]),
  },
};
/** Match : films ou séries, et un genre. */
export const mf = signal({ k: 'm', g: 'Tous' });
CHOICES.match = {
  k: () => KINDS.slice(1).map(([k, n]) => [n, mf.value.k === k, () => { mf.value = { k, g: genresFor(k === 'm').some((g) => g.n === mf.value.g) ? mf.value.g : 'Tous' }; }]),
  g: () => genresFor(mf.value.k === 'm').map((g) => [g.n, mf.value.g === g.n, () => { mf.value = { ...mf.value, g: g.n }; }]),
};
const LABEL = { m: 'De qui', k: 'Type', g: 'Genre', y: 'Année', p: 'Plateforme', s: 'Trier' };
export function FilterView({ f: key, scope }) {
  const [plats] = useLoad(() => (key === 'p' ? cat.platforms() : Promise.resolve([])), []);
  return (
    <div class="low" onClick={(e) => e.target === e.currentTarget && back()}>
      <div class="panel" role="dialog" aria-label={LABEL[key]}><h2>{LABEL[key]}</h2><div class="chips">{CHOICES[scope][key](plats ?? []).map(([n, on, go]) => <button class="chip" key={n} aria-pressed={on} onClick={() => { go(); back(); }}>{n}</button>)}</div></div>
    </div>
  );
}
/** chips : [filtre, valeur active ou faux] */
export const Filters = ({ scope, chips }) => (
  <div class="chips scroll">{chips.map(([k, on]) => <button key={k} class="chip" aria-pressed={Boolean(on)} aria-label={`${LABEL[k]} ${on || ''}`} onClick={() => open({ v: 'filter', f: k, scope })}>{on || LABEL[k]}<Icon n="bas" s={18} /></button>)}</div>
);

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
const Wall = ({ p, logos = true }) => (p.err && !p.list ? <Oops err={p.err} retry={p.next} /> : p.list?.length === 0 ? <Empty title="Rien ici"><button class="ghost" onClick={() => setX({ g: 'Tous', y: 0, p: 'all' })}>Effacer les filtres</button></Empty> : <>
  <div class="grid">{(p.list ?? Array(9).fill(null)).map((t, i) => (t ? <Tile key={t.k} t={t} logos={logos} onClick={() => show(t)} /> : <span class="tile wait" key={i} />))}</div>
  {p.list && !p.end && <button class="more" disabled={p.busy} onClick={p.next}>{p.busy ? '…' : 'Voir plus'}</button>}</>);

function Slides({ list }) {
  return <div class="slides">{(list ?? [null, null]).map((t, i) => (t ? <Slide key={t.k} t={t} eager={i < 2} onClick={() => show(t)} /> : <span class="slide wait" key={i} />))}</div>;
}
function Streaming() {
  const v = x.value, film = v.type === 'm';
  const genres = (v.g.n ? v.g : GENRES.find((g) => g.n === v.g))?.[v.type];
  const platforms = v.p === 'mine' ? mine() : v.p === 'all' ? [] : [v.p];
  const opt = { film, genres, platforms }, key = JSON.stringify([film, genres, platforms.map((p) => p.id)]);
  const direct = trail.value.length > 0; // venu d'un genre touché sur une fiche : la liste, sans les nouveautés
  const [top] = useLoad(() => (direct ? Promise.resolve([]) : cat.fresh(opt)), [key, direct]);
  const p = usePages((page) => cat.browse({ ...opt, from: YEARS[v.y].from, to: YEARS[v.y].to, sort: SORTS[v.s].v, page }), key + v.y + v.s);
  const chips = [['s', v.s > 0 && SORTS[v.s].n], ['g', v.g !== 'Tous' && genreName(v.g)], ['p', platName(v.p)], ['y', v.y > 0 && YEARS[v.y].n]];
  return <>
    {!direct && !v.y && !v.s && top?.length !== 0 && <section><h2>Nouveautés</h2><Slides key={key} list={top} /></section>}
    <section><h2>{film ? 'Films' : 'Séries'}</h2>
      <Filters scope="explorer" chips={chips} />
      <Wall p={p} /></section>
  </>;
}
function Cinema() {
  const p = usePages((page) => cat.cinema(page), 'cine'), [next] = useLoad(() => cat.soon(), []);
  return <><section><h2>En salle</h2><Wall p={p} logos={false} /></section>
    {next?.length > 0 && <section><h2>Bientôt</h2><div class="rail">{next.map((t) => <Tile key={t.k} t={t} mark={false} logos={false} onClick={() => show(t)} />)}</div></section>}</>;
}
export function Explore() {
  const from = trail.value.at(-1);
  const v = x.value, to = (type) => setX({ type, g: genresFor(type === 'm').some((g) => g.n === v.g) ? v.g : 'Tous' });
  return (
    <main>
      {from && !from.search ? <h1><button class="from-title" onClick={back} aria-label={`Retour à ${from.label}`}><Icon n="dos" /><span>{from.label}</span></button></h1> : <div><h1 class="sr">On regarde quoi ?</h1><SearchField /></div>}
      {from?.search ? <Results /> : <>
        <Tabs items={[['m', 'Films'], ['t', 'Séries'], ['c', 'Au cinéma']]} value={v.type} onChange={to} />
        {v.type === 'c' ? <Cinema /> : <Streaming key={v.type} />}</>}
    </main>
  );
}

/* ---------- Recos ---------- */
const last = signal('app'); // dernier onglet choisi
function Status({ r, m }) {
  const e = libs.value[m]?.[r.t.k], n = who(m).name;
  if (!e) return <li>{n} {r.open?.[m] ? "l'a ouverte" : "ne l'a pas encore ouverte"}</li>;
  return <li><b>{n}</b> {e.s === 'todo' ? 'veut le voir' : e.s === 'doing' ? 'est dedans' : e.r ? <Verdict r={e.r} /> : "l'a vu"}</li>;
}
function Reco({ r }) {
  const mine = r.from === meId.value, e = myLib.value[r.t.k];
  const [d] = useLoad(() => (mine ? Promise.resolve(null) : cat.details(r.t.k)), [r.t.k]);
  const go = () => { if (!mine) openReco(r); show(r.t); };
  return (
    <li class={!mine && !r.open?.[meId.value] ? 'reco new' : 'reco'}>
      <Tile t={r.t} onClick={go} mark={!mine} logos={false} />
      <div>
        <p class="from">{mine ? <>À {r.to.map((i) => who(i).name).join(' et ')}</> : <><Avatar m={who(r.from)} s={26} />{who(r.from).name}</>}<span class="soft">{ago(r.at)}</span></p>
        <button class="drop" aria-label={`Supprimer la reco : ${r.t.ti}`} onClick={() => dropReco(r)}><Icon n="croix" s={18} /></button>
        <h3><button onClick={go}>{r.t.ti}</button></h3>
        {r.msg && <blockquote>{r.msg}</blockquote>}
        {mine ? <ul class="status">{r.to.map((m) => <Status key={m} r={r} m={m} />)}</ul> : <>
          <Where d={d} />
        </>}
      </div>
    </li>
  );
}
/** Titres vus sans avis : un appui suffit. */
const ToRate = ({ list }) => <ul class="to-rate">{list.map((e) => <li key={e.t.k}><button class="mini" aria-label={e.t.ti} onClick={() => show(e.t)}><Cover t={e.t} w={185} /></button><div><b>{e.t.ti}</b><RateInput r={0} onRate={(r) => setEntry(e.t, { r })} /></div></li>)}</ul>;
function TasteRecos() {
  const lib = myLib.value, seeds = liked(lib), [max, setMax] = useState(12);
  const blank = Object.values(lib).filter((e) => e.s === 'seen' && !e.r).sort((a, b) => b.at - a.at).slice(0, 10);
  const missing = ENOUGH - seeds.length;
  // Calculé à l'ouverture et à chaque nouvel avis : cocher « À voir » ne fait pas disparaître la carte sous le doigt.
  const [list, err, retry] = useLoad(async () => {
    if (missing > 0) return null;
    const got = await Promise.allSettled(seeds.map((e) => cat.similar(e.t.k)));
    if (got.every((g) => g.status === 'rejected')) throw got[0].reason;
    return taste(seeds, got.map((g) => g.value), (k) => lib[k]);
  }, [seeds.map((e) => e.t.k + level(e.r)).join()]);
  if (missing > 0) return <>
    <Empty title={`Encore ${missing} titre${missing > 1 ? 's' : ''} aimé${missing > 1 ? 's' : ''}`}>{blank.length ? 'Dis ce que tu as pensé de ceux-ci.' : <><span>Marque des titres vus, puis donne ton avis.</span><button class="ghost" onClick={() => goTab('explorer')}>Explorer</button></>}</Empty>
    {blank.length > 0 && <ToRate list={blank} />}</>;
  if (err) return <Oops err={err} retry={retry} />;
  if (!list) return <div class="grid">{Array(6).fill(0).map((_, i) => <span class="tile wait" key={i} />)}</div>;
  return <>
    {list.length ? <ul class="recos">{list.slice(0, max).map(({ t, why }) => <li class="reco" key={t.k}><Tile t={t} onClick={() => show(t)} />
      <div><h3><button onClick={() => show(t)}>{t.ti}</button></h3><p class="soft">{[kind(t), t.y].filter(Boolean).join(', ')}</p><p class="why">{because(why)}</p></div></li>)}</ul> : <Empty title="Rien de nouveau" />}
    {list.length > max && <button class="more" onClick={() => setMax(max + 12)}>Voir plus</button>}
    {blank.length > 0 && <details class="fold"><summary>Donner d'autres avis<Icon n="bas" /></summary><ToRate list={blank} /></details>}</>;
}
export function Recos() {
  // Une reco pas encore ouverte passe avant : on arrive directement dessus.
  const [side, setSide] = useState(() => (unread.value ? 'in' : last.value)), list = side === 'in' ? inbox.value : sent.value;
  return (
    <main>
      <h1>Recos</h1>
      <Tabs items={[['app', 'Pour toi'], ['in', 'Reçues', unread.value || null, true], ['out', 'Envoyées']]} value={side} onChange={(k) => { last.value = k; setSide(k); }} />
      {side === 'app' ? <TasteRecos /> : list.length ? <ul class="recos" key={side}>{list.map((r) => <Reco key={r.id} r={r} />)}</ul>
        : <Empty title={side === 'in' ? 'Aucune reco reçue' : 'Rien envoyé'}></Empty>}
    </main>
  );
}

/* ---------- Bibliothèque ---------- */
const KINDS = [['', 'Tout'], ['m', 'Films'], ['t', 'Séries']];
const ORDERS = [['date', 'Récents'], ['note', 'Préférés'], ['titre', 'Titre']];
const f = signal({ s: 'todo', m: null, k: '', g: 'Tous', y: 0, p: 'all', sort: 'date' });
const setF = (p) => { f.value = { ...f.value, ...p }; };
const owner = () => (f.value.m && who(f.value.m).name !== '?' ? f.value.m : meId.value);

export function Library() {
  const v = f.value, id = owner(), all = Object.values(libs.value[id] ?? {});
  const g = GENRES.find((i) => i.n === v.g), y = YEARS[v.y];
  const base = all.filter(({ s, t }) => s === v.s && (!v.k || t.k[0] === v.k)
    && (v.g === 'Tous' || t.g?.some((i) => (g[t.k[0]] ?? []).includes(i)))
    && (!v.y || (t.y && (!y.from || t.y >= +y.from.slice(0, 4)) && t.y <= +y.to.slice(0, 4))));
  // Le filtre plateforme a besoin des disponibilités du jour : on ne les demande que s'il est actif.
  const names = v.p === 'all' || (v.p === 'mine' && !mine().length) ? null : v.p === 'mine' ? mine().map((p) => p.n) : [v.p.n];
  const [on, err, retry] = useLoad(async () => {
    if (!names) return null;
    const ok = new Set();
    for (let i = 0; i < base.length; i += 10) await Promise.all(base.slice(i, i + 10).map(async ({ t }) => { if (availability(await cat.where(t.k), names.map((n) => ({ n }))).owned.length) ok.add(t.k); }));
    return ok;
  }, [names?.join(), base.map((e) => e.t.k).join()]);
  const list = base.filter((e) => !names || on?.has(e.t.k))
    .sort((a, b) => (v.sort === 'note' ? level(b.r) - level(a.r) || b.at - a.at : v.sort === 'titre' ? a.t.ti.localeCompare(b.t.ti, 'fr') : (b.d ?? '').localeCompare(a.d ?? '') || b.at - a.at));
  const n = (s) => all.filter((e) => e.s === s).length;
  const chips = [['s', v.sort !== 'date' && ORDERS.find(([k]) => k === v.sort)[1]], ['g', v.g !== 'Tous' && v.g], ['p', names && platName(v.p)], ['y', v.y > 0 && y.n],
    ...(others.value.length ? [['m', id !== meId.value && who(id).name]] : []), ['k', v.k && KINDS.find(([k]) => k === v.k)[1]]];
  return (
    <main>
      <h1>Biblio</h1>
      <Tabs items={[['todo', 'À voir', n('todo')], ['doing', 'En cours', n('doing')], ['seen', 'Vu', n('seen')]]} value={v.s} onChange={(s) => setF({ s })} />
      <section key={v.s}><Filters scope="biblio" chips={chips} />
        {names && err ? <Oops err={err} retry={retry} /> : names && !on && base.length ? <div class="grid"><span class="tile wait" /><span class="tile wait" /><span class="tile wait" /></div>
          : list.length ? <div class="grid">{list.map((e) => <Tile key={e.t.k} t={e.t} onClick={() => show(e.t)} />)}</div>
            : <Empty title={all.some((e) => e.s === v.s) ? 'Aucun résultat' : 'Rien ici'} />}</section>
    </main>
  );
}

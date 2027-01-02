import { useEffect, useRef, useState } from 'preact/hooks';
import { cat, meId, libs, recos, duos, vote, markShown, open, back, who } from '../lib/store.js';
import { GENRES, feed, playable } from '../lib/night.js';
import { availability, brandStyle, openUrl } from '../lib/providers.js';
import { Icon, Cover, Avatar, Empty, Tile, Where, Tabs, useLoad, kind } from '../ui.jsx';
import { Filters, mf } from './tabs.jsx';
import { fling } from '../motion.js';

const names = (ids) => ids.map((i) => who(i).name).join(' et ');
const plural = (n, w) => `${n} ${w}${n > 1 ? 's' : ''}`;
const show = (t) => open({ v: 'title', t });

/* ---------- Onglet : une ligne par personne, ses matchs dessous ---------- */
export function Match() {
  const list = duos.value;
  return (
    <main>
      <h1>Match</h1>
      {!list.length ? <Empty title="Il faut être deux"><button class="big" onClick={() => open({ v: 'me' })}>Inviter</button></Empty>
        : list.map(({ m, list: found, fresh }) => (
          <section class="duo" key={m.id}>
            <div class="with"><Avatar m={m} s={48} />
              <button class="sum" disabled={!found.length} onClick={() => open({ v: 'duo', id: m.id, side: 'match' })}><b>{m.name}</b>
                <span class={found.length ? 'hot' : ''}>{found.length ? plural(found.length, 'match') : 'Pas encore de match'}{fresh.length > 0 && <em>{fresh.length} {fresh.length > 1 ? 'nouveaux' : 'nouveau'}</em>}</span></button>
              <button class="ghost" aria-label={`Swiper avec ${m.name}`} onClick={() => open({ v: 'duo', id: m.id })}>Swiper</button></div>
            {found.length > 0 && <div class="rail">{found.slice(0, 12).map((t) => <button class={fresh.includes(t) ? 'mini new' : 'mini'} key={t.k} aria-label={`${t.ti}${fresh.includes(t) ? ', nouveau match' : ''}`} onClick={() => { markShown(m.id, fresh.filter((x) => x === t)); show(t); }}><Cover t={t} w={185} /></button>)}</div>}
          </section>))}
    </main>
  );
}

function Card({ t, top, onVote }) {
  const el = useRef(), drag = useRef(null);
  const [d] = useLoad(() => cat.details(t.k), [t.k]);
  const move = (dx) => { el.current.style.transform = `translateX(${dx}px) rotate(${dx / 22}deg)`; el.current.style.setProperty('--yes', Math.min(1, Math.max(0, dx / 90))); el.current.style.setProperty('--no', Math.min(1, Math.max(0, -dx / 90))); };
  const end = () => {
    if (!drag.current) return;
    const { dx } = drag.current;
    drag.current = null;
    el.current.classList.remove('held');
    if (Math.abs(dx) > 90) { move(Math.sign(dx) * 520); setTimeout(() => onVote(dx > 0), 160); }
    else if (Math.abs(dx) < 6) { move(0); open({ v: 'title', t }); } else move(0);
  };
  return (
    <div ref={el} class={top ? 'card' : 'card under'} aria-hidden={!top}
      onPointerDown={(e) => { if (!top || drag.current) return; drag.current = { x: e.clientX, dx: 0 }; el.current.setPointerCapture(e.pointerId); el.current.classList.add('held'); }}
      onPointerMove={(e) => { if (drag.current) { drag.current.dx = e.clientX - drag.current.x; move(drag.current.dx); } }}
      onPointerUp={end} onPointerCancel={() => { drag.current = null; el.current.classList.remove('held'); move(0); }}>
      <Cover t={t} w={500} />
      <div class="info"><h2>{t.ti}</h2><p>{kind(t)}{t.y ? `, ${t.y}` : ''}{d?.min ? `, ${d.min} min` : ''}</p><Where d={d} /></div>
      <span class="stamp yes">Partant</span><span class="stamp no">Non</span>
    </div>
  );
}

function Ticket({ t, who: ids }) {
  const [d] = useLoad(() => cat.details(t.k), [t.k]);
  const a = d && availability(d.prov, ids.flatMap((i) => who(i).plat ?? []), d.out);
  const p = a && (a.owned[0] ?? a.incl[0]), href = p && openUrl(p, t.ti, d.prov.link);
  return (
    <div class="ticket"><Cover t={t} w={342} /><div><h2>{t.ti}</h2><p>{d?.min ? `${d.min} min, ` : ''}{names(ids)}</p>
      {!a ? <p>…</p> : p ? (href ? <a class="chip solid" style={brandStyle(p.n)} href={href} target="_blank" rel="noreferrer">{p.n}<Icon n="lien" s={16} /></a> : <b>{p.n}</b>) : a.kind === 'paid' ? <b>Location</b> : a.kind === 'cinema' ? <b>Au cinéma</b> : <b>À trouver soi-même</b>}</div></div>
  );
}

/* ---------- Suggestions sans fin ---------- */
const cursor = { get: (k) => { try { return +localStorage.getItem(k) || 1; } catch { return 1; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* stockage privé */ } } };
/**
 * Pages de titres populaires, dans le même ordre pour les deux : d'abord sur vos plateformes, puis partout.
 * On retient la première page qui a encore quelque chose à proposer, pour ne pas tout relire à chaque ouverture.
 */
function useSuggestions({ id, film, g, platforms, usable, hungry }) {
  const key = JSON.stringify([id, film, g, platforms.map((p) => p.id)]);
  const blank = { key, list: [], phase: 0, page: null, busy: false, end: false, err: null };
  const [state, set] = useState(blank), run = useRef(0), s = state.key === key ? state : blank;
  const load = async () => {
    const mine = ++run.current, opt = { film, genres: GENRES.find((i) => i.n === g)[film ? 'm' : 't'], platforms: s.phase ? [] : platforms };
    const mark = `match:${key}:${s.phase}`, first = s.page === null, page = first ? cursor.get(mark) : s.page + 1;
    set({ ...s, busy: true });
    try {
      const [got, top] = await Promise.all([page > 500 ? [] : cat.browse({ ...opt, sort: 'popular', page }), first ? cat.fresh(opt) : []]); // TMDB s'arrête à 500 pages
      if (mine !== run.current) return;
      if (got.length && page === cursor.get(mark) && !got.some(usable)) cursor.set(mark, page + 1);
      const next = { ...s, busy: false, page, list: [...s.list, ...top, ...got] };
      if (!got.length) Object.assign(next, s.phase || !platforms.length ? { end: true } : { phase: 1, page: null });
      set(next);
    } catch (err) { if (mine === run.current) set({ ...s, busy: false, err }); }
  };
  useEffect(() => { if (hungry && !s.busy && !s.end && !s.err) load(); }, [key, hungry, s.busy, s.end, s.err, s.page, s.phase]);
  return { ...s, retry: () => set({ ...s, err: null }) };
}

/* ---------- Le duo ---------- */
function Swipe({ d }) {
  const { duo, m } = d, film = mf.value.k === 'm', g = mf.value.g;
  const platforms = [...new Map([meId.value, m.id].flatMap((i) => who(i).plat ?? []).map((p) => [p.id, p])).values()];
  const held = useRef([]), past = useRef([]), [hungry, setHungry] = useState(true);
  const more = useSuggestions({ id: m.id, film, g, platforms, usable: playable(duo, libs.value), hungry });
  const list = feed({ duo, libs: libs.value, recos: recos.value.filter((r) => !r.hide?.[meId.value]), extra: more.list, film, genres: GENRES.find((i) => i.n === g)[film ? 'm' : 't'], held: held.current });
  held.current = list.slice(0, 2);
  useEffect(() => setHungry(list.length < 8), [list.length < 8]);
  const go = (t, yes) => { past.current.push(t); vote(m.id, t, yes); };
  const undo = () => { const t = past.current.pop(); held.current = [t, ...held.current]; vote(m.id, t, null); };
  const chips = [['k', film ? 'Films' : 'Séries'], ['g', g !== 'Tous' && g]], top = list[0];
  return <>
    <Filters scope="match" chips={chips} />
    {top ? <div class="deck">{list.slice(0, 2).reverse().map((t) => <Card key={t.k} t={t} top={t === top} onVote={(y) => go(t, y)} />)}</div>
      : more.err ? <Empty title="Hors ligne"><button class="ghost" onClick={more.retry}>Réessayer</button></Empty>
        : more.end ? <Empty title="Tu as tout passé">Change de genre ou passe aux {film ? 'séries' : 'films'}.</Empty> : <div class="deck"><div class="card wait" /></div>}
    <div class="votes">
      <button class="no" disabled={!top} onClick={() => fling(false, () => go(top, false))} aria-label="Non"><Icon n="croix" s={30} /></button>
      <button class="undo" disabled={!past.current.length} onClick={undo} aria-label="Revenir à la carte précédente"><Icon n="annuler" /></button>
      <button class="yes" disabled={!top} onClick={() => fling(true, () => go(top, true))} aria-label="Partant"><Icon n="coeur" s={30} /></button>
    </div>
  </>;
}
function Found({ d, onPick }) {
  // Les nouveaux restent signalés le temps de cette visite.
  const fresh = useRef(new Set()); d.fresh.forEach((t) => fresh.current.add(t.k));
  useEffect(() => { markShown(d.m.id, d.fresh); }, [d.fresh.length]);
  const cell = (t) => <div key={t.k} class={fresh.current.has(t.k) ? 'new' : ''}><Tile t={t} onClick={() => show(t)} /></div>;
  return <>
    {d.list.length ? <div class="grid found">{d.list.map(cell)}</div> : <Empty title="Pas encore de match">Il en faut un « oui » chacun.</Empty>}
    {d.list.length > 1 && <button class="big" onClick={() => onPick(d.list[Math.floor(Math.random() * d.list.length)])}><Icon n="des" />Tirer au sort</button>}
    {d.old.length > 0 && <details class="fold"><summary>Vus depuis<Icon n="bas" /></summary><div class="grid">{d.old.map(cell)}</div></details>}
  </>;
}
export function DuoView({ id, side: from = 'swipe' }) {
  const d = duos.value.find((x) => x.m.id === id);
  const [side, setSide] = useState(from), [pop, setPop] = useState(null), known = useRef(null);
  const key = d?.list.map((t) => t.k).join();
  useEffect(() => {
    if (!d) return;
    const t = known.current && d.fresh.find((x) => !known.current.has(x.k));
    known.current = new Set([...(known.current ?? []), ...d.list.map((x) => x.k)]);
    if (t && side === 'swipe') { setPop({ t, live: true }); markShown(id, [t]); navigator.vibrate?.(60); }
  }, [key]);
  const bar = <header class="bar"><button class="round" onClick={() => (pop ? setPop(null) : back())} aria-label="Retour"><Icon n="dos" /></button><span>{d?.m.name}</span><span class="round" /></header>;
  if (!d) return <div class="screen">{bar}<Empty title="Plus dans le groupe" /></div>;
  if (pop) return <div class="screen end match">{bar}<h1>{pop.live ? "C'est un match" : 'Ce sera celui-là'}</h1><Ticket t={pop.t} who={[meId.value, id]} />
    <button class="big" onClick={() => { setPop(null); if (!pop.live) show(pop.t); }}>{pop.live ? 'Continuer' : 'Voir la fiche'}</button>
    <button class="ghost" onClick={() => { setPop(null); setSide('match'); }}>{pop.live ? `Voir ${d.list.length > 1 ? `les ${d.list.length} matchs` : 'le match'}` : 'Tous les matchs'}</button></div>;
  return <div class={side === 'swipe' ? 'screen swipe' : 'screen pair'}>{bar}
    <Tabs items={[['swipe', 'Swiper'], ['match', 'Matchs', d.list.length, d.list.length > 0]]} value={side} onChange={setSide} />
    {side === 'swipe' ? <Swipe d={d} /> : <Found d={d} onPick={(t) => setPop({ t })} />}
  </div>;
}

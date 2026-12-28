import { useEffect, useRef, useState } from 'preact/hooks';
import { cat, me, meId, others, libs, recos, myNights, nights, startNight, vote, pick, open, back, replaceTop, setEntry, who, say, myLib } from '../lib/store.js';
import { GENRES, buildDeck, matches, done, count } from '../lib/night.js';
import { availability, openUrl } from '../lib/providers.js';
import { Icon, Cover, Avatar, Faces, Where, RateInput, useLoad, ago, kind, today } from '../ui.jsx';

const names = (ids) => ids.map((i) => who(i).name).join(' et ');
const shuffle = (a) => a.map((v) => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);

export function Tonight() {
  const [w, setW] = useState(null), [film, setFilm] = useState(true), [g, setG] = useState(0), [busy, setBusy] = useState(false);
  const guests = w ?? (others.value.length ? [others.value[0].id] : []);
  const flip = (id) => setW(guests.includes(id) ? guests.filter((x) => x !== id) : [...guests, id]);

  async function go() {
    setBusy(true);
    const ids = [meId.value, ...guests], genres = GENRES[g][film ? 'm' : 't'];
    const plat = [...new Map(ids.flatMap((i) => who(i).plat ?? []).map((p) => [p.id, p])).values()];
    let extra = [];
    try {
      const first = 1 + Math.floor(Math.random() * 4);
      const pages = await Promise.all([first, first + 1].map((page) => cat.discover({ film, genres, platforms: plat, page })));
      extra = shuffle(pages.flat());
      if (!extra.length) extra = await cat.discover({ film, genres, platforms: plat, page: 1 });
    } catch { /* hors ligne : on joue avec les listes du groupe */ }
    // Les titres déjà refusés récemment par quelqu'un ne reviennent pas tout de suite.
    const skip = nights.value.filter((n) => Date.now() - n.at < 3 * 864e5).flatMap((n) => ids.flatMap((i) => Object.entries(n.votes?.[i] ?? {}).filter(([, y]) => y === false).map(([k]) => k)));
    const deck = buildDeck({ who: ids, libs: libs.value, recos: recos.value, extra, film, genres, skip });
    setBusy(false);
    if (deck.length < 3) return say('Pas assez de titres : ajoutez des envies ou changez de genre');
    open({ v: 'night', id: startNight({ who: ids, film, deck }) });
  }

  return (
    <main class="tonight">
      <h1>On regarde quoi ce soir ?</h1>
      {others.value.length === 0 ? <div class="empty"><p>Il faut être au moins deux pour matcher.</p><button class="big" onClick={() => open({ v: 'me' })}>Inviter le groupe</button></div> : <div class="launch">
        <div class="duo">{others.value.map((m) => <button key={m.id} aria-pressed={guests.includes(m.id)} onClick={() => flip(m.id)}><Avatar m={m} s={60} />{m.name}</button>)}</div>
        <div class="seg two"><button aria-pressed={film} onClick={() => setFilm(true)}>Un film</button><button aria-pressed={!film} onClick={() => setFilm(false)}>Une série</button></div>
        <div class="chips scroll">{GENRES.map((x, i) => <button key={x.n} class="chip" aria-pressed={g === i} onClick={() => setG(i)}>{x.n}</button>)}</div>
        <button class="big" disabled={!guests.length || busy} onClick={go}>{busy ? 'On prépare les cartes…' : guests.length ? `Choisir avec ${names(guests)}` : 'Choisis avec qui'}</button>
      </div>}
      {myNights.value.length > 0 && <section><h2>Vos soirées</h2><ul class="nights">{myNights.value.slice(0, 6).map((n) => {
        const m = matches(n), p = n.pick && n.deck.find((t) => t.k === n.pick);
        const label = p ? p.ti : !done(n, meId.value) ? 'À toi de choisir' : m.length ? `${m.length} match${m.length > 1 ? 's' : ''}` : n.who.every((x) => done(n, x)) ? 'Aucun match' : `On attend ${names(n.who.filter((x) => !done(n, x)))}`;
        return <li key={n.id}><button onClick={() => open({ v: 'night', id: n.id })}><Faces ids={n.who} s={34} /><span><b>{label}</b><small>{n.film ? 'Film' : 'Série'}, {ago(n.at)}</small></span></button></li>;
      })}</ul></section>}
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
      <span class="stamp yes">Partant</span><span class="stamp no">Pas ce soir</span>
    </div>
  );
}

function Ticket({ t, n }) {
  const [d] = useLoad(() => cat.details(t.k), [t.k]);
  const a = d && availability(d.prov, n.who.flatMap((i) => who(i).plat ?? []));
  const p = a && (a.owned[0] ?? a.incl[0]), href = p && openUrl(p, t.ti, d.prov.link);
  return (
    <div class="ticket"><Cover t={t} w={342} /><div><h2>{t.ti}</h2><p>{d?.min ? `${d.min} min, ` : ''}{names(n.who)}</p>
      {!a ? <p>…</p> : p ? (href ? <a class="chip solid" href={href} target="_blank" rel="noreferrer">{p.n}<Icon n="lien" s={16} /></a> : <b>Sur {p.n}</b>) : a.kind === 'paid' ? <b>En location ou achat</b> : <b>À trouver par soi-même</b>}</div></div>
  );
}

export function NightView({ id }) {
  const n = nights.value.find((x) => x.id === id);
  const found = n ? matches(n) : [];
  const known = useRef(null), [pop, setPop] = useState(null);
  const key = found.map((t) => t.k).join();
  useEffect(() => {
    if (!n) return;
    if (known.current && !n.pick) { const fresh = found.find((t) => !known.current.includes(t.k)); if (fresh) { setPop(fresh); navigator.vibrate?.(60); } }
    known.current = found.map((t) => t.k);
  }, [key, !!n]);
  if (!n) return <div class="screen"><header class="bar"><button class="round" onClick={back} aria-label="Retour"><Icon n="dos" /></button></header><p class="empty">Cette soirée n'est plus disponible.</p></div>;

  const mine = n.votes?.[meId.value] ?? {}, left = n.deck.filter((t) => mine[t.k] == null);
  const mates = n.who.filter((x) => x !== meId.value), waiting = mates.filter((x) => !done(n, x));
  const chosen = n.pick && n.deck.find((t) => t.k === n.pick);
  const choose = (t) => { pick(n.id, t.k); setPop(null); };
  const last = n.deck[n.deck.length - left.length - 1];
  const bar = <header class="bar"><button class="round" onClick={back} aria-label="Retour"><Icon n="dos" /></button><span>{names(mates)}</span><span class="soft">{left.length ? `${n.deck.length - left.length + 1} sur ${n.deck.length}` : ''}</span></header>;

  if (chosen) {
    const e = myLib.value[chosen.k];
    return <div class="screen end">{bar}<h1>Ce soir, c'est réglé</h1><Ticket t={chosen} n={n} />
      {e?.s === 'seen' ? <div class="after"><p>Alors, c'était comment ?</p><RateInput r={e.r ?? 0} onRate={(r) => setEntry(chosen, { r })} /></div> : <button class="big" onClick={() => setEntry(chosen, { s: 'seen', d: today() })}><Icon n="coche" />On l'a regardé</button>}
      <button class="ghost" onClick={() => open({ v: 'title', t: chosen })}>Voir la fiche</button><button class="link" onClick={() => pick(n.id, null)}>Changer d'avis</button></div>;
  }
  if (pop) return <div class="screen end match">{bar}<h1>Ça matche !</h1><Ticket t={pop} n={n} /><button class="big" onClick={() => choose(pop)}>On regarde ça</button><button class="ghost" onClick={() => setPop(null)}>{left.length ? 'Continuer les cartes' : 'Voir tous les matchs'}</button></div>;
  if (left.length) return (
    <div class="screen swipe">{bar}
      <div class="deck">{left.slice(0, 2).reverse().map((t) => <Card key={t.k} t={t} top={t === left[0]} onVote={(y) => vote(n.id, t.k, y)} />)}</div>
      <div class="votes">
        <button class="no" onClick={() => vote(n.id, left[0].k, false)} aria-label="Pas ce soir"><Icon n="croix" s={30} /></button>
        <button class="undo" disabled={!last} onClick={() => vote(n.id, last.k, null)} aria-label="Revenir à la carte précédente"><Icon n="annuler" /></button>
        <button class="yes" onClick={() => vote(n.id, left[0].k, true)} aria-label="Partant"><Icon n="coeur" s={30} /></button>
      </div>
      {found.length > 0 && <button class="link" onClick={() => setPop(found[0])}>{found.length} match{found.length > 1 ? 's' : ''} déjà</button>}
    </div>
  );
  return (
    <div class="screen end">{bar}
      <h1>{found.length ? (found.length > 1 ? `${found.length} matchs` : 'Un match') : waiting.length ? `On attend ${names(waiting)}` : 'Pas de match cette fois'}</h1>
      {waiting.length > 0 && <p>{waiting.map((x) => `${who(x).name} en est à ${count(n, x)} sur ${n.deck.length}`).join(', ')}. L'écran se met à jour tout seul.</p>}
      {found.length > 0 && <><div class="grid">{found.map((t) => <button class="tile" key={t.k} onClick={() => setPop(t)}><Cover t={t} /><small>{t.ti}</small></button>)}</div>
        {found.length > 1 && <button class="big" onClick={() => choose(found[Math.floor(Math.random() * found.length)])}><Icon n="des" />Tirer au sort</button>}</>}
      {!found.length && !waiting.length && <><p>Voilà ce que chacun avait gardé. Quelqu'un cède ?</p>{n.who.map((x) => {
        const l = n.deck.filter((t) => n.votes?.[x]?.[t.k]);
        return l.length > 0 && <section key={x}><h2>{who(x).name}</h2><div class="rail">{l.map((t) => <button class="tile" key={t.k} onClick={() => setPop(t)}><Cover t={t} /></button>)}</div></section>;
      })}<button class="big" onClick={back}>Relancer d'autres cartes</button></>}
    </div>
  );
}

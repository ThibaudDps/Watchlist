import { useEffect, useRef, useState } from 'preact/hooks';
import { cat, me, meId, others, libs, recos, myNights, invites, nights, startNight, vote, pick, open, back, replaceTop, setEntry, who, say, myLib } from '../lib/store.js';
import { GENRES, SPANS, genresFor, buildDeck, matches, done, count, over } from '../lib/night.js';
import { availability, brandStyle, openUrl } from '../lib/providers.js';
import { Icon, Cover, Avatar, Empty, Faces, Where, RateInput, useLoad, ago, kind, today } from '../ui.jsx';

const names = (ids) => ids.map((i) => who(i).name).join(' et ');
const shuffle = (a) => a.map((v) => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);

const left = (n) => { const h = (n.end - Date.now()) / 36e5; return h > 36 ? `${Math.round(h / 24)} jours` : h > 1 ? `${Math.round(h)} h` : 'Bientôt fini'; };

function Session({ n }) {
  const m = matches(n), p = n.pick && n.deck.find((t) => t.k === n.pick), mates = n.who.filter((i) => i !== meId.value);
  const [label, hot] = p ? [p.ti] : m.length ? [`${m.length} match${m.length > 1 ? 's' : ''}`, true] : over(n) ? ['Pas de match'] : !done(n, meId.value) ? ['À toi de jouer', true] : n.who.every((i) => done(n, i)) ? ['Pas de match'] : ['En attente'];
  return <li><button onClick={() => open({ v: 'night', id: n.id })}><Faces ids={mates} s={36} /><span><b>{names(mates)}</b><small>{n.film ? 'Film' : 'Série'}{!p && n.end && !over(n) ? ` · ${left(n)}` : ` · ${ago(n.at)}`}</small></span><em class={hot ? 'hot' : ''}>{label}</em></button></li>;
}

export function Match() {
  const [w, setW] = useState(null), [film, setFilm] = useState(true), [g, setG] = useState('Tous'), [span, setSpan] = useState(0), [busy, setBusy] = useState(false);
  const guests = w ?? (others.value.length === 1 ? [others.value[0].id] : []);
  const flip = (id) => setW(guests.includes(id) ? guests.filter((i) => i !== id) : [...guests, id]);
  const invited = invites.value, rest = myNights.value.filter((n) => !invited.includes(n)).slice(0, 5);

  async function go() {
    setBusy(true);
    const ids = [meId.value, ...guests], genres = GENRES.find((i) => i.n === g)[film ? 'm' : 't'];
    const platforms = [...new Map(ids.flatMap((i) => who(i).plat ?? []).map((p) => [p.id, p])).values()];
    let extra = [];
    try {
      const page = 1 + Math.floor(Math.random() * 3);
      const lists = await Promise.all([cat.fresh({ film, genres, platforms }), ...[page, page + 1].map((i) => cat.browse({ film, genres, platforms, sort: 'popular', page: i }))]);
      extra = shuffle(lists.flat());
    } catch { /* hors ligne : on joue avec les listes du groupe */ }
    // Les titres refusés récemment par quelqu'un ne reviennent pas tout de suite.
    const skip = nights.value.filter((n) => Date.now() - n.at < 3 * 864e5).flatMap((n) => ids.flatMap((i) => Object.entries(n.votes?.[i] ?? {}).filter(([, y]) => y === false).map(([k]) => k)));
    const deck = buildDeck({ who: ids, libs: libs.value, recos: recos.value, extra, film, genres, skip });
    setBusy(false);
    if (deck.length < 3) return say('Pas assez de titres');
    open({ v: 'night', id: startNight({ who: ids, film, deck, end: SPANS[span].end() }) });
  }

  return (
    <main>
      <h1>Match</h1>
      {others.value.length === 0 ? <Empty title="Il faut être deux"><button class="big" onClick={() => open({ v: 'me' })}>Inviter</button></Empty> : <>
        {invited.map((n) => <div class="invite" key={n.id}><Avatar m={who(n.by)} s={36} /><h2>{who(n.by).name} t'invite</h2><button class="big" onClick={() => open({ v: 'night', id: n.id })}>Jouer</button></div>)}
        <section><h2>Avec qui ?</h2><div class="duo">{others.value.map((m) => <button key={m.id} aria-pressed={guests.includes(m.id)} onClick={() => flip(m.id)}><Avatar m={m} s={52} />{m.name}</button>)}</div></section>
        <div class="seg two"><button aria-pressed={film} onClick={() => setFilm(true)}>Film</button><button aria-pressed={!film} onClick={() => { setFilm(false); if (!genresFor(false).some((i) => i.n === g)) setG('Tous'); }}>Série</button></div>
        <section><h2>Genre</h2><div class="chips scroll">{genresFor(film).map((i) => <button key={i.n} class="chip" aria-pressed={g === i.n} onClick={() => setG(i.n)}>{i.n}</button>)}</div></section>
        <section><h2>Durée</h2><div class="chips">{SPANS.map((i, k) => <button key={i.n} class="chip" aria-pressed={span === k} onClick={() => setSpan(k)}>{i.n}</button>)}</div></section>
        <button class="big" disabled={!guests.length || busy} onClick={go}>{busy ? '…' : 'Lancer'}</button>
        {rest.length > 0 && <section><h2>Sessions</h2><ul class="nights">{rest.map((n) => <Session key={n.id} n={n} />)}</ul></section>}
      </>}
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
  const a = d && availability(d.prov, n.who.flatMap((i) => who(i).plat ?? []), d.out);
  const p = a && (a.owned[0] ?? a.incl[0]), href = p && openUrl(p, t.ti, d.prov.link);
  return (
    <div class="ticket"><Cover t={t} w={342} /><div><h2>{t.ti}</h2><p>{d?.min ? `${d.min} min, ` : ''}{names(n.who)}</p>
      {!a ? <p>…</p> : p ? (href ? <a class="chip solid" style={brandStyle(p.n)} href={href} target="_blank" rel="noreferrer">{p.n}<Icon n="lien" s={16} /></a> : <b>{p.n}</b>) : a.kind === 'paid' ? <b>Location</b> : a.kind === 'cinema' ? <b>Au cinéma</b> : <b>À trouver soi-même</b>}</div></div>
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
  if (!n) return <div class="screen"><header class="bar"><button class="round" onClick={back} aria-label="Retour"><Icon n="dos" /></button></header><p class="empty">Session introuvable</p></div>;

  const mine = n.votes?.[meId.value] ?? {}, rest = n.deck.filter((t) => mine[t.k] == null);
  const mates = n.who.filter((x) => x !== meId.value), waiting = over(n) ? [] : mates.filter((x) => !done(n, x));
  const chosen = n.pick && n.deck.find((t) => t.k === n.pick);
  const choose = (t) => { pick(n.id, t.k); setPop(null); };
  const last = n.deck[n.deck.length - rest.length - 1];
  const bar = <header class="bar"><button class="round" onClick={back} aria-label="Retour"><Icon n="dos" /></button><span>{names(mates)}</span><span class="soft">{rest.length ? `${n.deck.length - rest.length + 1} sur ${n.deck.length}` : ''}</span></header>;

  if (chosen) {
    const e = myLib.value[chosen.k];
    return <div class="screen end">{bar}<h1>C'est choisi</h1><Ticket t={chosen} n={n} />
      {e?.s === 'seen' ? <div class="after"><h2>Ta note</h2><RateInput r={e.r ?? 0} onRate={(r) => setEntry(chosen, { r })} /></div> : <button class="big" onClick={() => setEntry(chosen, { s: 'seen', d: today() })}><Icon n="oeil" />Vu</button>}
      <button class="ghost" onClick={() => open({ v: 'title', t: chosen })}>Fiche</button><button class="link" onClick={() => pick(n.id, null)}>Changer d'avis</button></div>;
  }
  if (pop) return <div class="screen end match">{bar}<h1>C'est un match</h1><Ticket t={pop} n={n} /><button class="big" onClick={() => choose(pop)}>On regarde ça</button><button class="ghost" onClick={() => setPop(null)}>{rest.length ? 'Continuer' : 'Tous les matchs'}</button></div>;
  if (rest.length && !over(n)) return (
    <div class="screen swipe">{bar}
      <div class="deck">{rest.slice(0, 2).reverse().map((t) => <Card key={t.k} t={t} top={t === rest[0]} onVote={(y) => vote(n.id, t.k, y)} />)}</div>
      <div class="votes">
        <button class="no" onClick={() => vote(n.id, rest[0].k, false)} aria-label="Pas ce soir"><Icon n="croix" s={30} /></button>
        <button class="undo" disabled={!last} onClick={() => vote(n.id, last.k, null)} aria-label="Revenir à la carte précédente"><Icon n="annuler" /></button>
        <button class="yes" onClick={() => vote(n.id, rest[0].k, true)} aria-label="Partant"><Icon n="coeur" s={30} /></button>
      </div>
      {found.length > 0 && <button class="link" onClick={() => setPop(found[0])}>{found.length} match{found.length > 1 ? 's' : ''}</button>}
    </div>
  );
  return (
    <div class="screen end">{bar}
      <h1>{found.length ? (found.length > 1 ? `${found.length} matchs` : 'Un match') : waiting.length ? `On attend ${names(waiting)}` : 'Pas de match'}</h1>
      {waiting.length > 0 && <><ul class="wait-list">{waiting.map((i) => <li key={i}><Avatar m={who(i)} s={56} /><div class="meter"><i style={`width:${(count(n, i) / n.deck.length) * 100}%`} /></div></li>)}</ul><p class="soft">Reste ici, le match s'affiche en direct.</p></>}
      {found.length > 0 && <><div class="grid">{found.map((t) => <button class="tile open" key={t.k} onClick={() => setPop(t)}><Cover t={t} /></button>)}</div>
        {found.length > 1 && <button class="big" onClick={() => choose(found[Math.floor(Math.random() * found.length)])}><Icon n="des" />Tirer au sort</button>}</>}
      {!found.length && !waiting.length && <>{n.who.map((x) => {
        const l = n.deck.filter((t) => n.votes?.[x]?.[t.k]);
        return l.length > 0 && <section key={x}><h2>{who(x).name}</h2><div class="rail">{l.map((t) => <button class="tile open" key={t.k} onClick={() => setPop(t)}><Cover t={t} /></button>)}</div></section>;
      })}<button class="big" onClick={back}>Rejouer</button></>}
    </div>
  );
}

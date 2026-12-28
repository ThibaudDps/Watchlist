import { useRef, useState } from 'preact/hooks';
import { cat, me, myLib, libs, others, members, setEntry, sendReco, open, back, replaceTop, who, say } from '../lib/store.js';
import { availability, brandStyle, openUrl } from '../lib/providers.js';
import { exploreGenre } from './tabs.jsx';
import { norm, sameRole } from '../lib/voices.js';
import { Icon, Toggle, Face, Cover, Tile, Logo, Public, RateInput, Stars, Avatar, useLoad, today } from '../ui.jsx';

function Platforms({ d }) {
  const a = availability(d.prov, me.value?.plat, d.out);
  const row = (p, mine) => {
    const href = openUrl(p, d.ti, d.prov.link);
    const body = <><Logo p={p} /><b>{p.n}</b>{mine && <small>ton abo</small>}{href && <Icon n="lien" s={18} />}</>;
    return <li key={p.n}>{href ? <a href={href} target="_blank" rel="noreferrer">{body}</a> : <span>{body}</span>}</li>;
  };
  return (
    <section>
      <h2>Où regarder</h2>
      {a.incl.length > 0 && <ul class="plats">{a.owned.map((p) => row(p, true))}{a.incl.filter((p) => !a.owned.includes(p)).map((p) => row(p))}</ul>}
      {a.kind === 'paid' && <p>Hors abonnement</p>}
      {a.paid.length > 0 && <p class="soft">Location ou achat : {a.paid.map((p) => p.n).join(', ')}.</p>}
      {a.kind === 'none' && <p class="none">Sur aucune plateforme. À trouver soi-même.</p>}
      {a.kind === 'cinema' && <p class="none">Au cinéma</p>}
      {d.prov.link && <p class="soft">Source : <a href={d.prov.link} target="_blank" rel="noreferrer">JustWatch</a></p>}
    </section>
  );
}

const Person = ({ p }) => <button class="name-link" onClick={() => open({ v: 'person', id: `p${p.i}`, p })}>{p.n}</button>;

function Cast({ d }) {
  const [fr, err] = useLoad(() => cat.french(d.k, d.wd), [d.k]);
  const voices = fr?.voices ?? [];
  const voiceOf = (c) => voices.find((v) => v.actor && norm(v.actor) === norm(c.n)) ?? voices.find((v) => !v.actor && sameRole(c.c, v.role));
  const orphan = voices.filter((v) => !d.cast.some((c) => voiceOf(c) === v)).slice(0, 12);
  return (
    <>
      {d.cast.length > 0 && <section>
        <h2>Casting</h2>
        <ul class="cast">
          {d.cast.slice(0, 24).map((c) => {
            const v = voiceOf(c);
            return <li key={c.n + c.c}><Face p={c}><span>{c.c}</span>{v && <em>VF {v.voice}</em>}</Face></li>;
          })}
          {orphan.map((v) => <li key={v.voice + v.role}><i>{v.voice[0]}</i><b>{v.actor || v.role}</b><em>VF {v.voice}</em></li>)}
        </ul>
        {fr && !voices.length && <p class="soft">VF inconnue. <a target="_blank" rel="noreferrer" href={`https://www.google.com/search?q=${encodeURIComponent(`"${d.ti}" ${d.y ?? ''} doublage voix françaises`)}`}>Chercher</a></p>}
        {err && <p class="soft">VF indisponible hors ligne</p>}
      </section>}
      <Links d={d} fr={fr} />
    </>
  );
}
function Links({ d, fr }) {
  const l = [
    ['AlloCiné', fr?.allocine], ['Wikipédia', fr?.wiki],
    ['IMDb', /^tt/.test(d.imdb ?? '') && `https://www.imdb.com/title/${d.imdb}/`], ['Site officiel', /^https?:/.test(d.web ?? '') && d.web],
  ].filter(([, u]) => u);
  return l.length > 0 && <section><h2>Liens</h2><p class="chips">{l.map(([n, u]) => <a class="chip" key={n} href={u} target="_blank" rel="noreferrer">{n}</a>)}</p></section>;
}

const date = (d) => new Date(`${d}T12:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
const label = (type, code) => { try { return new Intl.DisplayNames('fr', { type }).of(code); } catch { return code; } };
const STATUS = { 'Returning Series': 'En cours', Ended: 'Terminée', Canceled: 'Annulée', 'In Production': 'En production', Planned: 'Annoncée', Released: null, 'Post Production': 'En postproduction' };

function Facts({ d }) {
  const film = d.k[0] === 'm', o = d.out ?? {};
  const rows = [
    ...(film ? [['Sortie en France', o.cinema && date(o.cinema)], ['Première sortie', o.first && o.first !== o.cinema && date(o.first)], ['Sortie numérique', o.digital && date(o.digital)], ['Sortie DVD et Blu-ray', o.physical && date(o.physical)]]
      : [['Première diffusion', o.first && date(o.first)], ['Dernier épisode', o.last && date(o.last)], ['Prochain épisode', o.next?.d && `${date(o.next.d)}, saison ${o.next.s}, épisode ${o.next.e}`]]),
    ['Statut', STATUS[d.status]],
    [film ? 'Réalisation' : 'Création', d.dirs.length > 0 && d.dirs.map((p, i) => <span key={p.i}>{i > 0 && ', '}<Person p={p} /></span>)], ['Genres', d.genres.join(', ')], ['Titre original', d.orig !== d.ti && d.orig],
    ...(d.team ?? []).map(([n, l]) => [n, l.join(', ')]),
    ['Pays', d.countries?.map((c) => label('region', c)).join(', ')], ['Langue originale', d.lang && label('language', d.lang)],
    ['Classification', d.age && (/^\d+$/.test(d.age) ? `${d.age} ans et plus` : d.age === 'U' ? 'Tous publics' : d.age)],
    ['Voix françaises', 'Source Wikipédia, CC BY-SA'],
  ].filter(([, v]) => v);
  return rows.length > 0 && <details class="fold"><summary>Détails<Icon n="bas" /></summary><dl>{rows.map(([n, v]) => <div key={n}><dt>{n}</dt><dd>{v}</dd></div>)}</dl></details>;
}
const Seasons = ({ d }) => d.parts?.length > 0 && (
  <details class="fold"><summary>Saisons<Icon n="bas" /></summary><div class="seasons">{d.parts.map((s) => {
    const head = <><b>Saison {s.n}</b><span>{s.eps ? `${s.eps} épisode${s.eps > 1 ? "s" : ""}` : ""}{s.d ? `, ${s.d.slice(0, 4)}` : ''}</span></>;
    return s.ov ? <details key={s.n}><summary>{head}</summary><p>{s.ov}</p></details> : <p class="row" key={s.n}>{head}</p>;
  })}</div></details>
);
function Saga({ d }) {
  const [list] = useLoad(() => cat.saga(d.saga.id), [d.saga.id]);
  const rest = list?.filter((t) => t.k !== d.k);
  return rest?.length > 0 && <section><h2>{d.saga.n}</h2><div class="rail">{rest.map((r) => <Tile key={r.k} t={r} mark={false} onClick={() => open({ v: 'title', t: r })} />)}</div></section>;
}

function Actions({ t }) {
  const e = myLib.value[t.k], film = t.k[0] === 'm';
  const set = (s) => { navigator.vibrate?.(15); setEntry(t, e?.s === s ? null : { s, d: s === 'seen' ? e?.d ?? today() : null }); };
  const on = (s) => e?.s === s;
  return (
    <div class="acts">
      <button aria-pressed={on('seen')} onClick={() => set('seen')}><Toggle n="oeil" on={on('seen')} />Vu</button>
      {!film && <button aria-pressed={on('doing')} onClick={() => set('doing')}><Toggle n="play" on={on('doing')} />En cours</button>}
      <button aria-pressed={on('todo')} onClick={() => set('todo')}><Toggle n="carteplus" on={on('todo')} />À voir</button>
      <button onClick={() => open({ v: 'reco', t })}><Icon n="recos" />Recommander</button>
    </div>
  );
}
function Review({ t }) {
  const e = myLib.value[t.k];
  const [note, setNote] = useState(e?.n ?? '');
  return e && e.s !== 'todo' && (
    <section class="mine"><h2>Ton avis</h2>
      <RateInput r={e.r ?? 0} onRate={(r) => setEntry(t, { r })} />
      <label class="field"><textarea id="avis" rows="2" maxLength={400} value={note} aria-label="Ton avis" placeholder="Un mot pour le groupe" onInput={(x) => setNote(x.target.value)} onBlur={() => note !== (e.n ?? '') && setEntry(t, { n: note.trim() })} /></label>
      {e.s === 'seen' && <label class="field line">Vu le<input id="vu-le" type="date" max={today()} value={e.d ?? ''} onChange={(x) => setEntry(t, { d: x.target.value || null })} /></label>}
    </section>
  );
}

/** Boutons du bas : la plateforme, à sa couleur, et la bande-annonce s'il y en a une. */
function Watch({ d }) {
  if (!d) return <footer class="watch"><span class="big off">…</span></footer>;
  const a = availability(d.prov, me.value?.plat, d.out), p = a.owned[0] ?? a.incl[0];
  const href = p ? openUrl(p, d.ti, d.prov.link) : a.kind === 'paid' ? d.prov.link : null;
  const text = p ? `Regarder sur ${p.n}` : { paid: 'Louer ou acheter', cinema: 'Au cinéma', none: 'À trouver soi-même' }[a.kind];
  return (
    <footer class="watch">
      {href ? <a class="big" style={p ? brandStyle(p.n) : ''} href={href} target="_blank" rel="noreferrer"><span>{text}</span></a> : <span class="big off">{text}</span>}
      {d.trailer && <a class="ghost" href={d.trailer.url} target="_blank" rel="noreferrer" aria-label={`Bande-annonce${d.trailer.fr ? '' : ' en version originale'}`}><Icon n="play" s={18} />Trailer{!d.trailer.fr && <small>VO</small>}</a>}
    </footer>
  );
}
function Art({ d, t, err }) {
  if (!d && !err) return <div class="art" />;
  const src = d?.art ?? d?.p ?? t.p;
  return <div class="art"><Cover t={{ ...t, p: src }} w={780} eager /></div>;
}

function Circle({ t }) {
  const rows = others.value.map((m) => [m, libs.value[m.id]?.[t.k]]).filter(([, e]) => e);
  return rows.length > 0 && (
    <section><h2>Le groupe</h2><ul class="people">{rows.map(([m, e]) => (
      <li key={m.id}><Avatar m={m} /><div><b>{m.name}</b>{e.s === 'todo' ? <span>veut le voir</span> : e.r ? <Stars r={e.r} /> : <span>{e.s === 'seen' ? "l'a vu" : 'regarde en ce moment'}</span>}{e.n && <p>{e.n}</p>}</div></li>
    ))}</ul></section>
  );
}

export function TitleView({ t }) {
  const [d, err, retry] = useLoad(() => cat.details(t.k), [t.k]);
  const x = d ?? t;
  const len = d?.min ? (d.min > 59 ? `${Math.floor(d.min / 60)} h ${String(d.min % 60).padStart(2, '0')}` : `${d.min} min`) : d?.seasons ? `${d.seasons} saison${d.seasons > 1 ? 's' : ''}` : null;
  const box = useRef(), more = useRef();
  const e = myLib.value[t.k];
  return (
    <div class="film">
      <article class="screen title" ref={box}>
        <header class="float"><button onClick={back} aria-label="Fermer"><Icon n="croix" s={20} /></button></header>
        <div class="first">
          <Art d={d} t={t} err={err} />
          <h1>{x.ti}</h1>
          <p class="soft">{x.y}{d?.dirs.slice(0, 2).map((p, i) => <span key={p.i}>{i ? ', ' : x.y ? ' · ' : ''}<Person p={p} /></span>)}</p>
          {len && <p class="len">{len}</p>}
          {d?.vote && <Public v={d.vote} />}
          {d?.genres.length > 0 && <ul class="tags">{d.genres.slice(0, 3).map((g, i) => <li key={g}><button aria-label={`Explorer : ${g}`} onClick={() => exploreGenre(x, g, d.g[i])}>{g}</button></li>)}</ul>}
          <Actions t={x} />
          {e?.s === 'seen' && !e.r && <RateInput r={0} onRate={(r) => setEntry(x, { r })} />}
          <button class="down" onClick={() => more.current.scrollIntoView({ behavior: 'smooth' })} aria-label="Voir la fiche complète"><Icon n="bas" /></button>
        </div>
        <div class="rest" ref={more}>
      {err && <div class="empty"><h2>Hors ligne</h2><button class="ghost" onClick={retry}>Réessayer</button></div>}
      {d && <>
        {d.ov && <section><h2>Synopsis</h2><p>{d.ov}</p></section>}
        <Platforms d={d} />
        <Review key={t.k} t={x} />
        <Circle t={t} />
        <Cast d={d} />
        <Facts d={d} />
        <Seasons d={d} />
        {d.saga && <Saga d={d} />}
        {d.recs.length > 0 && <section><h2>Similaires</h2><div class="rail">{d.recs.map((r) => <Tile key={r.k} t={r} mark={false} onClick={() => open({ v: 'title', t: r })} />)}</div></section>}
      </>}
        </div>
      </article>
      <Watch d={d} />
    </div>
  );
}

export function RecoView({ t }) {
  const [to, setTo] = useState([]), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false);
  const flip = (id) => setTo(to.includes(id) ? to.filter((x) => x !== id) : [...to, id]);
  const send = () => { sendReco(t, to, msg.trim()); back(); say(`Reco envoyée à ${to.map((i) => who(i).name).join(' et ')}`); };
  // La reco part dans l'appli une fois le partage choisi ; fermer la fenêtre de partage n'envoie rien.
  const share = async () => {
    const text = `${me.value.name} te recommande « ${t.ti} »${t.y ? ` (${t.y})` : ''}.${msg.trim() ? ` ${msg.trim()}` : ''}${to.length ? ' Regarde dans Watchlist.' : ''}`;
    setBusy(true);
    try { if (navigator.share) await navigator.share({ text }); else await navigator.clipboard.writeText(text); }
    catch (e) { setBusy(false); if (e.name !== 'AbortError') say('Partage impossible'); return; }
    if (to.length) send(); else { back(); say(navigator.share ? 'Message partagé' : 'Message copié'); }
  };
  const byMessage = <button type="button" class="ghost" disabled={busy} onClick={share}>Envoyer par message</button>;
  return (
    <form class="screen sheet" onSubmit={(e) => { e.preventDefault(); send(); }}>
      <header class="bar"><button type="button" class="round" onClick={back} aria-label="Fermer"><Icon n="croix" /></button></header>
      <div class="hero small"><Cover t={t} /><div><h1>Recommander</h1><p class="soft">{t.ti}</p></div></div>
      {others.value.length === 0 ? <div class="empty"><h2>Tu es seul ici</h2><button type="button" class="ghost" onClick={() => replaceTop({ v: 'me' })}>Inviter</button>{byMessage}</div> : <>
        <ul class="pick">{others.value.map((m) => {
          const e = libs.value[m.id]?.[t.k];
          return <li key={m.id}><button type="button" aria-pressed={to.includes(m.id)} onClick={() => flip(m.id)}><Avatar m={m} s={36} /><b>{m.name}</b><span>{e?.s === 'seen' ? 'déjà vu' : e?.s === 'todo' ? 'dans ses envies' : e ? 'en cours' : ''}</span><i>{to.includes(m.id) && <Icon n="coche" s={18} />}</i></button></li>;
        })}</ul>
        <label class="field">Un mot<textarea id="mot" rows="3" maxLength={280} value={msg} placeholder="Facultatif" onInput={(e) => setMsg(e.target.value)} /></label>
        <div class="send"><button class="big" disabled={!to.length || busy}>Envoyer</button>{byMessage}</div></>}
    </form>
  );
}

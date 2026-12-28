import { useState } from 'preact/hooks';
import { cat, me, myLib, libs, others, members, setEntry, sendReco, open, back, replaceTop, say, who } from '../lib/store.js';
import { availability, openUrl } from '../lib/providers.js';
import { norm } from '../lib/voices.js';
import { Icon, Cover, Tile, Logo, RateInput, Stars, Avatar, useLoad, today, kind } from '../ui.jsx';

export const STATES = { todo: 'À voir', doing: 'En cours', seen: 'Vu' };

function Platforms({ d }) {
  const a = availability(d.prov, me.value?.plat);
  const row = (p, mine) => {
    const href = openUrl(p, d.ti, d.prov.link);
    const body = <><Logo p={p} /><b>{p.n}</b>{mine && <small>dans tes abonnements</small>}{href && <Icon n="lien" s={18} />}</>;
    return <li key={p.n}>{href ? <a href={href} target="_blank" rel="noreferrer">{body}</a> : <span>{body}</span>}</li>;
  };
  return (
    <section>
      <h2>Où regarder</h2>
      {a.incl.length > 0 && <ul class="plats">{a.owned.map((p) => row(p, true))}{a.incl.filter((p) => !a.owned.includes(p)).map((p) => row(p))}</ul>}
      {a.kind === 'paid' && <p>Dans aucun abonnement en France pour le moment.</p>}
      {a.paid.length > 0 && <p class="soft">Location ou achat : {a.paid.map((p) => p.n).join(', ')}.</p>}
      {a.kind === 'none' && <p class="none">Sur aucune plateforme en France. À trouver par soi-même.</p>}
      {d.prov.link && <p class="soft">Disponibilités : <a href={d.prov.link} target="_blank" rel="noreferrer">JustWatch</a></p>}
    </section>
  );
}

function Cast({ d }) {
  const [fr, err] = useLoad(() => cat.french(d.k, d.wd), [d.k]);
  const [all, setAll] = useState(false);
  const voices = fr?.voices ?? [];
  const voiceOf = (c) => voices.find((v) => v.actor && norm(v.actor) === norm(c.n)) ?? voices.find((v) => !v.actor && v.role && norm(c.c).startsWith(norm(v.role)));
  const list = all ? d.cast : d.cast.slice(0, 6);
  const orphan = voices.filter((v) => !d.cast.some((c) => voiceOf(c) === v)).slice(0, 12);
  return (
    <>
      {d.cast.length > 0 && <section>
        <h2>Casting et voix françaises</h2>
        <ul class="cast">
          {list.map((c) => {
            const v = voiceOf(c);
            return <li key={c.n + c.c}><b>{c.n}</b><span>{c.c}</span>{v && <em>Voix : {v.voice}</em>}</li>;
          })}
          {(all || d.cast.length <= 6) && orphan.map((v) => <li key={v.voice + v.role}><b>{v.actor || v.role}</b><em>Voix : {v.voice}</em></li>)}
        </ul>
        {d.cast.length > 6 && !all && <button class="link" onClick={() => setAll(true)}>Voir tout le casting</button>}
        {fr && !voices.length && <p class="soft">Voix françaises non renseignées. <a target="_blank" rel="noreferrer" href={`https://www.google.com/search?q=${encodeURIComponent(`"${d.ti}" ${d.y ?? ''} doublage voix françaises`)}`}>Chercher</a></p>}
        {err && <p class="soft">Voix françaises indisponibles hors ligne.</p>}
        {voices.length > 0 && fr.wiki && <p class="soft">Voix : <a href={fr.wiki} target="_blank" rel="noreferrer">Wikipédia</a>, CC BY-SA</p>}
      </section>}
      <Links d={d} fr={fr} />
    </>
  );
}
function Links({ d, fr }) {
  const l = [
    ['Bande-annonce', d.trailer], ['AlloCiné', fr?.allocine], ['Wikipédia', fr?.wiki],
    ['IMDb', /^tt/.test(d.imdb ?? '') && `https://www.imdb.com/title/${d.imdb}/`], ['Site officiel', /^https?:/.test(d.web ?? '') && d.web],
  ].filter(([, u]) => u);
  return l.length > 0 && <section><h2>Liens</h2><p class="chips">{l.map(([n, u]) => <a class="chip" key={n} href={u} target="_blank" rel="noreferrer">{n}</a>)}</p></section>;
}

function Mine({ t }) {
  const e = myLib.value[t.k];
  const [note, setNote] = useState(e?.n ?? '');
  const film = t.k[0] === 'm';
  const set = (s) => {
    if (e?.s === s) { setEntry(t, null); say('Retiré de ta bibliothèque'); return; }
    setEntry(t, s === 'seen' ? { s, d: e?.d ?? today() } : { s, d: null });
    say(s === 'todo' ? 'Ajouté à tes envies' : s === 'seen' ? 'Ajouté à tes vus' : 'En cours');
  };
  return (
    <div class="mine">
      <div class={film ? 'seg two' : 'seg'}>
        {Object.entries(STATES).filter(([s]) => !film || s !== 'doing').map(([s, n]) => <button key={s} aria-pressed={e?.s === s} onClick={() => set(s)}>{e?.s === s && <Icon n="coche" s={18} />}{n}</button>)}
      </div>
      {e && e.s !== 'todo' && <>
        <RateInput r={e.r ?? 0} onRate={(r) => setEntry(t, { r })} />
        <label class="field">Ton avis<textarea id="avis" rows="2" maxLength={400} value={note} placeholder="Visible par le groupe" onInput={(x) => setNote(x.target.value)} onBlur={() => note !== (e.n ?? '') && setEntry(t, { n: note.trim() })} /></label>
        {e.s === 'seen' && <label class="field line">Vu le<input id="vu-le" type="date" max={today()} value={e.d ?? ''} onChange={(x) => setEntry(t, { d: x.target.value || null })} /></label>}
      </>}
    </div>
  );
}

function Circle({ t }) {
  const rows = others.value.map((m) => [m, libs.value[m.id]?.[t.k]]).filter(([, e]) => e);
  return rows.length > 0 && (
    <section><h2>Dans le groupe</h2><ul class="people">{rows.map(([m, e]) => (
      <li key={m.id}><Avatar m={m} /><div><b>{m.name}</b>{e.s === 'todo' ? <span>veut le voir</span> : e.r ? <Stars r={e.r} /> : <span>{e.s === 'seen' ? "l'a vu" : 'regarde en ce moment'}</span>}{e.n && <p>{e.n}</p>}</div></li>
    ))}</ul></section>
  );
}

export function TitleView({ t }) {
  const [d, err, retry] = useLoad(() => cat.details(t.k), [t.k]);
  const [press] = useLoad(() => (d ? cat.press(d.imdb) : Promise.resolve([])), [d?.k]);
  const x = d ?? t;
  const facts = [kind(t), x.y, d?.min && `${Math.floor(d.min / 60) ? `${Math.floor(d.min / 60)} h ` : ''}${String(d.min % 60).padStart(d.min > 59 ? 2 : 1, '0')}${d.min < 60 ? ' min' : ''}`, d?.seasons && `${d.seasons} saison${d.seasons > 1 ? 's' : ''}`].filter(Boolean).join(', ');
  const notes = [...(press ?? []), ...(d?.vote ? [{ n: 'TMDB', who: 'public', v: `${String(d.vote).replace('.', ',')}/10` }] : [])];
  return (
    <article class="screen title">
      <header class="bar"><button class="round" onClick={back} aria-label="Retour"><Icon n="dos" /></button></header>
      <div class="hero">
        <Cover t={x} w={500} />
        <div><h1>{x.ti}</h1>{d?.orig && d.orig !== d.ti && <p class="soft">{d.orig}</p>}<p>{facts}</p>{d && <p class="soft">{d.genres.join(', ')}</p>}</div>
      </div>
      <Mine key={t.k} t={x} />
      <button class="big" onClick={() => open({ v: 'reco', t: x })}><Icon n="recos" />Recommander</button>
      {err && <div class="empty"><p>Fiche indisponible sans connexion : elle n'a pas encore été ouverte sur ce téléphone.</p><button class="ghost" onClick={retry}>Réessayer</button></div>}
      {d && <>
        <Platforms d={d} />
        {d.ov && <section><h2>Synopsis</h2><p>{d.ov}</p>{d.by.length > 0 && <p class="soft">{t.k[0] === 'm' ? 'Réalisation' : 'Création'} : {d.by.join(', ')}</p>}</section>}
        <Circle t={t} />
        {notes.length > 0 && <section><h2>Notes de la presse et du public</h2><ul class="scores">{notes.map((n) => <li key={n.n}><strong>{n.v}</strong><b>{n.n}</b><span>{n.who}</span></li>)}</ul></section>}
        <Cast d={d} />
        {d.recs.length > 0 && <section><h2>Dans le même esprit</h2><div class="rail">{d.recs.map((r) => <Tile key={r.k} t={r} onClick={() => open({ v: 'title', t: r })} />)}</div></section>}
      </>}
    </article>
  );
}

export function RecoView({ t }) {
  const [to, setTo] = useState([]), [msg, setMsg] = useState(''), [sent, setSent] = useState(false);
  const flip = (id) => setTo(to.includes(id) ? to.filter((x) => x !== id) : [...to, id]);
  const text = `${me.value.name} te recommande « ${t.ti} »${t.y ? ` (${t.y})` : ''}.${msg.trim() ? ` ${msg.trim()}` : ''} Regarde dans Watchlist.`;
  if (sent) return (
    <div class="screen sheet done"><Cover t={t} /><h1>Reco envoyée à {to.map((i) => who(i).name).join(' et ')}</h1>
      <p>Watchlist n'envoie pas de notification. Un petit message, et c'est vu ce soir.</p>
      {navigator.share && <button class="big" onClick={() => navigator.share({ text }).catch(() => {})}><Icon n="recos" />Prévenir par message</button>}
      <button class="ghost" onClick={back}>Terminé</button></div>
  );
  return (
    <form class="screen sheet" onSubmit={(e) => { e.preventDefault(); sendReco(t, to, msg.trim()); setSent(true); }}>
      <header class="bar"><button type="button" class="round" onClick={back} aria-label="Fermer"><Icon n="croix" /></button></header>
      <div class="hero small"><Cover t={t} /><div><h1>Recommander {t.ti}</h1></div></div>
      {others.value.length === 0 ? <div class="empty"><p>Tu es seul dans le groupe pour l'instant.</p><button type="button" class="ghost" onClick={() => replaceTop({ v: 'me' })}>Inviter quelqu'un</button></div> : <>
        <ul class="pick">{others.value.map((m) => {
          const e = libs.value[m.id]?.[t.k];
          return <li key={m.id}><button type="button" aria-pressed={to.includes(m.id)} onClick={() => flip(m.id)}><Avatar m={m} s={44} /><b>{m.name}</b><span>{e?.s === 'seen' ? 'déjà vu' : e?.s === 'todo' ? 'dans ses envies' : e ? 'en cours' : ''}</span><i>{to.includes(m.id) && <Icon n="coche" s={18} />}</i></button></li>;
        })}</ul>
        <label class="field">Un mot<textarea id="mot" rows="3" maxLength={280} value={msg} placeholder="Pourquoi ce titre, pourquoi cette personne" onInput={(e) => setMsg(e.target.value)} /></label>
        <button class="big" disabled={!to.length}>Envoyer</button></>}
    </form>
  );
}

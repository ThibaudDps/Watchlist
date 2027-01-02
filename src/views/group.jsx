import { cleanName } from '../lib/providers.js';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { DEMO, cat, group, gid, me, members, addMe, saveMe, saveGroup, createGroup, join, leave, back, say } from '../lib/store.js';
import { AVATARS } from '../avatars.jsx';
import { guestOf, namesake } from '../lib/links.js';
import { OtherApps } from './apps.jsx';
import { SERIES } from '../avatars-serie.js';
import { Icon, Avatar, Logo, useLoad, Mark } from '../ui.jsx';

const link = () => `${location.origin}${location.pathname}#g=${gid.value}`;
const invite = async () => {
  const text = `Rejoins notre groupe ciné « ${group.value.name} » sur Watchlist : ${link()}`;
  try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(link()); say('Lien copié'); } } catch { /* annulé */ }
};

export function Welcome() {
  const [mode, setMode] = useState(null), [v, set] = useState({ name: '', tmdb: '', code: '' }), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false);
  const on = (k) => ({ id: k, value: v[k], onInput: (e) => set({ ...v, [k]: e.target.value }) });
  const submit = async (e) => {
    e.preventDefault(); setMsg(''); setBusy(true);
    try {
      if (mode === 'join') { if (!(await join(v.code))) setMsg("Ce lien n'est pas complet. Copie-le en entier."); }
      else if (!(await cat.checkKey(v.tmdb.trim()))) setMsg('TMDB refuse cette clé. Vérifie le copier-coller.');
      else await createGroup({ name: v.name.trim(), tmdb: v.tmdb.trim() });
    } catch (x) { console.error(x); setMsg('Impossible de joindre le serveur. Vérifie la connexion et réessaie.'); }
    setBusy(false);
  };
  return (
    <div class="screen welcome">
      <Mark /><h1>Watchlist</h1><p class="lead">Vos films et séries, ensemble</p>
      {!mode ? <><button class="big" onClick={() => setMode('join')}>J'ai une invitation</button><button class="ghost" onClick={() => setMode('new')}>Créer le groupe</button></>
        : <form onSubmit={submit}>
          {mode === 'join' ? <label class="field">Lien d'invitation<input {...on('code')} required autocomplete="off" placeholder="Colle le lien reçu" /></label> : <>
            <label class="field">Nom du groupe<input {...on('name')} required maxLength={30} placeholder="La famille" /></label>
            <label class="field">Clé TMDB<input {...on('tmdb')} required autocomplete="off" /><small>Gratuite, sur <a href="https://www.themoviedb.org/settings/api" target="_blank" rel="noreferrer">themoviedb.org</a></small></label></>}
          {msg && <p class="error" role="alert">{msg}</p>}
          <button class="big" disabled={busy}>{busy ? 'Un instant…' : mode === 'join' ? 'Rejoindre' : 'Créer'}</button><button type="button" class="link" onClick={() => setMode(null)}>Retour</button>
        </form>}
    </div>
  );
}
export function WhoAreYou() {
  const [name, setName] = useState('');
  // Arrivée depuis une autre appli : prénom et couleur déjà connus, à confirmer.
  const [guest, setGuest] = useState(() => { const g = guestOf(location.hash); return g && { ...g, same: namesake(g.name, members.value) }; });
  const pickMe = (id) => import('../lib/store.js').then((s) => { s.meId.value = id; });
  if (guest) return (
    <div class="screen welcome"><Mark /><h1>{guest.same ? "C'est toi ?" : `${group.value.name} est ici aussi`}</h1><p class="lead">{guest.same ? group.value.name : 'Vos films et séries, ensemble'}</p>
      <p class="guest"><Avatar m={guest.same ?? guest} s={48} /><b>{guest.same?.name ?? guest.name}</b></p>
      <button class="big" onClick={() => { if (guest.same) pickMe(guest.same.id); else addMe(guest.name, guest); }}>Entrer</button><button class="link" onClick={() => setGuest(null)}>Ce n'est pas moi</button></div>
  );
  return (
    <div class="screen welcome"><h1>Qui es-tu ?</h1><p class="lead">{group.value.name}</p>
      {members.value.length > 0 && <ul class="pick">{members.value.map((m) => <li key={m.id}><button onClick={() => pickMe(m.id)}><Avatar m={m} s={36} /><b>{m.name}</b></button></li>)}</ul>}
      <form onSubmit={(e) => { e.preventDefault(); if (name.trim()) addMe(name.trim()); }}>
        <label class="field">{members.value.length ? "Nouveau" : 'Ton prénom'}<input id="prenom" value={name} maxLength={20} required autocomplete="given-name" placeholder="Prénom" onInput={(e) => setName(e.target.value)} /></label>
        <button class="big">Entrer</button></form></div>
  );
}

/** Nom du groupe et son crayon. Le champ prend la même place : rien ne bouge. Enregistré en validant, en quittant le champ ou en fermant l'écran ; vide, l'ancien revient. */
function GroupName() {
  const [on, setOn] = useState(false), box = useRef(), draft = useRef(null), name = group.value.name;
  const done = () => { const n = draft.current?.trim(); draft.current = null; if (n && n !== group.value?.name) { saveGroup({ name: n }); say('Nom du groupe changé'); } };
  useLayoutEffect(() => { if (on) { box.current.focus(); box.current.select(); } }, [on]);
  useEffect(() => done, []);
  return on
    ? <form class="gname" onSubmit={(e) => { e.preventDefault(); box.current.blur(); }}><input ref={box} id="nom-groupe" aria-label="Nom du groupe" defaultValue={name} maxLength={30} autocomplete="off" enterkeyhint="done" onInput={(e) => { draft.current = e.target.value; }} onBlur={() => { done(); setOn(false); }} /><button aria-label="Enregistrer le nom"><Icon n="coche" s={20} /></button></form>
    : <button class="gname" aria-label={`Changer le nom du groupe : ${name}`} onClick={() => setOn(true)}><span>{name}</span><Icon n="modif" s={18} /></button>;
}
export function MeView() {
  const [plats, err] = useLoad(cat.platforms, []);
  const [name, setName] = useState(me.value.name), [keys, setKeys] = useState({ tmdb: group.value.tmdb ?? '' }), [sure, setSure] = useState(false), [faces, setFaces] = useState(false);
  const mine = me.value.plat ?? [], same = (x, p) => cleanName(x.n) === cleanName(p.n), has = (p) => mine.some((x) => same(x, p));
  const ios = /iPhone|iPad/.test(navigator.userAgent), app = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  const m = me.value;
  const [old] = useState(() => (AVATARS[m.av] ? [[m.av, AVATARS[m.av]]] : [])); // un avatar de la première série reste proposé à qui le porte
  const [abos, setAbos] = useState(!mine.length); // déjà choisis : la liste reste repliée
  return (
    <div class="screen sheet"><header class="bar"><button class="round" onClick={back} aria-label="Fermer"><Icon n="croix" /></button></header>
      <section class="you">
        <button class="face" aria-expanded={faces} aria-label="Changer d'avatar" onClick={() => setFaces(!faces)}><Avatar m={m} s={88} /><small>{faces ? 'Terminé' : 'Changer'}</small></button>
        {faces && <div class="faces-pick">
          <div class="swatches" role="group" aria-label="Couleur">{[0, 1, 2, 3, 4, 5].map((c) => <button key={c} class={`c${c}`} aria-label={`Couleur ${c + 1}`} aria-pressed={m.color % 6 === c} onClick={() => saveMe({ color: c })} />)}</div>
          <div class={AVATARS[m.av] ? 'fond none' : 'fond'} role="group" aria-label="Fond">{[[null, 'Fond sombre'], ['c', 'Fond en couleur']].map(([f, n]) => <button key={n} class="chip" aria-pressed={(m.fond ?? null) === f} onClick={() => saveMe({ fond: f })}>{n}</button>)}</div>
          <div class="ava" role="group" aria-label="Avatar">{[[null, ['Initiale']], ...Object.entries(SERIES), ...old].map(([id, [n]]) => <button key={n} aria-label={n} aria-pressed={(m.av ?? null) === id} onClick={() => saveMe({ av: id })}><Avatar m={{ ...m, av: id }} s={56} /></button>)}</div>
        </div>}
        <label class="field">Prénom<input id="mon-prenom" value={name} maxLength={20} onInput={(e) => setName(e.target.value)} onBlur={() => name.trim() && name !== m.name && saveMe({ name: name.trim() })} /></label>
      </section>
      <OtherApps />
      <section class="abos"><h2><button aria-expanded={abos} onClick={() => setAbos(!abos)}>Mes abos{!abos && <span class="have" role="img" aria-label={mine.map((p) => p.n).join(', ') || 'Aucun'}>{mine.slice(0, 5).map((p) => <Logo key={p.n} p={p} />)}{mine.length > 5 && <small>+{mine.length - 5}</small>}</span>}<Icon n="bas" /></button></h2>
        {abos && <p class="chips">{[...(plats ?? []), ...mine.filter((x) => !plats?.some((p) => same(x, p)))].map((p) => <button key={p.n} class="chip" aria-pressed={has(p)} onClick={() => saveMe({ plat: has(p) ? mine.filter((x) => !same(x, p)) : [...mine, p] })}><Logo p={p} />{cleanName(p.n)}</button>)}</p>}
        {abos && err && <p class="soft">Liste complète au retour du réseau</p>}</section>
      <section><h2>Mon groupe</h2>
        <GroupName />
        <ul class="people">{members.value.map((x) => <li key={x.id}><Avatar m={x} /><b>{x.name}</b>{x.id === m.id && <span class="soft">toi</span>}</li>)}</ul>
        {!DEMO && <><button class="big" onClick={invite}>Inviter</button>
          {sure ? <div class="leave" role="alert"><p>Quitter sur ce téléphone ? Tes listes restent dans le groupe. Il faudra le lien d'invitation pour revenir.</p><button class="ghost" onClick={() => setSure(false)}>Rester</button><button class="ghost bad" onClick={leave}>Quitter</button></div>
            : <button class="ghost bad" onClick={() => setSure(true)}>Quitter le groupe</button>}</>}</section>
      {!DEMO && <details class="fold"><summary>Réglages<Icon n="bas" /></summary>
        <label class="field">Clé TMDB<input id="k-tmdb" value={keys.tmdb} autocomplete="off" onInput={(e) => setKeys({ ...keys, tmdb: e.target.value })} /></label>
        <button class="ghost" onClick={() => { saveGroup({ tmdb: keys.tmdb.trim() }); say('Enregistré'); }}>Enregistrer</button>
        {!app && <p class="soft">{ios ? 'Installer : dans Safari, Partager puis « Sur l’écran d’accueil ».' : 'Installer : menu de Chrome, puis « Ajouter à l’écran d’accueil ».'}</p>}</details>}
      <footer class="soft">{DEMO ? 'Démo : les titres sont réels, les plateformes, les avis et les membres sont des exemples.' : <><img src="https://www.themoviedb.org/assets/2/v4/logos/v2/blue_short-8e7b30f73a4020692ccca9c88bafe5dcb6f8a62a4c6bc55cd9ba82bb2cd95f6c.svg" alt="TMDB" width="90" onError={(e) => { e.target.hidden = true; }} /><br />This product uses the TMDB API but is not endorsed or certified by TMDB. Plateformes : JustWatch. Voix françaises : Wikipédia.</>}</footer>
    </div>
  );
}

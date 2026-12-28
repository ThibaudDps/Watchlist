import { useState } from 'preact/hooks';
import { DEMO, cat, group, gid, me, members, addMe, saveMe, saveGroup, createGroup, join, leave, back, say } from '../lib/store.js';
import { Icon, Avatar, Logo, useLoad } from '../ui.jsx';

const link = () => `${location.origin}${location.pathname}#g=${gid.value}`;
const invite = async () => {
  const text = `Rejoins notre groupe ciné « ${group.value.name} » sur Watchlist : ${link()}`;
  try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(link()); say('Lien copié'); } } catch { /* annulé */ }
};

export function Welcome() {
  const [mode, setMode] = useState(null), [v, set] = useState({ name: '', tmdb: '', omdb: '', code: '' }), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false);
  const on = (k) => ({ id: k, value: v[k], onInput: (e) => set({ ...v, [k]: e.target.value }) });
  const submit = async (e) => {
    e.preventDefault(); setMsg(''); setBusy(true);
    try {
      if (mode === 'join') { if (!(await join(v.code))) setMsg("Ce lien n'est pas complet. Copie-le en entier."); }
      else if (!(await cat.checkKey(v.tmdb.trim()))) setMsg('TMDB refuse cette clé. Vérifie le copier-coller.');
      else await createGroup({ name: v.name.trim(), tmdb: v.tmdb.trim(), omdb: v.omdb.trim() });
    } catch (x) { console.error(x); setMsg('Impossible de joindre le serveur. Vérifie la connexion et réessaie.'); }
    setBusy(false);
  };
  return (
    <div class="screen welcome">
      <h1>Watchlist</h1><p class="lead">Vos films et séries, à plusieurs.</p>
      {!mode ? <><button class="big" onClick={() => setMode('join')}>J'ai une invitation</button><button class="ghost" onClick={() => setMode('new')}>Créer le groupe</button></>
        : <form onSubmit={submit}>
          {mode === 'join' ? <label class="field">Lien d'invitation<input {...on('code')} required autocomplete="off" placeholder="Colle le lien reçu" /></label> : <>
            <label class="field">Nom du groupe<input {...on('name')} required maxLength={30} placeholder="La famille" /></label>
            <label class="field">Clé TMDB<input {...on('tmdb')} required autocomplete="off" /><small>Gratuite, sur <a href="https://www.themoviedb.org/settings/api" target="_blank" rel="noreferrer">themoviedb.org</a></small></label>
            <label class="field">Clé OMDb, facultative<input {...on('omdb')} autocomplete="off" /><small>Pour les notes de la presse, sur <a href="https://www.omdbapi.com/apikey.aspx" target="_blank" rel="noreferrer">omdbapi.com</a></small></label></>}
          {msg && <p class="error" role="alert">{msg}</p>}
          <button class="big" disabled={busy}>{busy ? 'Un instant…' : mode === 'join' ? 'Rejoindre' : 'Créer'}</button><button type="button" class="link" onClick={() => setMode(null)}>Retour</button>
        </form>}
    </div>
  );
}
export function WhoAreYou() {
  const [name, setName] = useState('');
  const pickMe = (id) => import('../lib/store.js').then((s) => { s.meId.value = id; });
  return (
    <div class="screen welcome"><h1>Qui es-tu ?</h1><p class="lead">{group.value.name}</p>
      {members.value.length > 0 && <ul class="pick">{members.value.map((m) => <li key={m.id}><button onClick={() => pickMe(m.id)}><Avatar m={m} s={44} /><b>{m.name}</b></button></li>)}</ul>}
      <form onSubmit={(e) => { e.preventDefault(); if (name.trim()) addMe(name.trim()); }}>
        <label class="field">{members.value.length ? "Je ne suis pas dans la liste" : 'Ton prénom'}<input id="prenom" value={name} maxLength={20} required autocomplete="given-name" placeholder="Prénom" onInput={(e) => setName(e.target.value)} /></label>
        <button class="big">Entrer</button></form></div>
  );
}

export function MeView() {
  const [plats, err] = useLoad(cat.platforms, []);
  const [name, setName] = useState(me.value.name), [keys, setKeys] = useState({ tmdb: group.value.tmdb ?? '', omdb: group.value.omdb ?? '' }), [sure, setSure] = useState(false);
  const mine = me.value.plat ?? [], has = (p) => mine.some((x) => x.n === p.n);
  const ios = /iPhone|iPad/.test(navigator.userAgent), app = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  return (
    <div class="screen sheet"><header class="bar"><button class="round" onClick={back} aria-label="Fermer"><Icon n="croix" /></button></header>
      <h1>{group.value.name}</h1>
      <ul class="people">{members.value.map((m) => <li key={m.id}><Avatar m={m} /><div><b>{m.name}</b></div></li>)}</ul>
      {!DEMO && <button class="big" onClick={invite}><Icon n="recos" />Inviter</button>}
      {!DEMO && <p class="soft">Ce lien ouvre le groupe à quiconque le possède. Garde-le entre vous.</p>}
      <label class="field">Ton prénom<input id="mon-prenom" value={name} maxLength={20} onInput={(e) => setName(e.target.value)} onBlur={() => name.trim() && name !== me.value.name && saveMe({ name: name.trim() })} /></label>
      <section><h2>Tes abonnements</h2>
        <p class="chips">{(plats ?? mine).map((p) => <button key={p.n} class="chip" aria-pressed={has(p)} onClick={() => saveMe({ plat: has(p) ? mine.filter((x) => x.n !== p.n) : [...mine, p] })}><Logo p={p} />{p.n}</button>)}</p>
        {err && <p class="soft">La liste complète revient avec le réseau.</p>}</section>
      {!DEMO && !app && <section><h2>Installer Watchlist</h2><p>{ios ? 'Dans Safari : bouton Partager, puis « Sur l’écran d’accueil ».' : 'Dans Chrome : menu, puis « Ajouter à l’écran d’accueil ».'}</p></section>}
      {!DEMO && <details><summary>Réglages du groupe</summary>
        <label class="field">Clé TMDB<input id="k-tmdb" value={keys.tmdb} autocomplete="off" onInput={(e) => setKeys({ ...keys, tmdb: e.target.value })} /></label>
        <label class="field">Clé OMDb<input id="k-omdb" value={keys.omdb} autocomplete="off" onInput={(e) => setKeys({ ...keys, omdb: e.target.value })} /></label>
        <button class="ghost" onClick={() => { saveGroup({ tmdb: keys.tmdb.trim(), omdb: keys.omdb.trim() || null }); say('Réglages enregistrés'); }}>Enregistrer</button>
        <button class="link" onClick={() => (sure ? leave() : setSure(true))}>{sure ? 'Confirmer : quitter sur ce téléphone' : 'Quitter le groupe sur ce téléphone'}</button></details>}
      <footer class="soft">{DEMO ? 'Démo : les titres sont réels, les plateformes, les avis et les membres sont des exemples.' : <><img src="https://www.themoviedb.org/assets/2/v4/logos/v2/blue_short-8e7b30f73a4020692ccca9c88bafe5dcb6f8a62a4c6bc55cd9ba82bb2cd95f6c.svg" alt="TMDB" width="90" onError={(e) => { e.target.hidden = true; }} /><br />This product uses the TMDB API but is not endorsed or certified by TMDB. Plateformes : JustWatch. Voix françaises : Wikipédia.</>}</footer>
    </div>
  );
}

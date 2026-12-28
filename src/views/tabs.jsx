import { useEffect, useState } from 'preact/hooks';
import { signal } from '@preact/signals';
import { cat, open, inbox, recos, meId, me, who, myLib, libs, setEntry, openReco, say, others } from '../lib/store.js';
import { norm } from '../lib/voices.js';
import { Icon, Tile, Cover, Avatar, Stars, Empty, Where, useLoad, ago, kind } from '../ui.jsx';

const show = (t) => open({ v: 'title', t });

/* ---------- Explorer ---------- */
const q = signal('');
export function Explore() {
  const [term, setTerm] = useState(q.value.trim());
  useEffect(() => { const id = setTimeout(() => setTerm(q.value.trim()), 300); return () => clearTimeout(id); }, [q.value]);
  const [list, err, retry] = useLoad(() => (term.length > 1 ? cat.search(term) : cat.trending()), [term.length > 1 ? term : '']);
  return (
    <main>
      <h1>Explorer</h1>
      <label class="search"><Icon n="chercher" /><input id="recherche" type="search" enterkeyhint="search" placeholder="Un film, une série" aria-label="Chercher un film ou une série" value={q.value} onInput={(e) => { q.value = e.target.value; }} /></label>
      {term.length <= 1 && <h2>Tendances de la semaine</h2>}
      {err ? <Empty title="Pas de réponse"><p>{err.status === 401 ? 'La clé TMDB du groupe est refusée. Vérifie-la dans ton profil.' : 'La recherche a besoin du réseau. Ta bibliothèque, elle, reste disponible.'}</p><button class="ghost" onClick={retry}>Réessayer</button></Empty>
        : list?.length === 0 ? <Empty title="Aucun titre trouvé"><p>Essaie avec le titre original.</p></Empty>
          : <div class="grid">{(list ?? Array(9).fill(null)).map((t, i) => (t ? <Tile key={t.k} t={t} onClick={() => show(t)}>{myLib.value[t.k] && <Mark e={myLib.value[t.k]} />}<small>{t.ti}</small><small class="soft">{kind(t)}{t.y ? `, ${t.y}` : ''}</small></Tile> : <span class="tile wait" key={i} />))}</div>}
    </main>
  );
}
const Mark = ({ e }) => <span class={`mark ${e.s}`}>{e.s === 'seen' ? <Icon n="coche" s={16} /> : e.s === 'todo' ? <Icon n="coeur" s={16} /> : <Icon n="play" s={16} />}</span>;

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
      <button class="tile" onClick={go} aria-label={r.t.ti}><Cover t={r.t} /></button>
      <div>
        <p class="from">{mine ? <>À {r.to.map((i) => who(i).name).join(' et ')}</> : <><Avatar m={who(r.from)} s={26} />{who(r.from).name}</>}<span class="soft">{ago(r.at)}</span></p>
        <h3><button onClick={go}>{r.t.ti}</button></h3>
        {r.msg && <blockquote>{r.msg}</blockquote>}
        {mine ? <ul class="status">{r.to.map((m) => <Status key={m} r={r} m={m} />)}</ul> : <>
          <Where d={d} />
          {!e ? <button class="ghost" onClick={() => { openReco(r); setEntry(r.t, { s: 'todo' }); say('Ajouté à tes envies'); }}><Icon n="plus" s={18} />À voir</button> : <span class="soft">{e.s === 'todo' ? 'Dans tes envies' : e.s === 'seen' ? 'Déjà vu' : 'En cours'}</span>}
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
        : <Empty title={side.value === 'in' ? 'Rien pour toi, pour le moment' : "Tu n'as rien envoyé"}><p>Ouvre une fiche puis touche Recommander.</p></Empty>}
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
      <h1>Bibliothèque</h1>
      <div class="chips scroll">{[me.value, ...others.value].map((m) => <button key={m.id} class="chip" aria-pressed={owner === m.id} onClick={() => set({ m: m.id })}><Avatar m={m} s={24} />{m.id === meId.value ? 'Toi' : m.name}</button>)}</div>
      <div class="seg">{[['seen', 'Vus'], ['doing', 'En cours'], ['todo', 'À voir']].map(([s, l]) => <button key={s} aria-pressed={v.s === s} onClick={() => set({ s })}>{l} <span>{n(s)}</span></button>)}</div>
      <div class="filters">
        <input id="filtre" type="search" placeholder="Filtrer" aria-label="Filtrer par titre" value={v.q} onInput={(e) => set({ q: e.target.value })} />
        <select id="type" aria-label="Type" value={v.kind} onChange={(e) => set({ kind: e.target.value })}><option value="">Tout</option><option value="m">Films</option><option value="t">Séries</option></select>
        <select id="tri" aria-label="Trier" value={v.sort} onChange={(e) => set({ sort: e.target.value })}><option value="date">Récents</option><option value="note">Notes</option><option value="titre">Titre</option></select>
      </div>
      {list.length ? <div class="grid">{list.map((e) => <Tile key={e.t.k} t={e.t} onClick={() => show(e.t)}><small>{e.t.ti}</small>{e.s !== 'todo' && (e.r ? <Stars r={e.r} /> : <small class="soft">Pas de note</small>)}</Tile>)}</div>
        : <Empty title={v.q || v.kind ? 'Rien avec ce filtre' : v.s === 'todo' ? 'Aucune envie notée' : v.s === 'doing' ? 'Aucune série en cours' : 'Rien de vu, vraiment ?'}><p>{owner === meId.value ? 'Cherche un titre dans Explorer pour l’ajouter.' : 'La liste se remplira toute seule ici.'}</p></Empty>}
    </main>
  );
}

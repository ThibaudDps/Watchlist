// Passer d'une appli à l'autre (Watchlist, Readlist, Gamelist). Même fichier dans les trois dépôts, aux imports près.
// Sur Android, les trois partagent le stockage du navigateur : on sait où la personne est déjà.
// Sur iPhone, chaque appli installée a le sien, et aucune ne peut en ouvrir une autre : on renvoie à l'écran d'accueil.
import { useState } from 'preact/hooks';
import { DEMO, group, me, codeOf, saveGroup, say } from '../lib/store.js';
import { others, inside, entry } from '../lib/links.js';
import watchlist from '../logos/watchlist.svg?url';
import readlist from '../logos/readlist.svg?url';
import gamelist from '../logos/gamelist.svg?url';

const LOGOS = { watchlist, readlist, gamelist }, KEY = 'watchlist-liens';
const went = () => { try { return JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { return {}; } };
const remember = (id) => { try { localStorage.setItem(KEY, JSON.stringify({ ...went(), [id]: 1 })); } catch { /* stockage privé */ } };
const stored = (id) => { if (DEMO) return null; try { return inside(JSON.parse(localStorage.getItem(id))); } catch { return null; } };
const home = (a) => (DEMO ? `https://thibauddps.github.io/${a.name}/` : new URL(`../${a.name}/`, location.href.split('#')[0]).href);

export function OtherApps() {
  const [gone, setGone] = useState(went);
  const alone = /iPhone|iPad/.test(navigator.userAgent) && navigator.standalone;
  const rows = others('watchlist').map((a) => ({ ...a, mine: stored(a.id), code: codeOf(group.value.links?.[a.id] ?? '') }));
  const free = rows.filter((a) => a.mine && !a.code);
  const share = () => {
    const set = (on) => saveGroup({ links: Object.fromEntries(free.map((a) => [a.id, on ? a.mine : null])) });
    set(true); say('Proposé au groupe', () => set(false));
  };
  return <section><h2>Mes autres applis</h2>
    <ul class="apps">{rows.map((a) => {
      const join = !a.mine && a.code, back = alone && join && gone[a.id];
      return <li key={a.id}><img src={LOGOS[a.id]} alt="" width="48" height="48" /><div><b>{a.name}</b><span>{back ? 'Sur ton écran d’accueil' : join ? `${group.value.name} y est déjà` : a.what}</span></div>
        <a class={join && !back ? 'go' : undefined} style={join && !back ? `--hot:${a.hot}` : undefined} href={join ? home(a) + entry(a.code, me.value) : home(a)} target="_blank" rel="noopener" aria-label={`${a.mine ? 'Ouvrir' : join ? 'Rejoindre' : 'Découvrir'} ${a.name}`}
          onClick={() => { if (join) { remember(a.id); setGone(went()); } }}>{a.mine ? 'Ouvrir' : join ? 'Rejoindre' : 'Découvrir'}</a></li>;
    })}</ul>
    {free.length > 0 && <button class="ghost" onClick={share}>Proposer {new Intl.ListFormat('fr').format(free.map((a) => a.name))} au groupe</button>}</section>;
}

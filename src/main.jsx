import { render } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import '@fontsource-variable/urbanist/index.css';
import './style.css';
import { DEMO, start, gid, group, me, error, online, toast, tab, stack, open, unread, invites, leave } from './lib/store.js';
import { news, watchUpdates, applyUpdate } from './lib/update.js';
import { Icon, Avatar, Mark } from './ui.jsx';
import { Explore, SearchView, FilterView, Recos, Library } from './views/tabs.jsx';
import { Match, NightView } from './views/night.jsx';
import { TitleView, RecoView } from './views/title.jsx';
import { Welcome, WhoAreYou, MeView } from './views/group.jsx';

const TABS = [['explorer', 'Explorer', Explore], ['match', 'Match', Match], ['recos', 'Recos', Recos], ['biblio', 'Biblio', Library]];
const VIEWS = { title: TitleView, reco: RecoView, night: NightView, me: MeView, search: SearchView, filter: FilterView };

function App() {
  const top = stack.value.length;
  useEffect(() => { const s = document.querySelector('.layer:last-of-type .screen'); if (s) s.scrollTop = 0; }, [top]);
  if (!gid.value) return <Welcome />;
  if (error.value === 'missing') return <div class="screen welcome"><h1>Groupe introuvable</h1><p class="lead">Le lien est incomplet ou le groupe n'existe plus.</p><button class="big" onClick={leave}>Recommencer</button></div>;
  if (!group.value) return <div class="boot"><Mark /><p>{error.value ? 'La synchronisation est refusée par le serveur.' : online.value ? <span class="sr">Ouverture</span> : 'Première ouverture : il faut du réseau.'}</p></div>;
  if (!me.value) return <WhoAreYou />;
  const Tab = TABS.find((t) => t[0] === tab.value)[2];
  return (
    <>
      <div class="app" inert={top > 0}>
        <div class="top"><span class="brand">Watchlist</span>{DEMO && <span class="soft">Démo</span>}{!online.value && <span class="off">Hors ligne</span>}{error.value === 'sync' && <span class="off">Synchro refusée</span>}
          <button class="find" onClick={() => open({ v: 'search' })} aria-label="Chercher"><Icon n="chercher" /></button>
          <button onClick={() => open({ v: 'me' })} aria-label="Groupe et profil"><Avatar m={me.value} s={30} /></button></div>
        <Tab key={tab.value} />
        <nav>{TABS.map(([id, n]) => { const c = { recos: unread.value, match: invites.value.length }[id]; return <button key={id} aria-current={tab.value === id ? 'page' : undefined} onClick={() => { tab.value = id; scrollTo(0, 0); }}><Icon n={id} />{n}{c > 0 && <i>{c}</i>}</button>; })}</nav>
      </div>
      {stack.value.map((v, i) => { const V = VIEWS[v.v]; return <div class={v.v === 'filter' ? 'layer sheeted' : 'layer'} key={`${i}${v.v}${v.t?.k ?? v.id ?? ''}`} inert={i < top - 1}><V {...v} /></div>; })}
    </>
  );
}
function News() {
  const n = news.value, box = useRef();
  useEffect(() => { if (n && !box.current.open) box.current.showModal(); }, [n]);
  if (!n) return null;
  const close = () => { news.value = null; };
  return (
    <dialog ref={box} aria-labelledby="news" onClose={close}>
      <h2 id="news">{n.ready ? 'Nouvelle version' : 'Quoi de neuf'}</h2>
      {n.items.length > 0 && <ul>{n.items.map((i) => <li key={i}>{i}</li>)}</ul>}
      <div class="acts2">{n.ready ? <><button class="big" onClick={applyUpdate}>Mettre à jour</button><button class="link" onClick={close}>Plus tard</button></> : <button class="big" onClick={close}>OK</button>}</div>
    </dialog>
  );
}
const Toast = () => {
  const m = toast.value;
  return <div class="toast" role="status">{m && <span>{m.text}{m.undo && <button onClick={() => { m.undo(); toast.value = null; }}>Annuler</button>}</span>}</div>;
};
render(<><App /><News /><Toast /></>, document.getElementById('app'));
start();
navigator.storage?.persist?.().catch(() => {});
if (import.meta.env.PROD && !DEMO && 'serviceWorker' in navigator) watchUpdates(`${import.meta.env.BASE_URL}sw.js`).catch(console.error);

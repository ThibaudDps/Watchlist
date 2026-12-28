import { render } from 'preact';
import { useEffect } from 'preact/hooks';
import '@fontsource-variable/urbanist/index.css';
import './style.css';
import { DEMO, start, gid, group, me, error, online, toast, tab, stack, open, unread, invites, leave } from './lib/store.js';
import { updateReady, whatsNew, watchUpdates, applyUpdate } from './lib/update.js';
import { Icon, Avatar } from './ui.jsx';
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
  if (!group.value) return <div class="screen welcome"><h1>Watchlist</h1><p class="lead">{error.value ? 'La synchronisation est refusée par le serveur.' : online.value ? 'Ouverture du groupe…' : 'Première ouverture : il faut du réseau.'}</p></div>;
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
const Update = () => (updateReady.value
  ? <div class="update" role="status"><span>Nouvelle version</span><button onClick={applyUpdate}>Mettre à jour</button></div>
  : whatsNew.value && <div class="update" role="status"><span><b>À jour.</b> {whatsNew.value}</span><button onClick={() => { whatsNew.value = null; }}>OK</button></div>);
const Toast = () => <div class="toast" role="status">{toast.value && <span>{toast.value}</span>}</div>;
render(<><App /><Update /><Toast /></>, document.getElementById('app'));
start();
navigator.storage?.persist?.().catch(() => {});
if (import.meta.env.PROD && !DEMO && 'serviceWorker' in navigator) watchUpdates(`${import.meta.env.BASE_URL}sw.js`).catch(console.error);

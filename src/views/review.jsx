// « Ton avis » : ce qu'on a vu et pas encore noté. On note à la chaîne, sans fermer ni changer d'onglet.
// Repris de Readlist (core/review.jsx) : garder le même comportement dans les trois applis.
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { signal } from '@preact/signals';
import { myLib, open as openView, say, setEntry } from '../lib/store.js';
import { Cover, Icon, RateInput } from '../ui.jsx';
import { calm } from '../motion.js';

const SHOWN = 5, PAUSE = 550, SLIDE = 320, ease = 'cubic-bezier(.3,.7,.2,1)';
const folded = signal(null); // null : la personne n'a pas encore choisi
/**
 * first : ouvert d'office (rien à proposer tant qu'aucun avis n'est donné). Ce qui suit se met à jour en dessous.
 * Une carte notée montre son choix un instant, glisse dessous, et la suivante prend sa place. Le bloc garde sa hauteur : la suite de la page ne saute pas.
 */
export function Review({ first }) {
  const [start] = useState(first), [, draw] = useState(0), [h, setH] = useState(0), [more, setMore] = useState(false);
  const order = useRef([]), held = useRef(new Map()), timer = useRef(), box = useRef(), moving = useRef(false), ended = useRef(null);
  const lib = myLib.value, seen = Object.values(lib).filter((e) => e.s === 'seen').sort((a, b) => b.at - a.at), todo = seen.filter((e) => !e.r);
  order.current = order.current.filter((k) => lib[k]?.s === 'seen' && (!lib[k].r || held.current.has(k)));
  for (const e of todo) if (!order.current.includes(e.t.k)) order.current.push(e.t.k); // les nouveaux à la fin
  const list = order.current.slice(0, SHOWN), open = folded.value === null ? start : !folded.value;

  const look = () => { const b = box.current; if (b) setMore(b.scrollHeight - b.scrollTop - b.clientHeight > 8); };
  useLayoutEffect(() => { if (open && box.current) { setH((old) => Math.max(old, box.current.offsetHeight)); look(); } }, [open, list.join()]);
  // Liste redessinée : les cartes sont à leur vraie place, les décalages partent dans la même image.
  useLayoutEffect(() => { if (ended.current) { for (const a of ended.current) a.cancel(); ended.current = null; moving.current = false; } });
  useEffect(() => () => clearTimeout(timer.current), []);

  const go = async () => {
    const gone = [...held.current.keys()], rows = [...(box.current?.querySelectorAll('li') ?? [])];
    if (rows.length && !calm()) {
      moving.current = true;
      let up = 0;
      const gap = rows[1] ? rows[1].offsetTop - rows[0].offsetTop - rows[0].offsetHeight : 0;
      const all = rows.map((li) => {
        const out = gone.includes(li.dataset.k), by = up;
        if (out) up += li.offsetHeight + gap;
        li.classList.toggle('out', out);
        return li.animate(out ? [{}, { transform: `translateY(${li.offsetHeight * 0.7}px) scale(.94)`, opacity: 0 }] : [{}, { transform: `translateY(${-by}px)` }], { duration: SLIDE, easing: ease, fill: 'forwards' });
      });
      await Promise.all(all.map((a) => a.finished.catch(() => {})));
      for (const k of gone) held.current.delete(k);
      order.current = order.current.filter((k) => !gone.includes(k));
      ended.current = all;
      draw((n) => n + 1);
      if (held.current.size) timer.current = setTimeout(go, PAUSE);
    } else { for (const k of gone) held.current.delete(k); draw((n) => n + 1); }
  };
  const rate = (t, r) => {
    if (moving.current) return; // la liste glisse : l'appui tomberait sur le mauvais titre
    const at = order.current.indexOf(t.k);
    clearTimeout(timer.current);
    if (r) held.current.set(t.k, at); else held.current.delete(t.k);
    setEntry(t, { r });
    if (r) say('Avis enregistré', () => {
      held.current.delete(t.k);
      order.current = order.current.filter((k) => k !== t.k); order.current.splice(Math.max(at, 0), 0, t.k); // revient à sa place
      setEntry(t, { r: 0 });
    });
    if (held.current.size) timer.current = setTimeout(go, PAUSE); // repart à chaque appui : on peut en noter plusieurs d'affilée
  };
  const toggle = (e) => {
    const on = e.currentTarget.open;
    if (on === open) return;
    folded.value = !on;
    if (!on) { clearTimeout(timer.current); held.current.clear(); order.current = []; setH(0); }
  };
  if (!seen.length) return null;
  return <details class="fold views" open={open} onToggle={toggle}><summary><span>Ton avis{todo.length > 0 && <small class="hot">{todo.length}</small>}</span><Icon n="bas" /></summary>
    <div ref={box} class={more ? 'queue more-below' : 'queue'} style={h ? `height:${h}px` : undefined} onScroll={look}>
      {list.length ? <ul class="to-rate">{list.map((k) => { const { t, r } = lib[k]; return <li key={k} data-k={k}><button class="mini" aria-label={t.ti} onClick={() => openView({ v: 'title', t })}><Cover t={t} w={185} /></button><div><b>{t.ti}</b><RateInput r={r ?? 0} onRate={(v) => rate(t, v)} /></div></li>; })}</ul>
        : <p class="soft">Tout est noté</p>}</div></details>;
}

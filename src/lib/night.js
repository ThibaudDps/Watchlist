// Logique pure du match : file de cartes et matchs d'un duo.
export const GENRES = [
  { n: 'Tous' },
  { n: 'Comédie', m: [35], t: [35] },
  { n: 'Action', m: [28, 12], t: [10759] },
  { n: 'Suspense', m: [53, 9648], t: [9648] },
  { n: 'Policier', m: [80], t: [80] },
  { n: 'SF et fantastique', m: [878, 14], t: [10765] },
  { n: 'Drame', m: [18], t: [18] },
  { n: 'Romance', m: [10749] },
  { n: 'Horreur', m: [27] },
  { n: 'Animation', m: [16], t: [16] },
  { n: 'Famille', m: [10751], t: [10751, 10762] },
  { n: 'Documentaire', m: [99], t: [99] },
];
export const genresFor = (film) => GENRES.filter((g, i) => !i || g[film ? 'm' : 't']);

/**
 * Un duo = une session permanente, un document à identifiant fixe (les deux téléphones peuvent le créer sans conflit).
 * votes.{membre}.{titre} = oui / non, cards.{titre} = le titre des « oui », vu.{membre}.{titre} = match déjà montré.
 */
export const duoId = (a, b) => `duo-${[a, b].sort().join('-')}`;
/** Le duo, plus les « oui » des anciennes sessions limitées dans le temps (leurs refus voulaient dire « pas ce soir »). */
export function duoOf(nights, me, other) {
  const votes = { [me]: {}, [other]: {} }, cards = {};
  for (const n of nights) {
    if (n.id.startsWith('duo-') || ![me, other].every((m) => n.who.includes(m))) continue;
    for (const t of n.deck) for (const m of [me, other]) if (n.votes?.[m]?.[t.k]) { votes[m][t.k] = true; cards[t.k] = t; }
  }
  const doc = nights.find((n) => n.id === duoId(me, other));
  for (const m of [me, other]) for (const [k, v] of Object.entries(doc?.votes?.[m] ?? {})) if (v != null) votes[m][k] = v;
  return { me, other, votes, cards: { ...cards, ...doc?.cards }, vu: doc?.vu?.[me] ?? {} };
}
const watched = (d, libs, k) => [d.me, d.other].some((m) => (libs[m]?.[k]?.s ?? 'todo') !== 'todo');
/** Matchs du duo, nouveaux d'abord : { list: à regarder, fresh: pas encore montrés, old: vus depuis }. */
export function matches(d, libs) {
  const all = Object.keys(d.cards).filter((k) => d.votes[d.me][k] && d.votes[d.other][k])
    .sort((a, b) => (d.vu[b] ?? Infinity) - (d.vu[a] ?? Infinity) || 0).map((k) => d.cards[k]);
  const list = all.filter((t) => !watched(d, libs, t.k));
  return { list, fresh: list.filter((t) => !d.vu[t.k]), old: all.filter((t) => watched(d, libs, t.k)) };
}
/** Un titre à proposer : pas encore choisi par moi, pas refusé par l'autre (aucun match possible), jamais vu. */
export const playable = (d, libs) => (t) => d.votes[d.me][t.k] == null && d.votes[d.other][t.k] !== false && !watched(d, libs, t.k);

/**
 * La file de cartes. held = cartes déjà à l'écran, qui ne bougent pas quand l'autre joue en même temps.
 * Les « oui » de l'autre sont glissés une carte sur deux : les matchs arrivent vite sans que l'ordre les trahisse.
 */
export function feed({ duo, libs, recos, extra, film, genres, held = [] }) {
  const can = playable(duo, libs), who = [duo.me, duo.other];
  const ok = (t) => (t.k[0] === 'm') === film && (!genres?.length || t.g?.some((g) => genres.includes(g))) && can(t);
  const used = new Set(), take = (list) => list.filter((t) => ok(t) && !used.has(t.k) && used.add(t.k));
  const out = take(held);
  const liked = take(Object.keys(duo.cards).filter((k) => duo.votes[duo.other][k]).map((k) => duo.cards[k]));
  const wish = new Map();
  who.forEach((m) => Object.values(libs[m] ?? {}).forEach((e) => {
    if (e.s !== 'todo') return;
    const w = wish.get(e.t.k);
    wish.set(e.t.k, { t: e.t, n: (w?.n ?? 0) + 1, at: Math.max(w?.at ?? 0, e.at ?? 0) });
  }));
  const rest = take([
    ...[...wish.values()].sort((a, b) => b.n - a.n || b.at - a.at).map((w) => w.t),
    ...recos.filter((r) => who.includes(r.from) && r.to.some((m) => who.includes(m))).map((r) => r.t),
    ...extra,
  ]);
  let slot = Object.values(duo.votes[duo.me]).length + out.length;
  while (liked.length || rest.length) out.push((slot++ % 2 === 0 ? liked.shift() ?? rest.shift() : rest.shift() ?? liked.shift()));
  return out;
}

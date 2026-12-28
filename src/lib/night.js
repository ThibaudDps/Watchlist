// Logique pure de la soirée : composition du paquet et calcul des matchs.
export const GENRES = [
  { n: 'Peu importe' },
  { n: 'Comédie', m: [35], t: [35] },
  { n: 'Suspense', m: [53, 80, 9648], t: [80, 9648] },
  { n: 'Action', m: [28, 12], t: [10759] },
  { n: 'SF et fantastique', m: [878, 14], t: [10765] },
  { n: 'Drame', m: [18], t: [18] },
  { n: 'Romance', m: [10749], t: [10749] },
  { n: 'Animation', m: [16], t: [16] },
  { n: 'Horreur', m: [27], t: [27, 9648] },
];
export const DECK = 20;

/** D'abord les envies communes, puis celles de chacun, puis les recos échangées, puis les suggestions. */
export function buildDeck({ who, libs, recos, extra, film, genres, skip = [] }) {
  const ok = (t) => (t.k[0] === 'm') === film && (!genres?.length || t.g?.some((g) => genres.includes(g)));
  const seen = new Set(skip);
  who.forEach((m) => Object.values(libs[m] ?? {}).forEach((e) => e.s === 'seen' && seen.add(e.t.k)));
  const wish = new Map();
  who.forEach((m) => Object.values(libs[m] ?? {}).forEach((e) => {
    if (e.s !== 'todo' || !ok(e.t)) return;
    const w = wish.get(e.t.k) ?? { t: e.t, n: 0, at: 0 };
    wish.set(e.t.k, { t: e.t, n: w.n + 1, at: Math.max(w.at, e.at ?? 0) });
  }));
  const wishes = [...wish.values()].sort((a, b) => b.n - a.n || b.at - a.at).map((w) => w.t);
  const sent = recos.filter((r) => who.includes(r.from) && r.to.some((m) => who.includes(m)) && ok(r.t)).map((r) => r.t);
  const deck = [];
  const push = (list, max) => {
    for (const t of list) {
      if (deck.length >= max) return;
      if (!seen.has(t.k)) { seen.add(t.k); deck.push(t); }
    }
  };
  push([...wishes, ...sent], 14); // on garde de la place pour des découvertes
  push(extra.filter(ok), DECK);
  push([...wishes, ...sent], DECK);
  return deck;
}

export const matches = (n) => n.deck.filter((t) => n.who.every((m) => n.votes?.[m]?.[t.k]));
export const count = (n, m) => Object.values(n.votes?.[m] ?? {}).filter((v) => v != null).length;
export const done = (n, m) => count(n, m) >= n.deck.length;

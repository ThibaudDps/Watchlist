// Groupe fictif en mémoire. Les autres membres votent tout seuls pour que le match se voie.
import { ALL } from './demo-catalog.js';
const t = (k) => { const { k: key, ti, y, p, g } = ALL.find((x) => x.k === k); return { k: key, ti, y, p, g }; };
const day = 864e5, now = Date.now();
const iso = (d) => new Date(now - d * day).toISOString().slice(0, 10);
const e = (k, s, r, d, n) => [k, { s, r: r ?? 0, d: d ? iso(d) : null, n: n ?? '', at: now - (d ?? 1) * day, t: t(k) }];
const N = { id: 8, n: 'Netflix' }, A = { id: 119, n: 'Prime Video' }, C = { id: 381, n: 'Canal+' };
const S = {
  group: { name: 'La famille', members: {
    a: { name: 'Toi', color: 0, plat: [N, A], at: 1 }, b: { name: 'Camille', color: 1, plat: [N, A], at: 2 },
    c: { name: 'Inès', color: 2, plat: [N, C], at: 3 }, d: { name: 'Jade', color: 3, plat: [A], at: 4 } } },
  libs: {
    a: Object.fromEntries([e('m77338', 'seen', 4, 6), e('t1396', 'seen', 5, 40, 'La dernière saison est parfaite.'), e('m129', 'seen', 5, 90), e('m13', 'seen', 3, 120), e('t66732', 'doing', 0), e('m546554', 'todo'), e('m329865', 'todo'), e('m194', 'todo')]),
    b: Object.fromEntries([e('m546554', 'todo'), e('m313369', 'todo'), e('m77338', 'seen', 5, 6), e('m419430', 'todo'), e('t67915', 'seen', 5, 20)]),
    c: Object.fromEntries([e('m496243', 'seen', 5, 12), e('t95396', 'seen', 4, 30), e('m27205', 'seen', 4, 200)]),
    d: Object.fromEntries([e('t62852', 'seen', 5, 9), e('m120467', 'todo')]),
  },
  recos: [
    { id: 'r1', from: 'c', to: ['a', 'b'], t: t('m496243'), msg: 'Ne lis rien dessus avant. Vraiment rien.', at: now - 0.1 * day, open: {} },
    { id: 'r2', from: 'd', to: ['a'], t: t('t62852'), msg: 'Tu vas adorer Arlette.', at: now - 2 * day, open: { a: true } },
    { id: 'r3', from: 'a', to: ['b', 'c'], t: t('t1396'), msg: 'Tenez bon jusqu’à la saison 2.', at: now - 5 * day, open: { b: true } },
  ],
  nights: [],
};
const LIKES = ['m546554', 'm313369', 'm419430', 'm27205', 'm324857', 't67915', 't95396', 't66732', 'm120467'];
const merge = (o, p) => {
  const r = { ...o };
  for (const [k, v] of Object.entries(p)) r[k] = v && typeof v === 'object' && !Array.isArray(v) && k !== 't' ? merge(o?.[k] ?? {}, v) : v;
  return r;
};
export function connect(_, on) {
  const send = (k) => on(k, S[k]);
  ['group', 'libs', 'recos', 'nights'].forEach(send);
  const put = (kind, id, v) => {
    const old = S[kind].find((x) => x.id === id);
    S[kind] = old ? S[kind].map((x) => (x === old ? merge(x, v) : x)) : [{ ...v, id }, ...S[kind]];
    send(kind);
  };
  return {
    stop() {},
    group(p) { S.group = merge(S.group, p); send('group'); },
    entry(m, k, v) { const lib = { ...S.libs[m] }; if (v) lib[k] = v; else delete lib[k]; S.libs = { ...S.libs, [m]: lib }; send('libs'); },
    reco: (id, r) => put('recos', id, r),
    night(id, n) {
      put('nights', id, n);
      if (n.deck) n.who.filter((m) => m !== 'a').forEach((m, j) => n.deck.forEach((x, i) =>
        setTimeout(() => put('nights', id, { votes: { [m]: { [x.k]: LIKES.includes(x.k) } } }), 900 + i * 700 + j * 300)));
    },
  };
}
export const createGroup = async () => {};

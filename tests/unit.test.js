import test from 'node:test';
import assert from 'node:assert/strict';
import { entry, guestOf, inside, namesake, others } from '../src/lib/links.js';
import { parseLine, norm, sameRole } from '../src/lib/voices.js';
import { availability, availabilityLabel, mergeProviders, platformList, BRANDS, brandStyle } from '../src/lib/providers.js';
import { CHANGELOG, since } from '../src/changelog.js';
import { duoId, duoOf, matches, feed } from '../src/lib/night.js';
import { level, liked, taste, because } from '../src/lib/taste.js';
import { toRef, pickTrailer, credits } from '../src/lib/catalog.js';

test('voix françaises : formats Wikipédia', () => {
  assert.deepEqual(parseLine('Leonardo DiCaprio (VF : Damien Ferrette ; VQ : Joël Legendre) : Dominic « Dom » Cobb, l’extracteur'), { actor: 'Leonardo DiCaprio', voice: 'Damien Ferrette', role: 'Dominic « Dom » Cobb' });
  assert.deepEqual(parseLine('Tom Hardy\u00a0(VF\u00a0: Patrice Baudrier[12]) : Eames'), { actor: 'Tom Hardy', voice: 'Patrice Baudrier', role: 'Eames' });
  assert.deepEqual(parseLine('Marion Cotillard (VF et VQ : elle-même) : Mallorie Cobb'), { actor: 'Marion Cotillard', voice: 'elle-même', role: 'Mallorie Cobb' });
  assert.equal(parseLine('Leonardo DiCaprio : Cobb'), null);
  assert.ok(sameRole('Chihiro (voice)', 'Chihiro Ogino / Sen'));
  assert.ok(!sameRole('Haku', 'Chihiro Ogino / Sen'));
  assert.equal(norm('Tōru  Élise'), 'toru elise');
});
test('plateformes : du plus simple au moins simple', () => {
  const nf = { id: 8, n: 'Netflix' }, ads = { id: 1796, n: 'Netflix Standard with Ads' };
  assert.equal(mergeProviders([nf, ads]).length, 1);
  assert.equal(availability({ incl: [ads] }, [nf]).kind, 'owned');
  assert.equal(availabilityLabel(availability({ incl: [nf] }, [])), 'Netflix');
  assert.equal(availability({ incl: [], paid: [nf] }).kind, 'paid');
  const day = (n) => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);
  assert.equal(availability({ incl: [], paid: [] }, [], { cinema: day(20) }).kind, 'cinema');
  assert.equal(availability({ incl: [], paid: [] }, [], { cinema: day(400) }).kind, 'none');
  assert.equal(availabilityLabel(availability({ incl: [], paid: [] })), 'À trouver soi-même');
});
const t = (k, g = [35]) => ({ k, ti: k, g });
const duo = (doc = {}, old = []) => duoOf([{ id: duoId('b', 'a'), who: ['a', 'b'], deck: [], ...doc }, ...old], 'a', 'b');
const ks = (l) => l.map((x) => x.k);
test('file : envies communes d’abord, jamais un titre vu, choisi ou refusé par l’autre', () => {
  const libs = { a: { m1: { s: 'todo', at: 9, t: t('m1') }, m2: { s: 'todo', at: 1, t: t('m2') }, m9: { s: 'seen', t: t('m9') } }, b: { m2: { s: 'todo', at: 2, t: t('m2') }, m1: { s: 'seen', t: t('m1') } } };
  const recos = [{ from: 'c', to: ['a'], t: t('m7') }, { from: 'b', to: ['a'], t: t('m3') }], base = { libs, recos, film: true, genres: [35] };
  assert.deepEqual(ks(feed({ ...base, duo: duo(), extra: [t('m9'), t('m4'), t('m2'), t('t5'), t('m6', [18])] })), ['m2', 'm3', 'm4']);
  assert.deepEqual(ks(feed({ ...base, duo: duo({ votes: { a: { m2: false }, b: { m3: false } } }), extra: [t('m4')] })), ['m4']);
});
test('file : les oui de l’autre une carte sur deux, les cartes à l’écran ne bougent pas', () => {
  const d = duo({ votes: { b: { m1: true, m2: true } }, cards: { m1: t('m1'), m2: t('m2') } }), base = { duo: d, libs: {}, recos: [], extra: [t('m3'), t('m4')], film: true };
  assert.deepEqual(ks(feed(base)), ['m1', 'm3', 'm2', 'm4']);
  assert.deepEqual(ks(feed({ ...base, held: [t('m4'), t('m3')] })), ['m4', 'm3', 'm1', 'm2']);
});
test('matchs : anciennes sessions fusionnées, refus d’un soir oubliés, nouveaux et vus à part', () => {
  const old = [{ id: 'x1', who: ['a', 'b', 'c'], deck: [t('m1'), t('m2'), t('m3')], votes: { a: { m1: true, m2: false, m3: true }, b: { m1: true, m2: true } } }, { id: 'x2', who: ['a', 'c'], deck: [t('m8')], votes: { a: { m8: true }, c: { m8: true } } }];
  const d = duo({ votes: { b: { m3: true, m4: true }, a: { m4: true, m5: null } }, cards: { m3: t('m3'), m4: t('m4') }, vu: { a: { m1: 5 } } }, old);
  const m = matches(d, { b: { m4: { s: 'seen' } } });
  assert.deepEqual(ks(m.list), ['m3', 'm1']); assert.deepEqual(ks(m.fresh), ['m3']); assert.deepEqual(ks(m.old), ['m4']);
  assert.equal(d.votes.a.m2, undefined); assert.equal(duoId('b', 'a'), duoId('a', 'b'));
  assert.deepEqual(ks(matches(duo({ votes: { a: { m1: false } } }, old), {}).list), []);
});
test('format TMDB', () => {
  assert.deepEqual(toRef({ id: 5, media_type: 'tv', name: 'X', first_air_date: '2016-07-15', genre_ids: [18] }), { k: 't5', ti: 'X', y: 2016, p: null, g: [18], v: null });
});
test('couleurs de plateformes : texte lisible, bouton visible sur le fond', () => {
  const lum = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i], 0);
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
  for (const [re, bg, ink] of BRANDS) {
    assert.ok(ratio(bg, ink) >= 4.5, `${re} texte ${ratio(bg, ink)}`);
    assert.ok(ratio(bg, '#131318') >= 2.5, `${re} fond ${ratio(bg, '#131318')}`);
  }
  for (const n of ['Netflix', 'Prime Video', 'Disney Plus', 'Canal+', 'HBO Max', 'Max', 'Apple TV+', 'Paramount Plus', 'Crunchyroll', 'Arte']) assert.ok(brandStyle(n), n);
  assert.equal(brandStyle('Inconnue'), '');
});
test('bande-annonce : VF d’abord, puis VO, jamais un making-of', () => {
  const v = (type, iso_639_1, key, site = 'YouTube') => ({ type, iso_639_1, key, site });
  assert.equal(pickTrailer([v('Trailer', 'en', 'a'), v('Teaser', 'fr', 'b'), v('Trailer', 'fr', 'c')]).url, 'https://www.youtube.com/watch?v=c');
  assert.deepEqual(pickTrailer([v('Trailer', 'en', 'a', 'Vimeo')]), { url: 'https://vimeo.com/a', fr: false });
  assert.equal(pickTrailer([v('Behind the Scenes', 'fr', 'z')]), null);
});
test('nouveautés : tout ce qui a changé depuis la version installée', () => {
  const log = [{ v: '3', items: ['c'] }, { v: '2', items: ['b'] }, { v: '1', items: ['a'] }];
  assert.deepEqual(since(log, '1'), ['c', 'b']);
  assert.deepEqual(since(log, 'inconnue'), ['c']);
  assert.ok(CHANGELOG.every((c) => c.v && c.items.length));
});
test('filmographie : connus d’abord, sans doublon ni plateau télé', () => {
  const c = (id, o = {}) => ({ id, media_type: 'movie', title: `F${id}`, vote_count: id, genre_ids: [18], character: 'X', ...o });
  const tv = (id, g, character = 'X') => c(id, { media_type: 'tv', name: `S${id}`, genre_ids: [g], character });
  const r = credits({ name: 'N', known_for_department: 'Acting', combined_credits: { cast: [c(1), c(5), c(5), tv(9, 10767), tv(8, 18), c(7, { character: 'Self (archive)' })], crew: [c(3, { job: 'Director' }), c(4, { job: 'Producer' }), c(2, { job: 'Writer' })] } });
  assert.deepEqual(ks(r.acted), ['t8', 'm5', 'm1']); assert.deepEqual(ks(r.made), ['m3']);
  assert.deepEqual(ks(credits({ name: 'N', combined_credits: { cast: [], crew: [c(2, { job: 'Writer' })] } }).made), ['m2']);
});
test('avis : les étoiles d’avant se lisent en trois niveaux', () => assert.deepEqual([0, undefined, 1, 2, 3, 4, 5].map(level), [0, 0, 1, 1, 2, 2, 3]));
test('recos par goût : convergence, adoré compte double, rien de déjà connu, raison donnée', () => {
  const e = (k, r, at = 1) => ({ s: 'seen', r, at, t: t(k) });
  const lib = { m1: e('m1', 4), m2: e('m2', 5), m3: e('m3', 1), m4: e('m4', 3, 9), m5: { ...e('m5', 0), s: 'todo' } };
  const seeds = liked(lib); assert.deepEqual(ks(seeds.map((x) => x.t)), ['m2', 'm4', 'm1']);
  const out = taste(seeds, [[t('m10'), t('m1')], [t('m11'), t('m12')], [t('m12'), t('m5')]], (k) => lib[k]);
  assert.deepEqual(ks(out.map((x) => x.t)), ['m10', 'm12', 'm11']);
  assert.equal(because(out[0].why), 'Parce que tu as adoré m2'); assert.equal(because(out[1].why), 'Parce que tu as aimé m1 et m4');
  assert.deepEqual(taste(seeds, [undefined, undefined, undefined], () => false), []);
});
test('abonnements : grandes plateformes françaises, offres regroupées, ni location ni services confidentiels', () => {
  // Noms et numéros de TMDB pour la France, relevés fin 2026.
  const FR = { 8: 'Netflix', 119: 'Amazon Prime Video', 350: 'Apple TV', 337: 'Disney Plus', 2: 'Apple TV Store', 283: 'Crunchyroll', 381: 'Canal+', 58: 'Canal VOD', 234: 'Arte', 2671: 'ARTE VOD', 35: 'Rakuten TV', 11: 'MUBI', 415: 'Animation Digital Network', 389: 'Sooner', 147: 'M6+', 1754: 'TF1+', 531: 'Paramount Plus', 193: 'SFR Play', 513: 'Shadowz', 1899: 'HBO Max',
    685: 'Cine+ OCS Amazon Channel', 1796: 'Netflix Standard with Ads', 2100: 'Amazon Prime Video with Ads', 2243: 'Apple TV Amazon Channel', 2173: 'Anime Digital Network Amazon Channel', 2303: 'Paramount Plus Premium', 582: 'Paramount+ Amazon Channel', 1825: 'HBO Max  Amazon Channel', 1889: 'Universal+ Amazon Channel', 2535: 'France TV Amazon Channel', 2744: 'INA madelen', 9001: 'BroadwayHD' };
  const l = platformList(Object.entries(FR).flatMap(([id, n]) => { const p = { provider_id: +id, provider_name: n, logo_path: `/${id}` }; return [p, p]; })), get = (n) => l.find((x) => x.n === n);
  assert.deepEqual(l.map((x) => x.n), ['Netflix', 'Prime Video', 'Disney+', 'Canal+', 'HBO Max', 'Apple TV+', 'Paramount+', 'Crunchyroll', 'ADN', 'Ciné+ OCS', 'Arte', 'TF1+', 'M6+', 'France TV', 'Universal+', 'MUBI', 'Shadowz', 'Sooner', 'Madelen', 'SFR Play']);
  assert.deepEqual(get('HBO Max'), { id: 1899, ids: [1899, 1825], n: 'HBO Max', l: '/1899' }); assert.deepEqual(get('Paramount+').ids, [531, 2303, 582]); assert.deepEqual(get('Prime Video').ids, [119, 2100]);
  // Un abo enregistré sous l'ancien nom reste reconnu.
  for (const [a, b] of [['Max', 'HBO Max'], ['Disney Plus', 'Disney+'], ['Apple TV Plus', 'Apple TV'], ['Paramount Plus', 'Paramount+ Amazon Channel']]) assert.equal(availability({ incl: [{ id: 1, n: a }] }, [{ id: 2, n: b }]).kind, 'owned', a);
});
test('liens entre applis : code, prénom et couleur, lisibles par une ancienne version', () => {
  const g = 'A'.repeat(22), h = entry(g, { name: 'Zoé & Léo', color: 3, fond: 'c' });
  assert.equal(h.match(/(?:g=|^)([A-Za-z0-9]{22})(?![A-Za-z0-9])/)[1], g); // la lecture du code dans store.js depuis la première version
  assert.deepEqual(guestOf(h), { name: 'Zoé & Léo', color: 3, fond: 'c' });
  assert.equal(guestOf(`#g=${g}`), null); assert.deepEqual(guestOf('#n=Ana&c=99'), { name: 'Ana', color: 0 });
  assert.equal(inside({ g }), null); assert.equal(inside({ g, me: 'u1' }), g); assert.equal(inside(null), null);
  assert.equal(namesake('ANA', [{ id: 'x', name: 'Ana ' }]).id, 'x'); assert.equal(others('readlist').length, 2);
});
test('avatars : initiale sans accent, emoji laissé en texte, aucun identifiant ne remplace un ancien', async () => {
  const { SERIES, letter } = await import('../src/avatars-serie.js');
  assert.equal(letter('Élodie'), letter('emma')); assert.ok(letter(' Zoé')); assert.equal(letter('🎬'), undefined); assert.equal(letter(''), undefined);
  assert.equal(Object.keys(SERIES).length, 6); assert.ok(Object.keys(SERIES).every((k) => k.startsWith('w-')));
});

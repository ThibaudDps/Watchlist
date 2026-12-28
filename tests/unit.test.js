import test from 'node:test';
import assert from 'node:assert/strict';
import { parseLine, norm, sameRole } from '../src/lib/voices.js';
import { availability, availabilityLabel, mergeProviders, BRANDS, brandStyle } from '../src/lib/providers.js';
import { CHANGELOG, since } from '../src/changelog.js';
import { buildDeck, matches, done } from '../src/lib/night.js';
import { toRef, pickTrailer } from '../src/lib/catalog.js';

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
test('paquet : envies communes d’abord, jamais un titre déjà vu', () => {
  const libs = { a: { m1: { s: 'todo', at: 9, t: t('m1') }, m2: { s: 'todo', at: 1, t: t('m2') }, m9: { s: 'seen', t: t('m9') } }, b: { m2: { s: 'todo', at: 2, t: t('m2') }, m1: { s: 'seen', t: t('m1') } } };
  const deck = buildDeck({ who: ['a', 'b'], libs, recos: [{ from: 'c', to: ['a'], t: t('m7') }, { from: 'b', to: ['a'], t: t('m3') }], extra: [t('m9'), t('m4'), t('m2'), t('t5'), t('m6', [18])], film: true, genres: [35] });
  assert.deepEqual(deck.map((x) => x.k), ['m2', 'm3', 'm4']);
});
test('match : tout le monde a dit oui ; une annulation retire le vote', () => {
  const n = { who: ['a', 'b'], deck: [t('m1'), t('m2')], votes: { a: { m1: true, m2: true }, b: { m1: true, m2: false } } };
  assert.deepEqual(matches(n).map((x) => x.k), ['m1']);
  assert.ok(done(n, 'a'));
  assert.ok(!done({ ...n, votes: { a: { m1: true, m2: null } } }, 'a'));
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

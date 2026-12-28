// Deux téléphones, un vrai Firestore (émulateur + firestore.rules), réponses TMDB/Wikipédia simulées.
// Lancer d'abord : java -jar cloud-firestore-emulator.jar --port 8085 --rules firestore.rules
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { launch, serve, phone, wait } from './lib.mjs';

const PORT = 4402, URL0 = `http://localhost:${PORT}/`, dir = { v: '/tmp/wl-1' };
const build = (out, env = {}) => execSync(`npx vite build --outDir ${out} --emptyOutDir`, { env: { ...process.env, VITE_EMULATOR: '8085', ...env }, stdio: 'pipe' });
build('/tmp/wl-1');
const cl = fs.readFileSync('src/changelog.js', 'utf8');
try { fs.writeFileSync('src/changelog.js', cl.replace('[\n', "[\n  { v: '9.9.9', text: 'Nouveauté de test.' },\n")); build('/tmp/wl-2'); } finally { fs.writeFileSync('src/changelog.js', cl); }

const films = Array.from({ length: 12 }, (_, i) => ({ id: 100 + i, media_type: 'movie', title: `Film ${i}`, original_title: `Film ${i}`, release_date: '2020-01-01', genre_ids: [35], poster_path: null }));
const prov = (i) => (i % 3 === 0 ? { FR: { link: 'https://www.themoviedb.org/x', flatrate: [{ provider_id: 1796, provider_name: 'Netflix Standard with Ads', logo_path: null }] } } : {});
const WIKI = '<h2>Distribution</h2><ul><li><a>Jean Test</a> (<abbr>VF</abbr>&nbsp;: <a>Paul Voix</a><sup>[1]</sup>)&nbsp;: Marc</li></ul><h3>Voix françaises</h3><ul><li>Anne Doublure : la narratrice</li></ul>';
function mock(u) {
  const p = u.pathname.replace('/3', '');
  if (u.host === 'www.wikidata.org') return { entities: { Q1: { claims: { P1265: [{ mainsnak: { datavalue: { value: '123' } } }] }, sitelinks: { frwiki: { title: 'Film 0' } } } } };
  if (u.host === 'fr.wikipedia.org') return u.searchParams.get('prop') === 'sections' ? { parse: { sections: [{ line: 'Distribution', number: '2', index: '2' }, { line: 'Voix françaises', number: '2.1', index: '3' }] } } : { parse: { text: WIKI } };
  if (p === '/collection/7') return { parts: films.slice(0, 3) };
  if (p === '/configuration') return {};
  if (p === '/watch/providers/movie') return { results: [{ provider_id: 8, provider_name: 'Netflix', logo_path: null, display_priorities: { FR: 1 } }] };
  if (/^\/movie\/\d+$/.test(p)) {
    const i = +p.split('/')[2] - 100;
    return { ...films[i], genres: [{ id: 35, name: 'Comédie' }], overview: `Synopsis ${i}`, runtime: 95, vote_count: 500, vote_average: 7.44, homepage: '', status: 'Released', original_language: 'ko', production_countries: [{ iso_3166_1: 'KR' }], belongs_to_collection: { id: 7, name: 'Saga Test' }, release_dates: { results: [{ iso_3166_1: 'FR', release_dates: [{ type: 3, certification: '12', release_date: '2020-02-12T00:00:00.000Z' }] }] }, videos: { results: [] }, recommendations: { results: [] },
      credits: { crew: [{ job: 'Director', name: 'Réal' }, { job: 'Original Music Composer', name: 'Compo' }], cast: [{ name: 'Jean Test', character: 'Marc', profile_path: null }] }, external_ids: { imdb_id: 'tt1', wikidata_id: 'Q1' }, 'watch/providers': { results: prov(i) } };
  }
  return { results: films };
}
const prep = async (b) => {
  const p = await phone(await b.createBrowserContext());
  await p.setRequestInterception(true);
  p.on('request', (r) => {
    const u = new URL(r.url());
    if (/localhost|127\.0\.0\.1/.test(u.host) || !u.protocol.startsWith('http')) return r.continue().catch(() => {});
    
    return r.respond({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(mock(u)) });
  });
  return p;
};
const s = await serve(dir, PORT), b = await launch();
const A = await prep(b), B = await prep(b);
const step = (m) => console.log('✓', m);

await A.goto(URL0); await A.tapText('Créer le groupe');
await A.type('#name', 'Famille'); await A.type('#tmdb', 'k'); await A.tapText('Créer');
await A.see('Qui es-tu'); await A.type('#prenom', 'Ana'); await A.tapText('Entrer'); await A.see('au moins deux');
const link = A.url(); assert.match(link, /#g=[A-Za-z0-9]{22}$/); step('groupe créé, code dans le lien');

await B.goto(URL0); await B.tapText('invitation'); await B.type('#code', link); await B.tapText('Rejoindre');
await B.see('Ana'); await B.type('#prenom', 'Bea'); await B.tapText('Entrer'); await A.see('Choisir avec Bea'); step('invitation collée, membre synchronisé');

await A.tapText('Groupe et profil'); await A.tapText('Netflix'); await A.goBack(); await wait(200);
await A.tapText('Explorer'); await A.tapText('Film 0'); await A.see('Paul Voix'); await A.see('12 février 2020'); await A.see('Déconseillé aux moins de 12 ans'); await A.see('Corée du Sud'); await A.see('Compo'); await A.see('Saga Test'); await A.see('dans tes abonnements'); await A.see('AlloCiné'); await A.see('Anne Doublure');
step('fiche : voix, dates, équipe, saga, plateforme, liens');
await A.tapText('Recommander'); await A.tapText('Bea', '.pick button'); await A.type('#mot', 'Fonce'); await A.tapText('Envoyer'); await A.tapText('Terminé'); await A.goBack();
await B.waitForSelector('nav i'); await B.tapText('Recos'); await B.see('Fonce'); await B.tapText('À voir', '.reco button'); await wait(300);
await A.tapText('Recos', 'nav button'); await A.tapText('Envoyées'); await A.see('veut le voir'); step('reco reçue en direct, réaction visible par l’expéditeur');

await B.tapText('Ce soir', 'nav button'); await B.tapText('Choisir avec Ana'); await B.see('1 sur');
const first = await B.$eval('.card:not(.under) h2', (h) => h.textContent); assert.equal(first, 'Film 0');
await A.tapText('Ce soir', 'nav button'); await A.tapText('À toi de choisir');
await A.click('.votes .no'); await wait(200); await A.click('.votes .undo'); await wait(200); assert.equal(await A.$eval('.card:not(.under) h2', (h) => h.textContent), 'Film 0');
await A.click('.votes .yes'); await wait(300);
const box = await (await B.$('.card:not(.under)')).boundingBox(), x = box.x + box.width / 2, y = box.y + 200;
await B.mouse.move(x, y); await B.mouse.down(); await B.mouse.move(x + 60, y, { steps: 4 }); await B.mouse.move(x + 150, y, { steps: 4 }); await B.mouse.up();
await A.see('Ça matche'); await B.see('Ça matche'); await A.tapText('On regarde ça'); await B.see('réglé'); step('envie en première carte, annulation, glissé, match et choix en direct des deux côtés');

await B.reload(); await B.see('Watchlist'); await B.evaluate(() => navigator.serviceWorker.ready.then(() => 1)); await B.reload(); await B.see('ce soir'); await wait(500);
await B.setOfflineMode(true); s.close(); s.closeAllConnections();
await B.reload(); await B.see('Hors ligne'); await B.tapText('Biblio'); await B.tapText('À voir', '.seg button'); await B.tapText('Film 0'); await B.see('Synopsis 0'); await B.tapText('Vu', '.mine button'); await wait(300);
step('hors ligne : ouverture, bibliothèque, fiche déjà vue, modification');
const s2 = await serve(dir, PORT); await B.setOfflineMode(false); 
await A.goBack(); await wait(200); await A.tapText('Biblio'); await A.tapText('Bea', '.chip');
await A.waitForFunction(() => /Vus\s+1/.test(document.querySelector('main').innerText), { timeout: 20000 }).catch(async (e) => { console.log(await A.$eval("main", (m) => m.innerText), await B.evaluate(() => document.body.innerText.slice(0, 200))); throw e; }); step('retour du réseau : la modification arrive chez l’autre');

dir.v = '/tmp/wl-2'; await B.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
await B.see('Une nouvelle version est prête', 15000); await B.screenshot({ path: '/tmp/s/maj.png' });
await B.tapText('Mettre à jour'); await B.see('Nouveauté de test', 15000); await B.see('Watchlist'); assert.ok(!(await B.evaluate(() => document.body.innerText)).includes('Qui es-tu'));
step('mise à jour : message, bascule, nouveautés, identité conservée');

const base = 'http://127.0.0.1:8085/v1/projects/demo-watchlist/databases/(default)/documents';
assert.equal((await fetch(`${base}/groups`)).status, 403);
assert.equal((await fetch(`${base}/groups/abc`)).status, 403);
assert.equal((await fetch(`${base}/groups/${'z'.repeat(22)}/recos?documentId=x`, { method: 'POST', body: '{"fields":{}}' })).status, 403);
const cg = await fetch(`${base}:runQuery`, { method: 'POST', body: JSON.stringify({ structuredQuery: { from: [{ collectionId: 'libs', allDescendants: true }] } }) }); assert.equal(cg.status, 403);
step('règles : groupes non listables, code invalide refusé');
console.log('erreurs console', A.errors, B.errors.filter((e) => !/ERR_INTERNET|ERR_CONNECTION/.test(e)));
await b.close(); s2.close(); process.exit(0);

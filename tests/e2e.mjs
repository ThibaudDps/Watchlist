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
try { fs.writeFileSync('src/changelog.js', cl.replace('[\n', "[\n  { v: '9.9.9', items: ['Nouveauté de test.'] },\n")); build('/tmp/wl-2'); } finally { fs.writeFileSync('src/changelog.js', cl); }

const films = Array.from({ length: 12 }, (_, i) => ({ id: 100 + i, media_type: 'movie', title: `Film ${i}`, original_title: `Film ${i}`, release_date: '2020-01-01', genre_ids: [35], poster_path: null }));
const prov = (i) => (i % 3 === 0 ? { FR: { link: 'https://www.themoviedb.org/x', flatrate: [{ provider_id: 1796, provider_name: 'Netflix Standard with Ads', logo_path: null }] } } : {});
const WIKI = '<h2>Distribution</h2><ul><li><a>Jean Test</a> (<abbr>VF</abbr>&nbsp;: <a>Paul Voix</a><sup>[1]</sup>)&nbsp;: Marc</li></ul><h3>Voix françaises</h3><ul><li>Anne Doublure : la narratrice</li></ul>';
function mock(u) {
  const p = u.pathname.replace('/3', '');
  if (u.host === 'www.wikidata.org') return { entities: { Q1: { claims: { P1265: [{ mainsnak: { datavalue: { value: '123' } } }] }, sitelinks: { frwiki: { title: 'Film 0' } } } } };
  if (u.host === 'fr.wikipedia.org') return u.searchParams.get('prop') === 'sections' ? { parse: { sections: [{ line: 'Distribution', number: '2', index: '2' }, { line: 'Voix françaises', number: '2.1', index: '3' }] } } : { parse: { text: WIKI } };
  if (p === '/collection/7') return { parts: films.slice(0, 3) };
  if (p === '/configuration') return {};
  if (/^\/watch\/providers\//.test(p)) return { results: [{ provider_id: 8, provider_name: 'Netflix', logo_path: null, display_priorities: { FR: 1 } }] };
  if (p === '/search/person') return { results: [{ id: 50, name: 'Jean Test', profile_path: null, known_for_department: 'Acting', known_for: [{}] }, { id: 60, name: 'Jean Testard', profile_path: null, known_for: [{}] }] };
  if (/^\/person\//.test(p)) return { name: 'Jean Test', profile_path: null, known_for_department: 'Acting', combined_credits: { cast: films.slice(0, 3).map((f) => ({ ...f, character: 'Marc' })), crew: [{ ...films[4], job: 'Director' }] } };
  if (/\/recommendations$/.test(p)) return { results: films.map((f) => ({ ...f, vote_count: 500, vote_average: 7 })) };
  if (/\/images$/.test(p)) return { posters: [{ file_path: '/nue.jpg' }] };
  if (/watch\/providers$/.test(p)) return { results: prov(+p.split('/')[2] - 100) };
  if (/^\/movie\/\d+$/.test(p)) {
    const i = +p.split('/')[2] - 100;
    return { ...films[i], genres: [{ id: 35, name: 'Comédie' }], overview: `Synopsis ${i}`, runtime: 95, vote_count: 500, vote_average: 7.44, homepage: '', status: 'Released', images: { posters: [{ file_path: '/sans-texte.jpg' }] }, original_language: 'ko', production_countries: [{ iso_3166_1: 'KR' }], belongs_to_collection: { id: 7, name: 'Saga Test' }, release_dates: { results: [{ iso_3166_1: 'FR', release_dates: [{ type: 3, certification: '12', release_date: '2020-02-12T00:00:00.000Z' }] }] }, videos: { results: [{ type: 'Trailer', iso_639_1: 'fr', site: 'YouTube', key: 'abc' }] }, recommendations: { results: [] },
      credits: { crew: [{ job: 'Director', id: 51, name: 'Réal' }, { job: 'Original Music Composer', name: 'Compo' }], cast: [{ id: 50, name: 'Jean Test', character: 'Marc', profile_path: null }] }, external_ids: { imdb_id: 'tt1', wikidata_id: 'Q1' }, 'watch/providers': { results: prov(i) } };
  }
  return { results: +(u.searchParams.get('page') ?? 1) > 2 ? [] : films };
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
await A.see('Qui es-tu'); await A.type('#prenom', 'Ana'); await A.tapText('Entrer'); await A.see('On regarde quoi');
const link = A.url(); assert.match(link, /#g=[A-Za-z0-9]{22}$/); step('groupe créé, code dans le lien');

await B.goto(URL0); await B.tapText('invitation'); await B.type('#code', link); await B.tapText('Rejoindre');
await B.see('Ana'); await B.type('#prenom', 'Bea'); await B.tapText('Entrer'); await A.tapText('Match', 'nav button'); await A.waitForSelector('.duo .ghost'); step('invitation collée, membre synchronisé');

await A.tapText('Groupe et profil'); await A.tapText('Netflix'); await A.tapText('Changer', '.face'); await A.tapText('Robot'); await A.tapText('Fond en couleur'); await B.waitForSelector('.duo .avatar svg, .avatar svg', { timeout: 3000 }).catch(() => {}); 
const gname = async (p, how, n) => { await p.tapText('Changer le nom du groupe'); assert.equal(await p.evaluate(() => document.activeElement.id), 'nom-groupe'); await p.keyboard.type(n); await how(); await wait(200); };
await B.tapText('Groupe et profil'); await wait(400); await B.waitForSelector('.people .avatar:not(.drawn) path', { timeout: 5000 }); const gap = () => A.$eval('.people', (e) => e.getBoundingClientRect().top - e.closest('section').getBoundingClientRect().top), y0 = await gap();
await A.tapText('Changer le nom du groupe'); assert.equal(await gap(), y0, 'la liste a bougé'); await A.evaluate(() => document.activeElement.blur()); await wait(150);
await gname(A, () => A.keyboard.press('Enter'), 'Les cinéphiles'); await B.see('Les cinéphiles'); await gname(A, () => A.keyboard.press('Enter'), '   '); await A.see('Les cinéphiles');
await gname(B, () => B.goBack(), 'Canapé club'); await A.see('Canapé club'); step('nom du groupe : changé par chacun, vide refusé, rien ne bouge');
await A.goBack(); await wait(200);
await A.tapText('Explorer', 'nav button'); await A.see('Nouveautés'); await A.tapText('Voir plus'); await A.tapText('Film 0', '.open'); await A.see('Paul Voix'); await A.tapText('Détails'); await A.see('12 février 2020'); await A.see('12 ans et plus'); await A.see('Corée du Sud'); await A.see('Compo'); await A.see('Saga Test'); await A.see('ton abo'); await A.see('Regarder sur Netflix'); assert.match(await A.$eval('.watch a.big', (a) => a.href), /netflix\.com/); assert.equal(await A.$eval('.watch a.ghost', (a) => a.href), 'https://www.youtube.com/watch?v=abc'); await A.see('AlloCiné'); await A.see('Anne Doublure');
await A.tapText('Jean Test', '.cast button'); await A.waitForSelector('.who'); await A.see('Derrière la caméra'); assert.equal((await A.$$('.layer:not([inert]) .tile .open')).length, 3); await A.tapText('Derrière la caméra'); await A.waitForSelector('.layer:not([inert]) [aria-label^="Film 4"]'); await A.goBack(); await wait(200); await A.see('Paul Voix');
step('fiche : voix, dates, équipe, saga, plateforme, liens');
await A.tapText('Recommander'); await A.tapText('Bea', '.pick button'); await A.type('#mot', 'Fonce'); await A.tapText('Envoyer'); await A.tapText('Terminé'); await A.goBack();
await B.waitForSelector('nav i'); await B.tapText('Recos'); await B.see('Fonce'); await B.tapText('À voir : Film 0', '.reco button'); await wait(300);
await A.tapText('Recos', 'nav button'); await A.tapText('Envoyées'); await A.see('veut le voir');
// Ouverte par Bea : la supprimer côté envoi la laisse chez elle. Pas ouverte : elle disparaît des deux côtés, et « Annuler » la rend.
await B.tapText('Film 0', '.reco .open'); await wait(300); await B.goBack(); await wait(200);
await A.tapText('Supprimer la reco', '.drop'); await A.see('Rien envoyé'); await wait(400); assert.ok(await B.$('.reco'), 'reco ouverte perdue'); await A.tapText('Annuler', '.toast button'); await A.waitForSelector('.reco');
await A.tapText('Explorer', 'nav button'); await A.tapText('Film 2', '.open'); await A.tapText('Recommander'); await A.tapText('Bea', '.pick button'); await A.tapText('Envoyer'); await A.tapText('Terminé'); await A.goBack(); await wait(200);
await B.waitForSelector('.reco [aria-label^="Film 2"]'); await A.tapText('Recos', 'nav button'); await A.tapText('Supprimer la reco : Film 2', '.drop'); await B.waitForFunction(() => !document.querySelector('.reco [aria-label^="Film 2"]'), { timeout: 5000 });
await B.tapText('Supprimer la reco', '.drop'); await B.see('Aucune reco'); await wait(400); assert.equal((await A.$$('.reco')).length, 1, 'reco reçue supprimée aussi chez l’expéditeur'); await B.tapText('Annuler', '.toast button'); await B.waitForSelector('.reco'); step('reco reçue en direct, réaction visible par l’expéditeur');

await A.tapText('Explorer', 'nav button'); await A.type('#recherche', 'jean test'); await A.waitForSelector('.people-row button'); assert.equal((await A.$$('.people-row li')).length, 1, 'homonyme inconnu affiché'); await A.tapText('Jean Test', '.people-row button'); await A.waitForSelector('.who'); await A.goBack(); await wait(150); await A.goBack(); await wait(150); step('personnes : loupe et casting mènent à la filmographie');
await A.tapText('Explorer', 'nav button'); await A.tapText('Vu : Film 5', '.grid button'); await wait(300);
const front = (p) => p.$eval('.card:not(.under) h2', (h) => h.textContent);
await B.tapText('Match', 'nav button'); await B.see('Pas encore de match'); await B.tapText('Swiper avec Ana'); await B.waitForSelector('.card h2');
assert.equal(await front(B), 'Film 0'); await wait(600);
const box = await (await B.$('.card:not(.under)')).boundingBox(), x = box.x + box.width / 2, y = box.y + 150;
await B.mouse.move(x, y); await B.mouse.down(); await B.mouse.move(x + 60, y, { steps: 4 }); await B.mouse.move(x + 150, y, { steps: 4 }); await B.mouse.up(); await wait(400);
await A.tapText('Match', 'nav button'); await A.tapText('Swiper avec Bea'); await A.waitForSelector('.card h2'); assert.equal(await front(A), 'Film 0');
await A.click('.votes .no'); await wait(350); assert.notEqual(await front(A), 'Film 0'); await A.click('.votes .undo'); await wait(200); assert.equal(await front(A), 'Film 0');
await A.click('.votes .yes'); await A.see('un match'); await B.see('un match'); await A.tapText('Continuer');
// Tout passer : le titre vu par Ana ne doit jamais sortir, et la file s'arrête proprement.
const seen = []; while (await A.$('.card:not(.under) h2')) { seen.push(await front(A)); await A.click('.votes .yes'); await wait(260); if (seen.length > 20) throw new Error('titres en double'); }
assert.ok(!seen.includes('Film 5'), 'titre déjà vu proposé'); assert.equal(new Set(seen).size, seen.length); assert.equal(seen.length, 10); await A.see('tout passé');
// Bea a quitté l'écran : le match suivant l'attend, signalé.
await B.goBack(); await wait(200); await A.goBack(); await wait(200); await A.see('1 match');
await B.tapText('Swiper avec Ana'); await B.waitForSelector('.card h2'); const two = await front(B); await B.click('.votes .yes'); await B.see('un match'); await B.tapText('Voir les 2 matchs'); assert.equal((await B.$$('.found .tile')).length, 2);
await A.see('1 nouveau'); await A.see('2 matchs'); await A.waitForSelector('nav i'); assert.ok(two !== 'Film 5'); await B.goBack(); await wait(200);
await A.tapText('Bea', '.sum'); await wait(300); await A.goBack(); await wait(200); assert.ok(!(await A.$('.sum em')), 'nouveau match encore signalé'); 
step('match : duo unique, titre vu écarté, annulation, glissé, match en direct des deux côtés, nouveaux matchs signalés');

await B.reload(); await B.see('Watchlist'); await B.evaluate(() => navigator.serviceWorker.ready.then(() => 1)); await B.reload(); await B.see('On regarde quoi'); await wait(500);
await B.setOfflineMode(true); s.close(); s.closeAllConnections();
await B.reload(); await B.see('Hors ligne'); await B.tapText('Biblio', 'nav button'); await B.tapText('À voir', '.kinds button'); await B.tapText('Film 0', '.open'); await B.see('Synopsis 0'); await B.tapText('Vu', '.acts button'); await wait(300);
step('hors ligne : ouverture, bibliothèque, fiche déjà vue, modification');
const s2 = await serve(dir, PORT); await B.setOfflineMode(false); 
await A.tapText('Biblio', 'nav button'); await A.tapText('Vu', '.kinds button'); await A.tapText('De qui'); await A.tapText('Bea', '.panel button');
await A.waitForFunction(() => /Vu\s*1/.test(document.querySelector('main').innerText), { timeout: 20000 }).catch(async (e) => { console.log(await A.$eval("main", (m) => m.innerText), await B.evaluate(() => document.body.innerText.slice(0, 200))); throw e; }); step('retour du réseau : la modification arrive chez l’autre');

dir.v = '/tmp/wl-2'; await B.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
await B.see('Nouvelle version', 15000); await B.see('Nouveauté de test'); await B.screenshot({ path: '/tmp/s/maj.png' });
await B.tapText('Mettre à jour'); await wait(2500); await B.see('Watchlist'); assert.ok(!(await B.$('dialog[open]')), 'fenêtre remontrée après coup'); assert.equal(await B.evaluate(() => localStorage.version), '9.9.9'); assert.ok(!(await B.evaluate(() => document.body.innerText)).includes('Qui es-tu'));
step('mise à jour : message, bascule, nouveautés, identité conservée');

// Avis en trois niveaux, puis recos par goût à partir de trois titres aimés.
await A.tapText('Recos', 'nav button'); await A.tapText('Pour toi', '.kinds button'); await A.see('Encore 3 titres aimés');
await A.waitForSelector('.views[open] .rate'); await A.tapText("J'ai adoré", '.to-rate button'); await A.see('Encore 2 titres aimés'); await A.see('Marque des titres vus'); await A.see('Tout est noté');
await A.tapText('Explorer', 'nav button'); await A.waitForSelector('.grid .tile .open'); const more = await A.$$eval('.grid [aria-label^="Vu : "][aria-pressed=false]', (l) => l.slice(0, 7).map((b) => { b.click(); return b.ariaLabel.slice(5); })); assert.equal(more.length, 7); await wait(300);
await A.tapText('Recos', 'nav button'); await A.waitForSelector('.views[open] .rate'); await wait(300);
{
  const queue = () => A.$$eval('.queue li>div>b', (l) => l.map((e) => e.textContent)), rateAt = (i) => A.evaluate((n) => document.querySelectorAll('.queue .rate')[n].lastElementChild.click(), i), box = () => A.$eval('.queue', (e) => e.offsetHeight);
  const were = await queue(), tall = await box(); assert.equal(were.length, 5); assert.ok(await A.$('.queue.more-below'));
  // Image par image : la carte suivante monte sans jamais revenir en arrière.
  const path = A.evaluate(() => new Promise((ok) => { const li = document.querySelectorAll('.queue li')[1], l = [], t = performance.now(); const f = () => { l.push(li.getBoundingClientRect().y); performance.now() - t < 1500 ? requestAnimationFrame(f) : ok(l); }; f(); }));
  await rateAt(0); const ys = await path; assert.ok(ys.every((y, i) => !i || y <= ys[i - 1] + 0.5), 'la liste a sauté'); assert.ok(ys.at(-1) < ys[0] - 50);
  assert.deepEqual((await queue()).slice(0, 4), were.slice(1)); assert.equal((await queue()).length, 5);
  await rateAt(0); await A.see('Parce que tu as');
  // Un avis de plus : les recos restent affichées et à leur place pendant le nouveau calcul.
  const spot = A.evaluate(() => new Promise((ok) => { const l = [], t = performance.now(); const f = () => { l.push(document.querySelector('.recos')?.getBoundingClientRect().y ?? null); performance.now() - t < 1500 ? requestAnimationFrame(f) : ok([...new Set(l)]); }; f(); }));
  await wait(50); const left = (await queue()).length; await rateAt(1); assert.equal((await spot).length, 1, 'les recos ont bougé'); assert.ok(left >= 3);
  const now = await queue(); await A.tapText('Annuler', '.toast button'); await wait(300); assert.equal((await queue()).length, Math.min(5, now.length + 1)); assert.equal(await box(), tall);
  await A.screenshot({ path: '/tmp/s/avis.png' });
}
const ideas = await A.$$eval('.reco h3', (l) => l.map((h) => h.textContent)); assert.ok(ideas.length && !ideas.some((x) => ['Film 5', ...more].includes(x)), 'reco déjà vue');
step('avis à la chaîne : la suivante prend la place, annuler, recos sans saut');

// Une session d'avant 0.7 : ses « oui » rejoignent le duo.
{
  const g = link.slice(-22), st = (v) => ({ stringValue: v }), t = JSON.stringify([{ k: 'm777', ti: 'Ancien', y: 2020, p: null, g: [35] }]);
  const ids = Object.keys((await fetch(`http://127.0.0.1:8085/v1/projects/demo-watchlist/databases/(default)/documents/groups/${g}`).then((r) => r.json())).fields.members.mapValue.fields);
  const r = await fetch(`http://127.0.0.1:8085/v1/projects/demo-watchlist/databases/(default)/documents/groups/${g}/nights?documentId=ancienne`, { method: 'POST', body: JSON.stringify({ fields: { by: st(ids[0]), film: { booleanValue: true }, at: { integerValue: String(Date.now()) }, pick: { nullValue: null }, votes: { mapValue: { fields: Object.fromEntries(ids.map((i) => [i, { mapValue: { fields: { m777: { booleanValue: true } } } }])) } }, who: { arrayValue: { values: ids.map(st) } }, deck: st(t) } }) });
  assert.equal(r.status, 200);
  await A.tapText('Match', 'nav button'); await A.waitForSelector('.mini[aria-label^="Ancien"]'); step('ancienne session : validés conservés');
}
await A.tapText('Groupe et profil'); await A.tapText('Quitter le groupe'); await A.tapText('Rester'); await A.tapText('Quitter le groupe'); await A.tapText('Quitter', '.leave button'); await A.see('invitation'); await A.tapText('invitation'); await A.type('#code', link); await A.tapText('Rejoindre'); await A.see('Bea'); await A.tapText('Ana', '.pick button'); await A.see('On regarde quoi'); assert.ok(await A.$('.top .avatar svg')); step('avatar synchronisé, quitter puis revenir avec le lien');
const base = 'http://127.0.0.1:8085/v1/projects/demo-watchlist/databases/(default)/documents';
assert.equal((await fetch(`${base}/groups`)).status, 403);
assert.equal((await fetch(`${base}/groups/abc`)).status, 403);
assert.equal((await fetch(`${base}/groups/${'z'.repeat(22)}/recos?documentId=x`, { method: 'POST', body: '{"fields":{}}' })).status, 403);
const cg = await fetch(`${base}:runQuery`, { method: 'POST', body: JSON.stringify({ structuredQuery: { from: [{ collectionId: 'libs', allDescendants: true }] } }) }); assert.equal(cg.status, 403);
step('règles : groupes non listables, code invalide refusé');
console.log('erreurs console', A.errors, B.errors.filter((e) => !/ERR_INTERNET|ERR_CONNECTION/.test(e)));
await b.close(); s2.close(); process.exit(0);

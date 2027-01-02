import { launch, serve, phone, wait } from './lib.mjs';
const out = process.argv[2];
const s = await serve({ v: 'dist-demo' }, 4401), b = await launch(), p = await phone(b);
const shot = (n) => out && p.screenshot({ path: `${out}/${n}.png` });
const overflow = async (n) => { const w = await p.evaluate(() => document.documentElement.scrollWidth); if (w > 390) throw new Error(`débordement ${n} ${w}`);
  const v = await p.evaluate(() => [...document.querySelectorAll('.scroll,.rail,.slides')].filter((e) => { e.scrollTop = 50; const y = e.scrollTop; e.scrollTop = 0; return y || e.scrollHeight > e.clientHeight; }).map((e) => e.className)); if (v.length) throw new Error(`rail mobile en hauteur ${n} : ${v}`); };
await p.goto('http://localhost:4401/'); await p.see('On regarde quoi'); await wait(500);
const order = async (want) => { const got = await p.$$eval('main .chips .chip', (l) => l.map((e) => e.getAttribute('aria-label').trim()).join()); if (got !== want) throw new Error(`ordre des filtres : ${got}`); };
await order('Trier,Genre,Plateforme,Année'); await shot('1-accueil'); await overflow('accueil');
await p.evaluate(() => scrollTo(0, 720)); await p.tapText('Vu : Get Out'); await wait(200); await shot('2-mur'); await p.tapText('Voir plus'); await wait(200);
await p.tapText('Genre'); await wait(300); await shot('3-filtre'); await p.tapText('Comédie', '.panel button'); await wait(300); if (await p.$('.panel')) throw new Error('filtre resté ouvert');
await p.tapText('Séries', '.kinds button'); await wait(300); await p.tapText('Au cinéma', '.kinds button'); await p.see('Bientôt'); await p.evaluate(() => scrollTo(0, 0)); await wait(200); await shot('4-cinema'); await overflow('cinéma');
await p.type('#recherche', 'inception'); await wait(700); await p.tapText('Inception', 'main .open'); await p.see('Damien Ferrette'); await wait(300); await shot('5-fiche');
await p.tapText('Christopher Nolan', '.first .name-link'); await wait(300); await shot('17-personne'); await overflow('personne'); await p.goBack(); await wait(200);
const onTitle = async (n) => { if (!(await p.$('.film'))) throw new Error(`fiche perdue : ${n}`); };
await p.tapText('Explorer : Aventure', '.tags button'); await wait(400); await shot('6-genre'); if (await p.$('.slides')) throw new Error('nouveautés affichées depuis un genre'); await overflow('genre');
if (await p.$('.film')) throw new Error('Explorer caché par la fiche');
if (!(await p.$('.chip[aria-label="Genre Aventure"][aria-pressed=true]')) || (await p.$('.chip[aria-label^="Année"][aria-pressed=true]'))) throw new Error('filtre genre');
await p.tapText('Genre', '.chip'); await wait(200); await p.goBack(); await wait(200); // un écran ouvert par-dessus se referme seul
await p.goBack(); await wait(400); await onTitle('retour Android');
await p.tapText('Explorer : Aventure', '.tags button'); await wait(300); await p.tapText('Retour à Inception', '.from-title'); await wait(400); await onTitle('retour écran');
const at = () => p.$eval('.mine .head', (e) => Math.round(e.getBoundingClientRect().y)), y0 = await at();
await p.evaluate(() => document.querySelector('.acts button').click()); await p.waitForSelector('.mine .rate'); await shot('6-avis'); await p.evaluate(() => [...document.querySelectorAll('.rate button')][2].click()); await wait(200); await shot('6-coche');
if ((await at()) !== y0) throw new Error("l'avis a bougé"); await p.evaluate(() => document.querySelector('.mine .head').click()); await wait(200); if (await p.$('.mine .rate') || !(await p.$('.head .verdict')) || (await at()) !== y0) throw new Error('avis replié'); await shot('6-replie'); await p.evaluate(() => { document.querySelector('.title').scrollTop = 780; }); await wait(200); await shot('6-fiche-bas');
await p.tapText('Recommander'); await p.tapText('Jade', '.pick button'); await wait(200); await shot('7-reco'); await p.tapText('Envoyer'); await p.see('Envoyé'); await p.tapText('Terminé');
await p.goBack(); await p.goBack(); await wait(200);
await p.tapText('Recos', 'nav button'); await wait(300); if (!(await p.$eval('.kinds [aria-pressed=true]', (e) => /^Reçues\s*1$/.test(e.textContent)))) throw new Error('reco non lue pas mise en avant'); await shot('8-recos');
await p.tapText('Pour toi', '.kinds button'); await p.see('Parce que tu as'); await wait(200); await shot('19-reco-app'); await overflow('reco app');
{ const seen = await p.$$eval('.reco h3', (l) => l.map((h) => h.textContent)); if (seen.includes('Inception') || seen.includes('Intouchables')) throw new Error('titre déjà vu recommandé'); }
await p.tapText('Reçues', '.kinds button'); await wait(150);
const n = (await p.$$('.reco')).length; await p.tapText('Supprimer la reco', '.drop'); await wait(200); if ((await p.$$('.reco')).length !== n - 1 || (await p.$('.film'))) throw new Error('reco non supprimée'); await p.tapText('Annuler', '.toast button'); await wait(200); if ((await p.$$('.reco')).length !== n) throw new Error('reco non rétablie'); await overflow('recos');
await p.tapText('Biblio', 'nav button'); await wait(300); await order('Trier,Genre,Plateforme,Année,De qui,Type'); await shot('9-biblio'); await p.tapText('Vu', '.kinds button'); await wait(200); await overflow('biblio'); if (!(await p.$('[aria-label^="Get Out"]'))) throw new Error('marquage rapide perdu');
await p.tapText('À voir', '.kinds button'); await p.tapText('Plateforme'); await p.tapText('Prime Video', '.panel button'); await wait(400); if ((await p.$$('main .tile')).length !== 1) throw new Error('filtre plateforme');
await p.tapText('À voir :', '.marks button'); await p.see('Aucun résultat'); await p.tapText('Annuler', '.toast button'); await wait(300); if ((await p.$$('main .tile')).length !== 1) throw new Error('annulation perdue'); await shot('9-biblio-filtre');
await p.tapText('Match', 'nav button'); await p.see('1 nouveau'); await wait(200); await shot('10-match'); await overflow('match'); await p.tapText('Swiper avec Camille'); await p.waitForSelector('.card h2'); await wait(400); await shot('11-carte'); await overflow('carte');
await p.click('.votes .no'); await wait(200); await p.click('.votes .undo'); await wait(200);
for (let i = 0; i < 40 && !(await p.$('.match')); i++) { if (await p.$('.votes .yes:not(:disabled)')) await p.click('.votes .yes'); await wait(300); }
await p.see('un match'); await wait(300); await shot('12-match'); await p.tapText('Voir les'); await wait(300); await shot('13-matchs');
await p.tapText('Tirer au sort'); await p.see('Ce sera'); await p.tapText('Tous les matchs'); await wait(150);
await p.goBack(); await wait(200); await p.tapText('Groupe et profil'); await wait(300); await p.tapText('Changer', '.face'); await p.tapText('Chat', '.ava button'); await wait(200); await shot('14-profil'); await p.evaluate(() => { document.querySelector('.sheet').scrollTop = 900; }); await wait(150); await shot('15-profil-bas'); await overflow('profil');
if (await p.$('.abos .chip') || (await p.$$('.have .logo')).length !== 2) throw new Error('abos repliés'); await p.tapText('Mes abos', '.abos h2 button'); await p.see('Disney+'); await wait(150); await shot('16-abos'); await p.tapText('Mes abos', '.abos h2 button');
await p.tapText('Changer le nom du groupe'); await wait(300); await shot('20-groupe'); await overflow('groupe'); await p.keyboard.type('Canapé club'); await p.keyboard.press('Enter'); await p.see('Canapé club');
// La barre du bas efface le chemin de retour ; un genre de série ouvre l'onglet Séries.
await p.goBack(); await wait(200); await p.tapText('Explorer', 'nav button'); await p.type('#recherche', 'bryan'); await wait(700); await shot('18-loupe'); await overflow('recherche'); await p.tapText('Effacer la recherche'); await p.waitForSelector('.kinds'); await p.type('#recherche', 'bryan'); await p.waitForSelector('.people-row'); await p.goBack(); await p.waitForSelector('.kinds'); if (await p.$eval('#recherche', (e) => e.value)) throw new Error('recherche restée après retour'); await p.type('#recherche', 'bryan'); await wait(700); await p.tapText('Bryan Cranston', '.people-row button'); await p.waitForSelector('.who'); await p.goBack(); await wait(200); await p.evaluate(() => { document.querySelector('#recherche').select(); }); await p.type('#recherche', 'breaking'); await wait(700); await p.tapText('Breaking Bad', 'main .open'); await p.tapText('Explorer : Drame', '.tags button'); await wait(400);
if (!(await p.$eval('.kinds [aria-pressed=true]', (e) => e.textContent.includes('Séries')))) throw new Error('mauvais onglet');
await p.tapText('Explorer', 'nav button'); await wait(300); await p.see('On regarde quoi'); await p.waitForSelector('.slides'); if (await p.evaluate(() => history.state?.i)) throw new Error('historique non vidé');
console.log('démo ok, erreurs :', p.errors);
await b.close(); s.close();

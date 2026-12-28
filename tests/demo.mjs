import { launch, serve, phone, wait } from './lib.mjs';
const out = process.argv[2];
const s = await serve({ v: 'dist-demo' }, 4401), b = await launch(), p = await phone(b);
const shot = (n) => out && p.screenshot({ path: `${out}/${n}.png` });
const overflow = async (n) => { const w = await p.evaluate(() => document.documentElement.scrollWidth); if (w > 390) throw new Error(`débordement ${n} ${w}`);
  const v = await p.evaluate(() => [...document.querySelectorAll('.scroll,.rail,.slides')].filter((e) => { e.scrollTop = 50; const y = e.scrollTop; e.scrollTop = 0; return y || e.scrollHeight > e.clientHeight; }).map((e) => e.className)); if (v.length) throw new Error(`rail mobile en hauteur ${n} : ${v}`); };
await p.goto('http://localhost:4401/'); await p.see('On regarde quoi'); await wait(500); await shot('1-accueil'); await overflow('accueil');
await p.evaluate(() => scrollTo(0, 720)); await p.tapText('Vu : Get Out'); await wait(200); await shot('2-mur'); await p.tapText('Voir plus'); await wait(200);
await p.tapText('Genre'); await wait(300); await shot('3-filtre'); await p.tapText('Comédie', '.panel button'); await wait(300); if (await p.$('.panel')) throw new Error('filtre resté ouvert');
await p.tapText('Séries', '.kinds button'); await wait(300); await p.tapText('Au cinéma', '.kinds button'); await p.see('Bientôt'); await p.evaluate(() => scrollTo(0, 0)); await wait(200); await shot('4-cinema'); await overflow('cinéma');
await p.tapText('Chercher'); await p.type('#recherche', 'inception'); await wait(700); await p.tapText('Inception', '.screen .open'); await p.see('Damien Ferrette'); await wait(300); await shot('5-fiche');
await p.tapText('Vu', '.acts button'); await p.tapText('4 sur 5'); await p.evaluate(() => { document.querySelector('.title').scrollTop = 780; }); await wait(200); await shot('6-fiche-bas');
await p.tapText('Recommander'); await p.tapText('Jade', '.pick button'); await wait(200); await shot('7-reco'); await p.tapText('Envoyer'); await p.see('Envoyé'); await p.tapText('Terminé');
await p.goBack(); await p.goBack(); await wait(200);
await p.tapText('Recos', 'nav button'); await wait(300); await shot('8-recos'); await overflow('recos');
await p.tapText('Biblio', 'nav button'); await wait(300); await shot('9-biblio'); await overflow('biblio'); if (!(await p.$('[aria-label^="Get Out"]'))) throw new Error('marquage rapide perdu');
await p.tapText('À voir', '.kinds button'); await p.tapText('Plateforme'); await p.tapText('Prime Video', '.panel button'); await wait(400); if ((await p.$$('main .tile')).length !== 1) throw new Error('filtre plateforme');
await p.tapText('À voir :', '.marks button'); await p.see('Aucun résultat'); await p.tapText('Annuler', '.toast button'); await wait(300); if ((await p.$$('main .tile')).length !== 1) throw new Error('annulation perdue'); await shot('9-biblio-filtre');
await p.tapText('Match', 'nav button'); await p.tapText('Camille', '.duo button'); await wait(200); await shot('10-match'); await overflow('match'); await p.tapText('Lancer'); await wait(500); await shot('11-carte');
for (let i = 0; i < 40; i++) {
  if (await p.$('.match')) break;
  if (await p.$('.votes .yes')) await p.click('.votes .yes'); await wait(350);
}
await p.see('un match'); await wait(300); await shot('12-match'); await p.tapText('On regarde ça'); await p.see('choisi'); await wait(200); await shot('13-choisi');
await p.goBack(); await wait(200); await p.tapText('Groupe et profil'); await wait(300); await p.tapText('Changer'); await p.tapText('Chat', '.ava button'); await wait(200); await shot('14-profil'); await p.evaluate(() => { document.querySelector('.sheet').scrollTop = 900; }); await wait(150); await shot('15-profil-bas'); await overflow('profil');
console.log('démo ok, erreurs :', p.errors);
await b.close(); s.close();

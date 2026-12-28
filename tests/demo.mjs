import { launch, serve, phone, wait } from './lib.mjs';
const out = process.argv[2];
const s = await serve({ v: 'dist-demo' }, 4401), b = await launch(), p = await phone(b);
const shot = (n) => out && p.screenshot({ path: `${out}/${n}.png` });
const overflow = async (n) => { const w = await p.evaluate(() => document.documentElement.scrollWidth); if (w > 390) throw new Error(`débordement ${n} ${w}`); };
await p.goto('http://localhost:4401/'); await p.see('ce soir ?'); await wait(300); await shot('1-soir'); await overflow('soir');
await p.tapText('Explorer'); await p.see('Tendances'); await wait(200); await shot('2-explorer'); await overflow('explorer');
await p.type('#recherche', 'inception'); await wait(600); await p.tapText('Inception'); await p.see('Damien Ferrette'); await wait(300); await shot('3-fiche');
await p.tapText('Vu', '.mine button'); await p.tapText('4 sur 5'); await p.evaluate(() => { document.querySelector('.title').scrollTop = 560; }); await wait(200); await shot('4-fiche-bas');
await p.tapText('Recommander'); await p.tapText('Jade', '.pick button'); await wait(200); await shot('5-reco'); await p.tapText('Envoyer'); await p.see('Reco envoyée'); await p.tapText('Terminé');
await p.goBack(); await wait(200);
await p.tapText('Recos', 'nav button'); await wait(300); await shot('6-recos'); await overflow('recos');
await p.tapText('Biblio'); await p.see('Inception'); await wait(200); await shot('7-biblio'); await overflow('biblio');
await p.tapText('Ce soir', 'nav button'); await p.tapText('Choisir avec'); await wait(500); await shot('8-carte');
for (let i = 0; i < 40; i++) {
  if (await p.$('.match')) break;
  if (await p.$('.votes .yes')) await p.click('.votes .yes'); await wait(350);
}
await p.see('matche'); await wait(300); await shot('9-match'); await p.tapText('On regarde ça'); await p.see('réglé'); await wait(200); await shot('10-regle');
await p.goBack(); await wait(200); await p.tapText('Groupe et profil'); await wait(300); await shot('11-profil');
console.log('démo ok, erreurs :', p.errors);
await b.close(); s.close();

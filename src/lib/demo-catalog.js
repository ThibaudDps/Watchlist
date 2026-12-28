// Catalogue d'exemple pour la démo : aucune requête réseau.
const P = Object.fromEntries([[8, 'Netflix'], [119, 'Prime Video'], [337, 'Disney+'], [381, 'Canal+'], [1899, 'HBO Max'], [350, 'Apple TV+'], [234, 'Arte'], [283, 'Crunchyroll'], [531, 'Paramount+']].map(([id, n]) => [id, { id, n }]));
const G = { 35: 'Comédie', 53: 'Suspense', 28: 'Action', 878: 'Science-fiction', 18: 'Drame', 16: 'Animation', 27: 'Horreur', 10749: 'Romance', 14: 'Fantastique', 10765: 'SF et fantastique', 80: 'Crime', 9648: 'Mystère', 10751: 'Famille', 12: 'Aventure' };
// clé | titre | année | genres | durée ou saisons | création | casting (acteur=rôle) | plateformes | synopsis
const RAW = `m27205|Inception|2010|28,878,12|148|Christopher Nolan|Leonardo DiCaprio=Cobb;Joseph Gordon-Levitt=Arthur;Elliot Page=Ariane;Tom Hardy=Eames;Ken Watanabe=Saito;Marion Cotillard=Mal|8|Un voleur qui s'infiltre dans les rêves pour y dérober des secrets se voit confier la mission inverse : y implanter une idée.
m496243|Parasite|2019|35,53,18|132|Bong Joon-ho|Song Kang-ho=Ki-taek;Lee Sun-kyun=Park Dong-ik;Cho Yeo-jeong=Yeon-kyo;Choi Woo-shik=Ki-woo;Park So-dam=Ki-jung|381|Une famille sans travail s'introduit, un emploi après l'autre, dans le quotidien d'une famille très riche.
m129|Le Voyage de Chihiro|2001|16,10751,14|125|Hayao Miyazaki|Rumi Hiiragi=Chihiro;Miyu Irino=Haku;Mari Natsuki=Yubaba|8|Égarée dans un monde d'esprits, une fillette travaille aux bains publics pour sauver ses parents changés en cochons.
m194|Le Fabuleux Destin d'Amélie Poulain|2001|35,10749|122|Jean-Pierre Jeunet|Audrey Tautou=Amélie;Mathieu Kassovitz=Nino;Rufus=Raphaël Poulain;Dominique Pinon=Joseph||Serveuse à Montmartre, Amélie décide d'arranger en secret la vie des autres, puis doit s'occuper de la sienne.
m546554|À couteaux tirés|2019|35,80,9648|130|Rian Johnson|Daniel Craig=Benoit Blanc;Ana de Armas=Marta;Chris Evans=Ransom;Jamie Lee Curtis=Linda|119|Un célèbre auteur de polars est retrouvé mort après son anniversaire. Toute la famille avait une raison de mentir.
m376867|Moonlight|2016|18|111|Barry Jenkins|Trevante Rhodes=Chiron;Mahershala Ali=Juan;Naomie Harris=Paula;Janelle Monáe=Teresa|234|Trois moments de la vie de Chiron, de l'enfance à l'âge adulte, dans un quartier difficile de Miami.
m329865|Premier Contact|2016|18,878|116|Denis Villeneuve|Amy Adams=Louise Banks;Jeremy Renner=Ian Donnelly;Forest Whitaker=colonel Weber|531|Une linguiste est appelée pour établir le dialogue avec des visiteurs dont personne ne comprend l'intention.
m313369|La La Land|2016|35,18,10749|128|Damien Chazelle|Ryan Gosling=Sebastian;Emma Stone=Mia;John Legend=Keith|119|À Los Angeles, une actrice en devenir et un pianiste de jazz s'aiment pendant que leurs carrières les séparent.
m324857|Spider-Man : New Generation|2018|16,28,12|117|Bob Persichetti, Peter Ramsey, Rodney Rothman|Shameik Moore=Miles Morales;Jake Johnson=Peter B. Parker;Hailee Steinfeld=Gwen Stacy|8|Miles Morales découvre ses pouvoirs, et surtout qu'il n'est pas le seul Spider-Man.
m419430|Get Out|2017|27,53|104|Jordan Peele|Daniel Kaluuya=Chris;Allison Williams=Rose;Catherine Keener=Missy;Bradley Whitford=Dean|8|Chris rencontre les parents de sa petite amie. Leur accueil est chaleureux, un peu trop.
m120467|The Grand Budapest Hotel|2014|35,18|99|Wes Anderson|Ralph Fiennes=M. Gustave;Tony Revolori=Zero;Saoirse Ronan=Agatha;Willem Dafoe=Jopling|337|Un concierge légendaire et son jeune protégé se disputent un tableau, un héritage et leur liberté.
m76341|Mad Max: Fury Road|2015|28,12,878|120|George Miller|Tom Hardy=Max;Charlize Theron=Furiosa;Nicholas Hoult=Nux|1899|Dans le désert, Furiosa s'enfuit avec les captives d'un tyran et entraîne Max dans une course sans répit.
m77338|Intouchables|2011|35,18|112|Olivier Nakache, Éric Toledano|François Cluzet=Philippe;Omar Sy=Driss;Anne Le Ny=Yvonne;Audrey Fleurot=Magalie|8|Devenu tétraplégique, un riche aristocrate engage comme aide à domicile un jeune homme tout juste sorti de prison.
m13|Forrest Gump|1994|35,18,10749|142|Robert Zemeckis|Tom Hanks=Forrest;Robin Wright=Jenny;Gary Sinise=lieutenant Dan|531|Un homme simple traverse trente ans d'histoire américaine sans jamais perdre de vue son amour d'enfance.
t66732|Stranger Things|2016|18,10765,9648|5 saisons|Matt et Ross Duffer|Winona Ryder=Joyce Byers;David Harbour=Jim Hopper;Finn Wolfhard=Mike Wheeler;Gaten Matarazzo=Dustin Henderson|8|Un garçon disparaît. Ses amis, sa mère et le shérif découvrent une fillette aux pouvoirs étranges.
t1396|Breaking Bad|2008|18,80|5 saisons|Vince Gilligan|Bryan Cranston=Walter White;Aaron Paul=Jesse Pinkman;Anna Gunn=Skyler White;Bob Odenkirk=Saul Goodman|8|Atteint d'un cancer, un professeur de chimie se met à fabriquer de la drogue pour mettre sa famille à l'abri.
t95396|Severance|2022|18,9648,10765|2 saisons|Dan Erickson|Adam Scott=Mark;Britt Lower=Helly;Patricia Arquette=Harmony Cobel;John Turturro=Irving|350|Des employés ont séparé leurs souvenirs de bureau de leur vie privée. Mark commence à poser des questions.
t87108|Chernobyl|2019|18|1 saison|Craig Mazin|Jared Harris=Valeri Legassov;Stellan Skarsgård=Boris Chtcherbina;Emily Watson=Ulana Khomyuk|1899|Avril 1986 : le réacteur explose. Des hommes et des femmes tentent d'en limiter les conséquences et d'en dire la vérité.
t67915|Fleabag|2016|35,18|2 saisons|Phoebe Waller-Bridge|Phoebe Waller-Bridge=Fleabag;Sian Clifford=Claire;Olivia Colman=la marraine;Andrew Scott=le prêtre|119|Une Londonienne drôle, en colère et endeuillée prend le public à témoin de ses choix discutables.
t62852|Dix pour cent|2015|35,18|4 saisons|Fanny Herrero|Camille Cottin=Andréa Martel;Thibault de Montalembert=Mathias Barneville;Grégory Montel=Gabriel Sarda;Liliane Rovère=Arlette|8|Les agents d'une agence artistique parisienne jonglent entre les caprices des stars et leurs propres ennuis.|`;
export const ALL = RAW.split('\n').map((l) => {
  const [k, ti, y, g, len, by, cast, prov, ov] = l.split('|');
  const film = k[0] === 'm';
  return {
    k, ti, y: +y, p: null, g: g.split(',').map(Number), genres: g.split(',').map((x) => G[x]), ov,
    min: film ? +len : null, seasons: film ? null : parseInt(len, 10), by: by.split(', '), dirs: by.split(', ').map((n) => ({ i: n, n, p: null })),
    cast: cast.split(';').map((c) => { const [n, r] = c.split('='); return { i: n, n, c: r }; }),
    prov: { link: null, incl: prov ? prov.split(',').map((i) => P[i]) : [], paid: [] },
    parts: film ? [] : Array.from({ length: parseInt(len, 10) }, (_, i) => ({ n: i + 1 })), vote: null, v: null, trailer: null, web: null, imdb: k, wd: k,
  };
});
// Deux fiches détaillées, pour montrer le format complet.
const FULL = {
  m27205: { vote: 8.4, trailer: { url: 'https://www.youtube.com/watch?v=YoHD9XEInc0', fr: false }, out: { first: '2010-07-16', cinema: '2010-07-21' }, team: [['Scénario', ['Christopher Nolan']], ['Musique', ['Hans Zimmer']], ['Image', ['Wally Pfister']], ['Production', ['Legendary Pictures', 'Syncopy']]], countries: ['US', 'GB'], lang: 'en' },
  t66732: { vote: 8.6, trailer: { url: 'https://www.youtube.com/watch?v=b9EkMc79ZSU', fr: false }, out: { first: '2016-07-15' }, status: 'Ended', team: [['Diffuseur', ['Netflix']]], countries: ['US'], lang: 'en', eps: 42, parts: [[8, 2016], [9, 2017], [8, 2019], [9, 2022], [8, 2025]].map(([eps, y], i) => ({ n: i + 1, eps, d: `${y}-01-01` })) },
};
ALL.forEach((t) => Object.assign(t, FULL[t.k], { v: FULL[t.k]?.vote ?? null }));
const by = (k) => ALL.find((t) => t.k === k);
const flat = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export const poster = () => null;
const names = [...new Set(ALL.flatMap((t) => [...t.by, ...t.cast.map((c) => c.n)]))];
export const person = async (n) => {
  const acted = ALL.filter((t) => t.cast.some((c) => c.n === n)), made = ALL.filter((t) => t.by.includes(n));
  return { n, p: null, job: made.length > acted.length ? 'Directing' : 'Acting', acted, made };
};
export const search = async (q) => ({
  titles: ALL.filter((t) => flat(t.ti).includes(flat(q))),
  people: await Promise.all(names.filter((n) => flat(n).includes(flat(q))).slice(0, 8).map(async (n) => ({ i: n, ...(await person(n)) }))),
});
const pickAll = ({ film, genres, platforms, from, to }) => ALL.filter((t) => (t.k[0] === 'm') === film && (!genres?.length || t.g.some((g) => genres.includes(g)))
  && (!platforms?.length || t.prov.incl.some((p) => platforms.some((x) => x.id === p.id))) && (!from || t.y >= +from.slice(0, 4)) && (!to || t.y <= +to.slice(0, 4)));
export const browse = async (o) => ((o.page ?? 1) > 2 ? [] : pickAll(o).sort((a, b) => b.y - a.y).slice(((o.page ?? 1) - 1) * 9, (o.page ?? 1) * 9));
export const fresh = async (o) => pickAll(o).slice(0, 6);
export const cinema = async (page = 1) => (page > 1 ? [] : [7, 5, 10, 11].map((i) => ALL[i]));
export const soon = async () => [6, 8].map((i) => ALL[i]);
export const platforms = async () => Object.values(P);
export const details = async (k) => {
  const t = by(k);
  return { ...t, recs: ALL.filter((o) => o !== t && o.g.some((g) => t.g.includes(g))).slice(0, 6) };
};
const VOICES = {
  m27205: ['Leonardo DiCaprio=Damien Ferrette', 'Joseph Gordon-Levitt=Alexis Victor', 'Elliot Page=Jessica Monceau', 'Tom Hardy=Patrice Baudrier', 'Ken Watanabe=Tōru Tanabe', 'Marion Cotillard=elle-même'],
  t66732: ['Winona Ryder=Claire Guyot', 'David Harbour=Stéphane Pouplard', 'Finn Wolfhard=Marie Facundo', 'Gaten Matarazzo=Kaycie Chase'],
};
export const where = async (k) => by(k).prov;
export const similar = async (k) => ALL.filter((o) => o.k !== k && o.g.some((g) => by(k).g.includes(g)));
export const bare = async () => null;
export const french = async (_, k) => ({
  voices: (VOICES[k] ?? []).map((v) => ({ actor: v.split('=')[0], voice: v.split('=')[1], role: '' })),
  wiki: VOICES[k] ? `https://fr.wikipedia.org/wiki/${k === 'm27205' ? 'Inception' : 'Stranger_Things'}` : null, allocine: null,
});
export const checkKey = async () => true;

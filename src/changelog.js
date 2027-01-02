// À chaque mise en ligne : ajouter une version en haut, avec des lignes courtes et sans jargon.
// La modale de mise à jour affiche toutes les lignes ajoutées depuis la version installée.
export const CHANGELOG = [
  { v: '0.19.1', items: ['Profil : « Mes autres applis » est maintenant en bas, avant les réglages'] },
  { v: '0.19.0', items: ['Ton profil mène à Readlist et Gamelist', 'Propose ton autre groupe aux tiens : ils le rejoignent en un appui, prénom déjà rempli'] },
  { v: '0.18.0', items: ['6 nouveaux avatars dans le style du logo', 'Ton initiale est en relief, comme la lettre du logo', 'Choisis un fond sombre ou en couleur'] },
  { v: '0.17.0', items: ['Recos : donne tes avis à la chaîne, en haut de « Pour toi »', 'Un titre noté laisse sa place au suivant, avec « Annuler » en cas d\'erreur'] },
  { v: '0.16.0', items: ['Change le nom du groupe dans ton compte : il change pour tout le monde'] },
  { v: '0.15.2', items: ['Le nom est aligné avec le logo'] },
  { v: '0.15.1', items: ['Nouveau logo : une télé avec un W'] },
  { v: '0.15.0', items: ['Nouvelle police, plus affirmée, et espacements réguliers partout', 'L\'affiche touchée s\'agrandit pour devenir la fiche', 'Les icônes et les onglets réagissent quand tu les touches'] },
  { v: '0.14.2', items: ['Biblio : À voir, En cours, Vu, et elle s\'ouvre sur À voir'] },
  { v: '0.14.1', items: ['Le logo est à côté du nom sur tous les onglets', 'Explorer : contour jaune sur la recherche'] },
  { v: '0.14.0', items: ['Explorer : la recherche est directement en haut de la page'] },
  { v: '0.13.1', items: ['Plateformes ajoutées : HBO Max, Paramount+, TF1+, Ciné+ OCS, Shadowz et d\'autres', 'Coche les tiennes dans Mes abos'] },
  { v: '0.13.0', items: ['Recos : onglets Pour toi, Reçues et Envoyées'] },
  { v: '0.12.0', items: ['Fiche : « Mon avis » s\'ouvre sur place, sous Vu et À voir', 'Fiche plus courte : plus de mot ni de date à remplir'] },
  { v: '0.11.0', items: ['Avis plus simples : Pas pour moi, J\'ai aimé, J\'ai adoré', 'Reco app : des idées selon ce que tu as aimé', 'Fiche : rangée « Dans le même goût »', 'Tes anciennes étoiles sont conservées'] },
  { v: '0.10.1', items: ['Toucher un genre sur une fiche mène directement à la liste'] },
  { v: '0.9.0', items: ['Supprime une reco avec la petite croix à droite'] },
  { v: '0.8.1', items: ['Filtres dans un nouvel ordre : trier, genre, plateforme, année'] },
  { v: '0.8.0', items: ['La loupe trouve aussi les acteurs et réalisateurs', 'Touche un nom sur une fiche pour voir sa filmographie', 'Vu et À voir : l\'icône se remplit une fois cochée'] },
  { v: '0.7.0', items: ['Match : une seule session par personne, sans fin', 'Tes matchs s\'affichent sous chaque prénom, les nouveaux en jaune', 'Les films déjà validés sont conservés'] },
  { v: '0.6.0', items: ['Touche un genre sur une fiche pour explorer ce genre', 'Icônes pleines dans la barre du bas', 'Mes abos : liste repliable dans le compte'] },
  { v: '0.5.1', items: ['Les filtres ne sortent plus de leur ligne quand on les fait défiler'] },
  { v: '0.5.0', items: ['Nouveau logo : une télé et un ticket', 'Nouveautés : plateformes, nom et note sur l\'affiche', 'Listes épurées, plateformes en haut à droite', 'Explorer s\'ouvre sur toutes les plateformes', 'Vu et À voir directement dans la biblio, avec Annuler'] },
  { v: '0.4.0', items: ['Logos des plateformes sous les affiches', 'Biblio : mêmes onglets et filtres que dans Explorer', 'Filtre plateforme dans la biblio', 'Cette fenêtre, pour savoir ce qui change'] },
  { v: '0.3.1', items: ['Trailers', 'Boutons aux couleurs des plateformes'] },
  { v: '0.3.0', items: ['Nouvelle fiche', 'Avatars à choisir', 'Compte réorganisé'] },
  { v: '0.2.1', items: ['Interface plus sobre'] },
  { v: '0.2.0', items: ['Nouveautés en accueil', 'Filtres', 'Onglet Match'] },
  { v: '0.1.0', items: ['Première version'] },
];

/** Ce qui a changé depuis une version donnée, du plus récent au plus ancien. */
export function since(log, version) {
  const i = log.findIndex((c) => c.v === version);
  return (i < 0 ? log.slice(0, 1) : log.slice(0, i)).flatMap((c) => c.items).slice(0, 8);
}

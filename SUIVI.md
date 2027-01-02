# Suivi

## État
v0.19.1 en ligne. Explorer, Match, Recos, Biblio, fiche complète, recherche par titre ou personne.

## Décisions
- Trois applis reliées, jamais fusionnées (Thibaud, 2027-01-02, v0.19.0) : bloc « Mes autres applis » en bas du profil, juste avant les réglages (place voulue par Thibaud), `src/views/apps.jsx` et `src/lib/links.js`, les mêmes dans les trois dépôts : reporter toute correction. Ouvrir (déjà dedans), Rejoindre (le groupe y est relié), Découvrir (sinon). Relier est volontaire (`links` du groupe), car tout le groupe voit alors le code. Le prénom, la couleur et le fond passent dans l'adresse, pas l'avatar, propre à chaque appli.
- iPhone : une appli installée ne peut ni savoir où la personne est déjà, ni ouvrir une autre appli installée. Après « Rejoindre », on y lit « Sur ton écran d'accueil ». À vérifier sur de vrais téléphones, Android compris.
- Pas de compte : un prénom et un lien d'invitation, qui vaut mot de passe. Pas de notifications.
- Biblio : À voir, En cours, Vu ; elle s'ouvre sur À voir.
- Recherche : un champ « On regarde quoi ? » en haut d'Explorer, plus de loupe dans l'en-tête. Logo à côté du nom sur tous les onglets, contour jaune permanent sur la recherche.
- Explorer s'ouvre sur toutes les plateformes. Filtres : trier, genre, plateforme, année.
- Match : une session permanente par duo, sans fin. Les « oui » des anciennes sessions sont repris.
- Avis en trois niveaux : pas pour moi, aimé, adoré. Les anciennes étoiles restent enregistrées.
- Recos : Pour toi (selon les goûts, dès 3 titres aimés), Reçues, Envoyées. Une reco non lue ouvre directement Reçues.
- Avis à donner : en haut de « Pour toi », repliables, 5 au plus, hauteur fixe ; un titre noté glisse et laisse la place au suivant, les recos en dessous ne sautent pas (`src/views/review.jsx`, même comportement que Readlist et Gamelist).
- Avatars : 6 dans le style du logo et l'initiale en relief (`src/avatars-serie.js`), fond sombre ou en couleur (champ membre `fond`). Les 12 premiers (`src/avatars.jsx`) restent lisibles, proposés seulement à qui en porte un.
- Nom du groupe : tout membre peut le changer, dans l'écran compte ; il change pour tous.
- Supprimer une reco la masque, rien n'est effacé.

- Style choisi par Thibaud (0.15.0) : police Archivo, titres larges, resserrés au-delà de 20 caractères sur la fiche ; trois écarts seulement, 8 / 16 / 32 ; un geste par icône ; l'affiche touchée devient la fiche. Essayées et écartées : Poppins, Sofia Sans Condensed, Urbanist.
- Logo choisi par Thibaud (2027-01-02), en série : télé W (Watchlist), livre R (Readlist), joystick G (Gamelist). Une seule couleur, celle de l'appli, sur #131318 ; lettre en négatif, Archivo italique 800, largeur 112 ; toujours quelque chose qui dépasse en haut. Écartés : popcorn, manette, Game Boy, cartouche.
- En-tête : le nom s'aligne sur la lettre du logo (corps de l'objet), pas sur ce qui dépasse en haut.

## Contraintes
- Transitions entre écrans (`src/motion.js`) : View Transitions. Sans elles, ou avec « moins d'animations », simple apparition. Un appui pendant le passage (un tiers de seconde) est ignoré.
- Plateformes : TMDB sépare les offres (pub, chaînes Amazon), l'appli les regroupe par nom. La liste proposée est choisie à la main (`OFFERS` dans `src/lib/providers.js`). france.tv est mal couvert par TMDB.
- TMDB ne donne pas la date d'arrivée sur une plateforme : « Nouveautés » = sorti récemment et déjà en streaming.
- Sur iPhone, l'icône installée ne change pas toute seule.

## Pistes abandonnées
- Appui long sur les cartes, notes de la presse, sessions de match limitées dans le temps.
- Recommander en un seul écran avec envoi par message (essayé en 0.10.0) : l'appli ne sait pas si le message est parti.
- Mot pour le groupe et date de visionnage sur la fiche.

## Prochaine étape
Vérifier la fluidité des transitions sur de vrais téléphones, puis juger la qualité des recos « Pour toi ».

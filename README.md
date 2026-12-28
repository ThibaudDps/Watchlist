# Watchlist

Films et séries à partager en petit groupe : fiches, bibliothèque notée, recommandations et match du soir. Web app installable sur Android et iPhone, utilisable hors ligne.

## Mise en route
1. **Firebase** (synchro, offre gratuite Spark) : sur [console.firebase.google.com](https://console.firebase.google.com), créer un projet, puis une base Firestore en mode production dans une région européenne. Coller `firestore.rules` dans l'onglet Règles et publier. Ajouter une application Web et reporter `apiKey`, `projectId` et `appId` dans `src/config.js`.
2. **GitHub Pages** : Settings > Pages > Source : GitHub Actions. Chaque push sur `main` met en ligne.
3. **Dans l'appli** : « Créer le groupe », avec une clé [TMDB](https://www.themoviedb.org/settings/api) et, pour la presse, une clé [OMDb](https://www.omdbapi.com/apikey.aspx). Elles restent dans le groupe, jamais dans ce dépôt.
4. Envoyer le lien d'invitation. Il vaut mot de passe : qui le possède voit et modifie le groupe.

Sans configuration Firebase, l'appli s'ouvre en mode démo.

## Publier une mise à jour
Ajouter une ligne en haut de `src/changelog.js`, puis pousser sur `main`. Les téléphones détectent la nouvelle version à l'ouverture et affichent « Mettre à jour ».

## Sources
| Donnée | Source |
|---|---|
| Fiches, casting, affiches | TMDB |
| Plateformes en France | JustWatch via TMDB |
| IMDb, Rotten Tomatoes, Metacritic | OMDb (1 000 requêtes par jour) |
| Voix françaises, lien AlloCiné | Wikipédia FR et Wikidata |

## Développement
`npm run dev`, `npm test`, `npm run build`. Test à deux téléphones : voir l'en-tête de `tests/e2e.mjs`.

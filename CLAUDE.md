# Watchlist
Petite appli installable (Android, iPhone) pour partager films et séries entre proches. Lire `SUIVI.md` au début, le mettre à jour après chaque changement.

## Technos
Preact, Vite, PWA ; Firestore pour la synchro et le hors ligne ; TMDB pour les fiches ; Wikidata et Wikipédia pour les voix françaises. GitHub Pages pour l'hébergement.

## Commandes
- `npm run dev` : développer. `npm run demo` : version avec données d'exemple, dans `dist-demo`.
- `npm test` : tests unitaires. `node tests/demo.mjs` : parcours de la démo.
- `node tests/e2e.mjs` : deux téléphones, avec l'émulateur Firestore lancé sur le port 8085 et `firestore.rules`.

## Règles
- Publier = ajouter une version en haut de `src/changelog.js` (lignes courtes, sans jargon), puis pousser sur `main`.
- Une mise à jour n'efface jamais les données existantes, et une ancienne version doit pouvoir lire les nouvelles.
- Jamais de clé TMDB ni de code de groupe dans le dépôt : il est public.
- Toute nouvelle fonction de `src/lib/catalog.js` doit exister aussi dans `src/lib/demo-catalog.js`.
- Interface sobre : fond sombre, accent jaune, peu de texte, échelle unique en haut de `src/style.css` (écarts 8 / 16 / 32). Mouvement dans `src/motion.js`. Rien ne bouge sous le doigt.

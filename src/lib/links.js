// Liens entre Watchlist, Readlist et Gamelist : sans écran ni stockage, donc testable. Même fichier dans les trois dépôts.
const APPS = [
  { id: 'watchlist', name: 'Watchlist', what: 'Films et séries', hot: '#f7c843' },
  { id: 'readlist', name: 'Readlist', what: 'Livres, BD et mangas', hot: '#8fc49b' },
  { id: 'gamelist', name: 'Gamelist', what: 'Jeux vidéo', hot: '#a78bea' },
];
export const others = (id) => APPS.filter((a) => a.id !== id);
/** Code du groupe où la personne est entrée dans une autre appli du même téléphone ; rien si elle n'a pas fini d'entrer. */
export const inside = (kept) => (kept?.g && kept.me ? kept.g : null);
/** Fin d'adresse qui ouvre le bon groupe avec le prénom, la couleur et le fond (fond : 'c' = en couleur). Pas l'avatar : chaque appli a les siens. Une version plus ancienne n'y lit que le code. */
export const entry = (code, m) => `#g=${code}&n=${encodeURIComponent(m.name)}&c=${m.color % 6}${m.fond === 'c' ? '&f=c' : ''}`;
/** Ce qu'une autre appli a transmis, ou rien. */
export function guestOf(hash) {
  const q = new URLSearchParams(hash.replace(/^#/, '')), name = q.get('n')?.trim().slice(0, 20), c = +q.get('c');
  return name ? { name, color: Number.isInteger(c) && c >= 0 && c < 6 ? c : 0, ...(q.get('f') === 'c' && { fond: 'c' }) } : null;
}
/** Le membre qui porte déjà ce prénom. */
export const namesake = (name, members) => members.find((m) => m.name.trim().toLowerCase() === name.toLowerCase()) ?? null;

// Avis en trois niveaux et recommandations tirées de ce que la personne a aimé.

/**
 * L'avis reste enregistré sur 5 : les étoiles d'avant 0.11 gardent leur valeur, on les lit seulement autrement.
 * 1-2 = pas pour moi, 3-4 = aimé, 5 = adoré.
 */
export const LEVELS = [
  { lv: 1, r: 1, icon: 'bof', me: 'Pas pour moi', other: "n'a pas aimé" },
  { lv: 2, r: 4, icon: 'pouce', me: "J'ai aimé", other: 'a aimé' },
  { lv: 3, r: 5, icon: 'coeur', me: "J'ai adoré", other: 'a adoré' },
];
export const level = (r) => (!r ? 0 : r <= 2 ? 1 : r <= 4 ? 2 : 3);

export const ENOUGH = 3; // en dessous, on demande des avis plutôt que de recommander au hasard
/** Titres aimés, les adorés puis les plus récents d'abord. */
export const liked = (lib, max = 20) => Object.values(lib).filter((e) => level(e.r) > 1)
  .sort((a, b) => level(b.r) - level(a.r) || (b.d ?? '').localeCompare(a.d ?? '') || b.at - a.at).slice(0, max);

/**
 * seeds : titres aimés ; lists[i] : ce que TMDB rapproche de seeds[i], du plus proche au moins proche.
 * Un titre rapproché de plusieurs favoris remonte ; « adoré » compte double. Renvoie [{ t, why }], why = les favoris en cause.
 */
export function taste(seeds, lists, skip) {
  const all = new Map();
  seeds.forEach((e, i) => (lists[i] ?? []).forEach((t, rank) => {
    if (skip(t.k)) return;
    const pts = (level(e.r) - 1) * (1 - rank / 30), x = all.get(t.k) ?? { t, pts: 0, why: [] };
    x.pts += pts; x.why.push({ e, pts }); all.set(t.k, x);
  }));
  return [...all.values()].sort((a, b) => b.pts - a.pts).map(({ t, why }) => ({ t, why: why.sort((a, b) => b.pts - a.pts).slice(0, 2).map((w) => w.e) }));
}
export const because = (why) => `Parce que tu as ${why.every((e) => level(e.r) === 3) ? 'adoré' : 'aimé'} ${why.map((e) => e.t.ti).join(' et ')}`;

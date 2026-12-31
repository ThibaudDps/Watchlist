// TMDB liste chaque offre à part (« Netflix Standard with Ads », « HBO Max Amazon Channel ») : on ramène tout au nom de la plateforme.
const NAMES = [
  [/^(amazon )?prime video$/i, 'Prime Video'], [/^(hbo )?max$/i, 'HBO Max'], [/^disney (plus|\+)$/i, 'Disney+'],
  [/^apple tv( ?plus|\+)?$/i, 'Apple TV+'], [/^paramount( ?plus|\+)( premium)?$/i, 'Paramount+'], [/^(anime|animation) digital network$/i, 'ADN'],
  [/^cin[eé]\+ ocs$/i, 'Ciné+ OCS'], [/^m6 ?plus$/i, 'M6+'], [/^ina madelen$/i, 'Madelen'], [/^tv5 ?monde ?(plus|\+)$/i, 'TV5MONDE+'],
];
export function cleanName(name) {
  const n = name.trim().replace(/\s+(Amazon|Apple TV\+?)\s+Channels?$/i, '').replace(/\s+(Standard|Basic)?\s*(with Ads|avec pub.*)$/i, '').trim();
  return NAMES.find(([re]) => re.test(n))?.[1] ?? n;
}

export function mergeProviders(list = []) {
  const seen = new Map();
  for (const p of list) {
    const n = cleanName(p.n);
    if (!seen.has(n)) seen.set(n, { ...p, n });
  }
  return [...seen.values()];
}

// Couleur de chaque plateforme + texte lisible dessus (contraste vérifié dans les tests).
// Les marques noires (Canal+, Apple TV) passent en blanc : du noir disparaîtrait sur notre fond.
const DARK = '#17171f', LIGHT = '#ffffff';
export const BRANDS = [
  [/^netflix/i, '#e50914', LIGHT], [/prime video|^amazon/i, '#00a8e1', DARK], [/^disney/i, '#2450e6', LIGHT],
  [/^canal/i, '#ffffff', DARK], [/^apple/i, '#ffffff', DARK], [/^(hbo )?max\b/i, '#6b3df0', LIGHT],
  [/^paramount/i, '#0064ff', LIGHT], [/^crunchyroll/i, '#f47521', DARK], [/^arte/i, '#ff5a2b', DARK],
  [/^(adn|animation digital)/i, '#2ba6ff', DARK], [/^rakuten/i, '#bf0000', LIGHT], [/^mubi/i, '#ffffff', DARK],
];
/**
 * Plateformes proposées en France, dans cet ordre, quand TMDB les connaît. Liste choisie à la main :
 * le classement de TMDB met HBO Max derrière des dizaines de services confidentiels. Ni location, ni vente.
 */
export const OFFERS = ['Netflix', 'Prime Video', 'Disney+', 'Canal+', 'HBO Max', 'Apple TV+', 'Paramount+', 'Crunchyroll', 'ADN', 'Ciné+ OCS', 'Arte', 'TF1+', 'M6+', 'France TV', 'Universal+', 'MUBI', 'Shadowz', 'Sooner', 'LaCinetek', 'Madelen', 'TV5MONDE+', 'SFR Play', 'Molotov TV', 'Hayu', 'Pluto TV', 'Plex'];
/** Un nom regroupe toutes ses offres (ids) ; l'offre directe passe en premier et donne le logo. */
export function platformList(results) {
  const extra = (p) => /channels?$|with ads$/i.test(p.provider_name.trim()), all = new Map();
  for (const p of [...results].sort((a, b) => extra(a) - extra(b))) {
    const n = cleanName(p.provider_name), x = all.get(n);
    if (!x) all.set(n, { id: p.provider_id, ids: [p.provider_id], n, l: p.logo_path });
    else if (!x.ids.includes(p.provider_id)) x.ids.push(p.provider_id);
  }
  return OFFERS.map((n) => all.get(n)).filter(Boolean);
}
export function brandStyle(name) {
  const b = BRANDS.find(([re]) => re.test(name));
  return b ? `background:${b[1]};color:${b[2]}` : '';
}

const SEARCH = {
  Netflix: (q) => `https://www.netflix.com/search?q=${q}`,
  'Prime Video': (q) => `https://www.primevideo.com/search?phrase=${q}`,
};
export const openUrl = (p, title, fallback) => SEARCH[p.n]?.(encodeURIComponent(title)) ?? fallback;

const DAY = 864e5;
const inCinema = (o) => {
  const d = o?.cinema ?? o?.first;
  return Boolean(d) && !o.digital && !('next' in o) && Date.parse(d) > Date.now() - 150 * DAY;
};

/** Où regarder, du plus simple au moins simple pour ces abonnements. */
export function availability(prov, mine = [], out = null) {
  const incl = mergeProviders(prov?.incl);
  const names = new Set(mine.map((p) => cleanName(p.n)));
  const owned = incl.filter((p) => names.has(p.n));
  const paid = mergeProviders(prov?.paid);
  const kind = owned.length ? 'owned' : incl.length ? 'other' : paid.length ? 'paid' : inCinema(out) ? 'cinema' : 'none';
  return { kind, owned, incl, paid };
}
export function availabilityLabel(a) {
  if (a.kind === 'owned') return a.owned[0].n;
  if (a.kind === 'other') return a.incl[0].n;
  if (a.kind === 'paid') return 'Location';
  if (a.kind === 'cinema') return 'Au cinéma';
  return 'À trouver soi-même';
}

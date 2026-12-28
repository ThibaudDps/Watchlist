// Catalogue réel : TMDB (fiches, plateformes via JustWatch), Wikidata + Wikipédia FR (doublage).
import { cached } from './cache.js';
import { norm, parseVoices } from './voices.js';

const H = 3600e3, D = 24 * H;
let keys = {};
export const setKeys = (k) => { keys = k; };

async function json(url, opt) {
  const r = await fetch(url, opt);
  if (!r.ok) throw Object.assign(new Error(`HTTP ${r.status}`), { status: r.status });
  return r.json();
}
export async function tmdb(path, params = {}, key = keys.tmdb) {
  const q = new URLSearchParams({ language: 'fr-FR', ...params });
  const v4 = key?.length > 40; // jeton v4 (long) ou clé v3 (32 caractères) : les deux marchent
  if (!v4) q.set('api_key', key ?? '');
  return json(`https://api.themoviedb.org/3${path}?${q}`, v4 ? { headers: { Authorization: `Bearer ${key}` } } : undefined);
}
export const checkKey = (key) => tmdb('/configuration', {}, key).then(() => true, (e) => { if (e.status === 401) return false; throw e; });

export const poster = (p, w = 342) => (p ? `https://image.tmdb.org/t/p/w${w}${p}` : null);

/** Référence courte d'un titre, celle qu'on stocke et synchronise. */
export function toRef(r, type = r.media_type) {
  const film = type === 'movie';
  return {
    k: (film ? 'm' : 't') + r.id,
    ti: (film ? r.title : r.name) ?? '',
    y: +(((film ? r.release_date : r.first_air_date) ?? '').slice(0, 4)) || null,
    p: r.poster_path ?? null,
    g: r.genre_ids ?? r.genres?.map((g) => g.id) ?? [],
    v: r.vote_count > 10 ? Math.round(r.vote_average * 10) / 10 : null,
  };
}
const refs = (list, type) => list.filter((r) => ['movie', 'tv'].includes(type ?? r.media_type)).map((r) => toRef(r, type ?? r.media_type));

/** Titres et personnes. Les homonymes inconnus (ni photo ni nom exact) sont écartés. */
export async function search(q) {
  const [multi, folk] = await Promise.all(['multi', 'person'].map((w) => tmdb(`/search/${w}`, { query: q, include_adult: false })));
  return {
    titles: refs(multi.results.filter((r) => r.media_type !== 'person')),
    people: folk.results.filter((r) => r.known_for?.length && (r.profile_path || norm(r.name) === norm(q))).slice(0, 8).map((r) => ({ i: r.id, n: r.name, p: r.profile_path ?? null, job: r.known_for_department })),
  };
}
/** Filmographie : à l'écran et derrière la caméra, les plus connus d'abord. Sans les plateaux télé où la personne joue son propre rôle. */
export function credits(r) {
  const list = (all, keep) => {
    const best = new Map(all.filter((c) => !c.adult && keep(c)).map((c) => [c.media_type + c.id, c]));
    return refs([...best.values()].sort((a, b) => (b.vote_count ?? 0) - (a.vote_count ?? 0)));
  };
  const show = (c) => c.media_type === 'tv' && c.genre_ids?.some((g) => [10763, 10764, 10767].includes(g));
  const crew = r.combined_credits.crew, job = (...js) => list(crew, (c) => js.includes(c.job));
  const made = job('Director', 'Creator');
  return {
    n: r.name, p: r.profile_path ?? null, job: r.known_for_department,
    acted: list(r.combined_credits.cast, (c) => !show(c) && !/^(self|himself|herself|lui-même|elle-même)\b/i.test(c.character ?? '')),
    made: made.length ? made : job('Screenplay', 'Writer', 'Executive Producer'),
  };
}
export const person = (i) => cached(`p:${i}`, 7 * D, async () => credits(await tmdb(`/person/${i}`, { append_to_response: 'combined_credits' })));
const STREAM = 'flatrate|free|ads';
const iso = (days = 0) => new Date(Date.now() - days * D).toISOString().slice(0, 10);

/**
 * Titres visibles en streaming en France, jamais ceux qui ne sont qu'en salle.
 * TMDB ne donne pas la date d'arrivée sur une plateforme : « récent » veut dire sorti récemment et déjà disponible.
 */
export async function browse({ film, genres, platforms, from, to, sort = 'recent', page = 1 }) {
  const day = film ? 'primary_release_date' : 'first_air_date';
  const p = {
    watch_region: 'FR', with_watch_monetization_types: STREAM, page, include_adult: false,
    sort_by: { recent: `${day}.desc`, popular: 'popularity.desc', best: 'vote_average.desc' }[sort],
    'vote_count.gte': { recent: 15, popular: 30, best: 400 }[sort],
    [`${day}.lte`]: to && to < iso() ? to : iso(),
  };
  if (from) p[`${day}.gte`] = from;
  if (genres?.length) p.with_genres = genres.join('|');
  if (platforms?.length) p.with_watch_providers = platforms.map((x) => x.id).join('|');
  return refs((await tmdb(`/discover/${film ? 'movie' : 'tv'}`, p)).results, film ? 'movie' : 'tv');
}
/** À la une : films sortis depuis moins de 15 mois, séries avec un épisode récent. */
export const fresh = ({ film, genres, platforms }) => cached(`fresh:${film}:${genres ?? ''}:${platforms?.map((p) => p.id) ?? ''}`, 6 * H, async () => {
  const p = { watch_region: 'FR', with_watch_monetization_types: STREAM, sort_by: 'popularity.desc', 'vote_count.gte': 10, include_adult: false };
  Object.assign(p, film ? { 'primary_release_date.gte': iso(450), 'primary_release_date.lte': iso() } : { 'air_date.gte': iso(90), 'air_date.lte': iso() });
  if (genres?.length) p.with_genres = genres.join('|');
  if (platforms?.length) p.with_watch_providers = platforms.map((x) => x.id).join('|');
  return refs((await tmdb(`/discover/${film ? 'movie' : 'tv'}`, p)).results, film ? 'movie' : 'tv').slice(0, 10);
});
export const cinema = (page = 1) => cached(`cine:${page}`, 6 * H, async () => refs((await tmdb('/movie/now_playing', { region: 'FR', page })).results, 'movie'));
export const soon = () => cached('soon', 6 * H, async () => refs((await tmdb('/movie/upcoming', { region: 'FR' })).results.filter((r) => r.release_date > iso()), 'movie'));

export const platforms = () => cached('platforms', 7 * D, async () => {
  const { results } = await tmdb('/watch/providers/movie', { watch_region: 'FR' });
  return results
    .sort((a, b) => (a.display_priorities?.FR ?? 999) - (b.display_priorities?.FR ?? 999))
    .filter((p) => !/channel|with ads/i.test(p.provider_name))
    .slice(0, 24)
    .map((p) => ({ id: p.provider_id, n: p.provider_name.replace(/^Amazon Prime Video$/, 'Prime Video'), l: p.logo_path }));
});

/** Plateformes d'un titre seulement (requête légère, pour les logos sous les affiches). */
export const where = (k) => cached(`w:${k}`, D, async () => {
  const fr = (await tmdb(`/${k[0] === 'm' ? 'movie' : 'tv'}/${k.slice(1)}/watch/providers`)).results?.FR ?? {};
  const of = (...names) => names.flatMap((n) => fr[n] ?? []).map((p) => ({ id: p.provider_id, n: p.provider_name, l: p.logo_path }));
  return { incl: of('flatrate', 'free', 'ads'), paid: of('rent', 'buy').slice(0, 1) };
});

/** Affiche sans texte, pour les cartes où le titre est posé par-dessus. */
export const bare = (k) => cached(`a:${k}`, 30 * D, async () => (await tmdb(`/${k[0] === 'm' ? 'movie' : 'tv'}/${k.slice(1)}/images`, { include_image_language: 'null' })).posters?.[0]?.file_path ?? null);

const HOSTS = { YouTube: 'https://www.youtube.com/watch?v=', Vimeo: 'https://vimeo.com/' };
/** La bande-annonce française d'abord, sinon la version d'origine, sinon un teaser. */
export function pickTrailer(vids) {
  const score = (v) => (v.type === 'Trailer' ? 4 : 0) + (v.iso_639_1 === 'fr' ? 2 : 0) + (v.official ? 1 : 0);
  const v = vids.filter((x) => HOSTS[x.site] && ['Trailer', 'Teaser'].includes(x.type)).sort((a, b) => score(b) - score(a))[0];
  return v ? { url: HOSTS[v.site] + encodeURIComponent(v.key), fr: v.iso_639_1 === 'fr' } : null;
}

export const details = (k) => cached(`d5:${k}`, D, async () => {
  const film = k[0] === 'm', id = k.slice(1), path = `/${film ? 'movie' : 'tv'}/${id}`;
  const credits = film ? 'credits' : 'aggregate_credits';
  const r = await tmdb(path, {
    append_to_response: `${credits},external_ids,watch/providers,videos,recommendations,images,${film ? 'release_dates' : 'content_ratings'}`,
    include_video_language: 'fr,en',
    include_image_language: 'null', // images sans texte : le titre est posé par-dessus
  });
  if (!r.overview) r.overview = (await tmdb(path, { language: 'en-US' }).catch(() => ({}))).overview ?? '';
  const fr = r['watch/providers']?.results?.FR ?? {};
  const prov = (...names) => names.flatMap((n) => fr[n] ?? []).map((p) => ({ id: p.provider_id, n: p.provider_name, l: p.logo_path }));
  const crew = r[credits].crew ?? [];
  const jobs = (...js) => [...new Set(crew.filter((c) => js.includes(c.job) || c.jobs?.some((j) => js.includes(j.job))).map((c) => c.name))].slice(0, 4);
  // Sorties françaises : 2-3 = cinéma, 4 = numérique, 5 = physique, 6 = télévision.
  const out = r.release_dates?.results?.find((x) => x.iso_3166_1 === 'FR')?.release_dates ?? [];
  const dateOf = (...types) => out.filter((x) => types.includes(x.type)).map((x) => x.release_date.slice(0, 10)).sort()[0] ?? null;
  const vids = r.videos?.results ?? [];
  const trailer = pickTrailer(vids);
  return {
    ...toRef(r, film ? 'movie' : 'tv'),
    orig: film ? r.original_title : r.original_name,
    art: r.images?.posters?.[0]?.file_path ?? null,
    bg: r.backdrop_path,
    genres: r.genres.map((g) => g.name),
    ov: r.overview,
    min: film ? r.runtime : r.episode_run_time?.[0] ?? null,
    seasons: r.number_of_seasons ?? null,
    ended: ['Ended', 'Canceled'].includes(r.status),
    by: film ? r.credits.crew.filter((c) => c.job === 'Director').map((c) => c.name) : r.created_by.map((c) => c.name),
    dirs: (film ? r.credits.crew.filter((c) => c.job === 'Director') : r.created_by).map((c) => ({ i: c.id, n: c.name, p: c.profile_path ?? null })),
    team: [
      ['Scénario', jobs('Screenplay', 'Writer', 'Story')], ["D'après l'œuvre de", jobs('Novel', 'Comic Book', 'Characters', 'Book')],
      ['Musique', jobs('Original Music Composer')], ['Image', jobs('Director of Photography')],
      ['Production', (r.production_companies ?? []).slice(0, 4).map((c) => c.name)], ['Diffuseur', (r.networks ?? []).map((n) => n.name)],
    ].filter(([, l]) => l.length),
    tag: r.tagline || null,
    out: film ? { first: r.release_date || null, cinema: dateOf(2, 3), digital: dateOf(4), physical: dateOf(5) } : { first: r.first_air_date || null, last: r.last_air_date || null, next: r.next_episode_to_air ? { d: r.next_episode_to_air.air_date, s: r.next_episode_to_air.season_number, e: r.next_episode_to_air.episode_number } : null },
    status: r.status ?? null,
    lang: r.original_language ?? null,
    countries: (r.production_countries ?? []).map((c) => c.iso_3166_1),
    age: (film ? out.find((x) => x.certification)?.certification : r.content_ratings?.results?.find((x) => x.iso_3166_1 === 'FR')?.rating) || null,
    saga: r.belongs_to_collection ? { id: r.belongs_to_collection.id, n: r.belongs_to_collection.name } : null,
    parts: (r.seasons ?? []).filter((x) => x.season_number > 0).map((x) => ({ n: x.season_number, eps: x.episode_count, d: x.air_date, ov: x.overview })),
    eps: r.number_of_episodes ?? null,
    cast: r[credits].cast.slice(0, 40).map((c) => ({ i: c.id, n: c.name, c: c.character ?? c.roles?.[0]?.character ?? '', p: c.profile_path })),
    vote: r.vote_count > 10 ? Math.round(r.vote_average * 10) / 10 : null,
    prov: { link: fr.link ?? null, incl: prov('flatrate', 'free', 'ads'), paid: prov('rent', 'buy') },
    trailer,
    imdb: r.external_ids?.imdb_id ?? null,
    wd: r.external_ids?.wikidata_id ?? null,
    web: r.homepage || null,
    recs: refs(r.recommendations?.results ?? [], film ? 'movie' : 'tv').slice(0, 10),
  };
});

/** Titres que TMDB rapproche de celui-ci, assez vus pour avoir une note fiable. */
export const similar = (k) => cached(`r:${k}`, 7 * D, async () => refs((await tmdb(`/${k[0] === 'm' ? 'movie' : 'tv'}/${k.slice(1)}/recommendations`)).results, k[0] === 'm' ? 'movie' : 'tv').filter((t) => t.v));

/** Les autres films de la même saga, dans l'ordre de sortie. */
export const saga = (id) => cached(`s:${id}`, 7 * D, async () => refs((await tmdb(`/collection/${id}`)).parts, 'movie').sort((a, b) => (a.y ?? 9999) - (b.y ?? 9999)));

const wiki = (host, params) => json(`https://${host}/w/api.php?${new URLSearchParams({ format: 'json', formatversion: 2, origin: '*', ...params })}`);

/** Voix françaises + liens AlloCiné et Wikipédia, à partir de l'identifiant Wikidata donné par TMDB. */
export const french = (k, wd) => (!wd ? Promise.resolve({ voices: [] }) : cached(`f:${wd}`, 30 * D, async () => {
  const e = (await wiki('www.wikidata.org', { action: 'wbgetentities', ids: wd, props: 'claims|sitelinks', sitefilter: 'frwiki' })).entities[wd];
  const claim = (p) => e.claims?.[p]?.[0]?.mainsnak?.datavalue?.value;
  const film = k[0] === 'm', ac = claim(film ? 'P1265' : 'P1267');
  const out = {
    allocine: ac ? `https://www.allocine.fr/${film ? 'film/fichefilm_gen_cfilm' : 'series/ficheserie_gen_cserie'}=${ac}.html` : null,
    wiki: null, voices: [],
  };
  const page = e.sitelinks?.frwiki?.title;
  if (!page) return out;
  out.wiki = `https://fr.wikipedia.org/wiki/${encodeURIComponent(page.replace(/ /g, '_'))}`;
  const { parse } = await wiki('fr.wikipedia.org', { action: 'parse', page, prop: 'sections', redirects: 1 });
  const wanted = parse.sections.filter((s) => /distribution|doublage|voix fran/i.test(s.line));
  const top = wanted.filter((s) => !wanted.some((o) => o !== s && s.number.startsWith(`${o.number}.`))).slice(0, 2);
  for (const s of top) {
    const r = await wiki('fr.wikipedia.org', { action: 'parse', page, prop: 'text', section: s.index, redirects: 1 });
    out.voices.push(...parseVoices(r.parse.text));
  }
  return out;
}));

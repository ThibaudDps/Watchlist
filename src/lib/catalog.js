// Catalogue réel : TMDB (fiches, plateformes via JustWatch), OMDb (presse), Wikidata + Wikipédia FR (doublage).
import { cached } from './cache.js';
import { parseVoices } from './voices.js';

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
  };
}
const refs = (list, type) => list.filter((r) => ['movie', 'tv'].includes(type ?? r.media_type)).map((r) => toRef(r, type ?? r.media_type));

export const search = async (q) => refs((await tmdb('/search/multi', { query: q, include_adult: false })).results);
export const trending = () => cached('trend', 6 * H, async () => refs((await tmdb('/trending/all/week')).results));

export async function discover({ film, genres, platforms, page = 1 }) {
  const type = film ? 'movie' : 'tv';
  const p = { watch_region: 'FR', sort_by: 'popularity.desc', 'vote_count.gte': 150, 'vote_average.gte': 6, page };
  if (genres?.length) p.with_genres = genres.join('|');
  if (platforms?.length) Object.assign(p, { with_watch_providers: platforms.map((x) => x.id).join('|'), with_watch_monetization_types: 'flatrate|free|ads' });
  return refs((await tmdb(`/discover/${type}`, p)).results, type);
}

export const platforms = () => cached('platforms', 7 * D, async () => {
  const { results } = await tmdb('/watch/providers/movie', { watch_region: 'FR' });
  return results
    .sort((a, b) => (a.display_priorities?.FR ?? 999) - (b.display_priorities?.FR ?? 999))
    .filter((p) => !/channel|with ads/i.test(p.provider_name))
    .slice(0, 24)
    .map((p) => ({ id: p.provider_id, n: p.provider_name.replace(/^Amazon Prime Video$/, 'Prime Video'), l: p.logo_path }));
});

export const details = (k) => cached(`d:${k}`, D, async () => {
  const film = k[0] === 'm', id = k.slice(1), path = `/${film ? 'movie' : 'tv'}/${id}`;
  const credits = film ? 'credits' : 'aggregate_credits';
  const r = await tmdb(path, {
    append_to_response: `${credits},external_ids,watch/providers,videos,recommendations`,
    include_video_language: 'fr,en',
  });
  if (!r.overview) r.overview = (await tmdb(path, { language: 'en-US' }).catch(() => ({}))).overview ?? '';
  const fr = r['watch/providers']?.results?.FR ?? {};
  const prov = (...names) => names.flatMap((n) => fr[n] ?? []).map((p) => ({ id: p.provider_id, n: p.provider_name, l: p.logo_path }));
  const vids = r.videos?.results?.filter((v) => v.site === 'YouTube') ?? [];
  const trailer = vids.find((v) => v.type === 'Trailer' && v.iso_639_1 === 'fr') ?? vids.find((v) => v.type === 'Trailer') ?? vids[0];
  return {
    ...toRef(r, film ? 'movie' : 'tv'),
    orig: film ? r.original_title : r.original_name,
    bg: r.backdrop_path,
    genres: r.genres.map((g) => g.name),
    ov: r.overview,
    min: film ? r.runtime : r.episode_run_time?.[0] ?? null,
    seasons: r.number_of_seasons ?? null,
    ended: ['Ended', 'Canceled'].includes(r.status),
    by: film ? r.credits.crew.filter((c) => c.job === 'Director').map((c) => c.name) : r.created_by.map((c) => c.name),
    cast: r[credits].cast.slice(0, 14).map((c) => ({ n: c.name, c: c.character ?? c.roles?.[0]?.character ?? '', p: c.profile_path })),
    vote: r.vote_count > 10 ? Math.round(r.vote_average * 10) / 10 : null,
    prov: { link: fr.link ?? null, incl: prov('flatrate', 'free', 'ads'), paid: prov('rent', 'buy') },
    trailer: trailer ? `https://www.youtube.com/watch?v=${trailer.key}` : null,
    imdb: r.external_ids?.imdb_id ?? null,
    wd: r.external_ids?.wikidata_id ?? null,
    web: r.homepage || null,
    recs: refs(r.recommendations?.results ?? [], film ? 'movie' : 'tv').slice(0, 10),
  };
});

export const press = (imdb) => (!imdb || !keys.omdb ? Promise.resolve([]) : cached(`p:${imdb}`, 7 * D, async () => {
  const r = await json(`https://www.omdbapi.com/?i=${imdb}&apikey=${encodeURIComponent(keys.omdb)}`);
  return parsePress(r);
}));
export function parsePress(r) {
  const names = { 'Internet Movie Database': ['IMDb', 'public'], 'Rotten Tomatoes': ['Rotten Tomatoes', 'presse'], Metacritic: ['Metacritic', 'presse'] };
  return (r.Ratings ?? []).filter((x) => names[x.Source]).map((x) => ({ n: names[x.Source][0], who: names[x.Source][1], v: x.Value }));
}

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

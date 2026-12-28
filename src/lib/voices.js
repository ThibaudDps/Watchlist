// Lit les voix françaises dans le HTML d'une section « Distribution » de Wikipédia FR.
// Il n'existe pas d'API gratuite du doublage : c'est la source ouverte la plus complète.
export const norm = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const clean = (s) => s.replace(/\[[^\]]*\]/g, '').replace(/[\s\u00a0\u202f]+/g, ' ').trim();
const VF_HEAD = /voix fran[cç]aises?|version fran[cç]aise|doublage fran[cç]ais|^vf$/i;

export function parseLine(line) {
  const m = clean(line).match(/^(.+?)\s*\(\s*(?:V\.?\s?F\.?|voix fran[cç]aises?|doublage)(?:\s*(?:et|\/|,)[^:]*)?\s*:\s*([^;)(]+)[^)]*\)*\s*:?\s*(.*)$/i);
  if (!m) return null;
  return { actor: m[1].replace(/\s*\(.*$/, '').trim(), voice: m[2].trim().replace(/,$/, ''), role: m[3].split(/[,;(]/)[0].trim() };
}

const CREDIT = /soci[eé]t[eé]|studio|direction|adaptation|enregistrement|mixage|source/i;

/** Tableau en grille régulière : les cellules fusionnées sont recopiées, les colonnes restent alignées. */
function grid(table) {
  const out = [];
  [...table.rows].forEach((tr, y) => {
    const row = (out[y] ??= []);
    let x = 0;
    for (const cell of tr.cells) {
      while (row[x] !== undefined) x++;
      const text = clean(cell.textContent);
      for (let dy = 0; dy < Math.min(cell.rowSpan || 1, table.rows.length - y); dy++) for (let dx = 0; dx < cell.colSpan; dx++) (out[y + dy] ??= [])[x + dx] = text;
      x += cell.colSpan;
    }
  });
  return out;
}

/** Le personnage TMDB (« Chihiro (voice) ») et celui de Wikipédia (« Chihiro Ogino / Sen ») sont-ils le même ? */
export function sameRole(a, b) {
  const parts = (s) => (s ?? '').replace(/\([^)]*\)/g, '').split('/').map(norm).filter((x) => x.length > 2);
  return parts(a).some((x) => parts(b).some((y) => ` ${x} `.startsWith(` ${y} `) || ` ${y} `.startsWith(` ${x} `)));
}

export function parseVoices(html) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  doc.querySelectorAll('sup.reference, style, .mw-editsection').forEach((n) => n.remove());
  const out = [];
  const add = (v) => v && v.voice && v.voice.length < 80 && out.push(v);

  for (const table of doc.querySelectorAll('table')) {
    const [heads, ...rows] = grid(table);
    if (!heads) continue;
    const iv = heads.findIndex((h) => VF_HEAD.test(h)), ia = heads.findIndex((h) => /act(eur|rice)|interpr/i.test(h)), ir = heads.findIndex((h) => /personnage|r[oô]le/i.test(h));
    if (iv < 0) continue;
    for (const c of rows) {
      const voice = (c[iv] ?? '').replace(/\s*\(.*$/, '');
      if (voice.length > 2 && voice !== c[ia] && !VF_HEAD.test(voice)) add({ actor: c[ia] ?? '', voice, role: (c[ir] ?? '').split(/[,;(]/)[0].trim() });
    }
  }
  let inVf = false;
  for (const el of doc.querySelectorAll('h2, h3, h4, dt, li')) {
    if (/^(H\d|DT)$/.test(el.tagName)) { inVf = VF_HEAD.test(clean(el.textContent)); continue; }
    if (el.closest('table')) continue;
    const own = [...el.childNodes].filter((n) => !/^(UL|OL)$/.test(n.nodeName)).map((n) => n.textContent).join('');
    const v = parseLine(own);
    if (v) add(v);
    else if (inVf) {
      const [voice, ...role] = clean(own).split(/\s:\s/);
      if (role.length && !CREDIT.test(voice)) add({ actor: '', voice: voice.replace(/\s*\(.*$/, ''), role: role.join(' : ').split(/[,;(]/)[0].trim() });
    }
  }
  return out;
}

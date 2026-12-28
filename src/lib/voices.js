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

export function parseVoices(html) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  doc.querySelectorAll('sup, style, .mw-editsection').forEach((n) => n.remove());
  const out = [];
  const add = (v) => v && v.voice && v.voice.length < 80 && out.push(v);

  let inVf = false;
  for (const el of doc.querySelectorAll('h2, h3, h4, dt, li, tr')) {
    if (/^(H\d|DT)$/.test(el.tagName)) { inVf = VF_HEAD.test(clean(el.textContent)); continue; }
    if (el.tagName === 'LI') {
      const own = [...el.childNodes].filter((n) => !/^(UL|OL)$/.test(n.nodeName)).map((n) => n.textContent).join('');
      const v = parseLine(own);
      if (v) add(v);
      else if (inVf) {
        const [voice, ...role] = clean(own).split(/\s:\s/);
        if (role.length) add({ actor: '', voice: voice.replace(/\s*\(.*$/, ''), role: role.join(' : ').split(/[,;(]/)[0].trim() });
      }
    } else {
      const heads = [...(el.closest('table').querySelector('tr')?.children ?? [])].map((c) => clean(c.textContent));
      const iv = heads.findIndex((h) => VF_HEAD.test(h));
      const ia = heads.findIndex((h) => /act(eur|rice)|interpr/i.test(h));
      const ir = heads.findIndex((h) => /personnage|r[oô]le/i.test(h));
      const cells = [...el.children].map((c) => clean(c.textContent));
      if (iv < 0 || cells.length !== heads.length || cells[iv] === heads[iv]) continue;
      add({ actor: cells[ia] ?? '', voice: cells[iv].replace(/\s*\(.*$/, ''), role: cells[ir] ?? '' });
    }
  }
  return out;
}

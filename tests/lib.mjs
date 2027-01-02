import puppeteer from 'puppeteer-core';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
export const launch = () => puppeteer.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', args: ['--no-sandbox', '--no-proxy-server'] });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
export const serve = (dir, port) => new Promise((ok) => {
  const s = http.createServer((q, r) => {
    const f = path.join(dir.v, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
    fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': TYPES[path.extname(f)] ?? 'text/plain', 'cache-control': 'no-cache' }); r.end(b); });
  }).listen(port, () => ok(s));
});
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export async function phone(ctx) {
  const p = await ctx.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true });
  p.errors = [];
  p.on('pageerror', (e) => p.errors.push(e.message));
  p.on('console', (m) => m.type() === 'error' && p.errors.push(m.text()));
  p.tapText = async (txt, sel = 'button,a,summary') => {
    const h = await p.waitForFunction((t, s) => [...document.querySelectorAll(s)].reverse().find((b) => !b.closest('[inert]') && (b.textContent.includes(t) || b.getAttribute('aria-label')?.includes(t))), { timeout: 8000 }, txt, sel).catch(() => { throw new Error(`introuvable : ${txt}`); });
    await h.evaluate((b) => { b.scrollIntoView({ block: 'center' }); b.click(); });
    await wait(150);
  };
  // Un vrai appui est ignoré pendant le passage d'un écran à l'autre (un tiers de seconde).
  const click = p.click.bind(p);
  p.click = async (...a) => { await p.waitForFunction(() => !document.documentElement.dataset.vt); return click(...a); };
  p.see = (txt, ms = 8000) => p.waitForFunction((t) => document.body.innerText.includes(t), { timeout: ms }, txt).catch(() => { throw new Error(`pas affiché : ${txt}`); });
  return p;
}

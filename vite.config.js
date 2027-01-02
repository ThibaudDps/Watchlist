import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { VitePWA } from 'vite-plugin-pwa';
import { CHANGELOG } from './src/changelog.js';
import { LOGO } from './src/logo.js';
import { viteSingleFile } from 'vite-plugin-singlefile';

const changelog = {
  name: 'changelog',
  generateBundle() { this.emitFile({ type: 'asset', fileName: 'changelog.json', source: JSON.stringify(CHANGELOG) }); },
};
const boot = { name: 'boot-logo', transformIndexHtml: (html) => html.replace('<!--logo-->', LOGO) };
const head = {
  name: 'app-head',
  transformIndexHtml: (html) => html.replace('</head>', `<link rel="icon" href="logo.svg"><link rel="apple-touch-icon" href="logo-180.png">
<meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<script>
// iPhone : sans start_url, l'icône garde l'adresse courante, donc le code du groupe
// (l'appli installée ne partage pas son stockage avec Safari).
{const l=document.createElement('link');l.rel='manifest';l.href=/iPhone|iPad/.test(navigator.userAgent)?'manifest-ios.webmanifest':'manifest.webmanifest';document.head.append(l)}
</script></head>`),
};
export default defineConfig(({ mode }) => (mode === 'demo' ? {
  plugins: [preact(), boot, viteSingleFile()], publicDir: false,
  build: { outDir: 'dist-demo', target: 'es2022', rollupOptions: { external: [/backend-firebase/] } },
} : {
  base: './',
  plugins: [preact(), boot, head, changelog, VitePWA({
    manifest: false, injectRegister: false, registerType: 'prompt',
    workbox: {
      globPatterns: ['**/*.{js,css,html,svg,png,woff2,webmanifest}'],
      globIgnores: ['**/*cyrillic*', '**/*latin-ext*', '**/*vietnamese*'],
      runtimeCaching: [{
        urlPattern: /^https:\/\/image\.tmdb\.org\//, handler: 'CacheFirst',
        options: { cacheName: 'affiches', expiration: { maxEntries: 600, maxAgeSeconds: 60 * 86400, purgeOnQuotaError: true }, cacheableResponse: { statuses: [0, 200] } },
      }],
    },
  })],
  build: { target: 'es2022' },
}));

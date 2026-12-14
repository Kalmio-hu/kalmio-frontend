/// <reference types="vitest/config" />
import { defineConfig, type Plugin } from 'vite';
import fs from 'node:fs';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import path from 'path';
import { fileURLToPath } from 'node:url';
import { storybookTest } from '@storybook/addon-vitest/vitest-plugin';
import { playwright } from '@vitest/browser-playwright';
const dirname = typeof __dirname !== 'undefined' ? __dirname : path.dirname(fileURLToPath(import.meta.url));

/**
 * Campaign pages get their own HTML shell, so a shared link (Facebook, Messenger, Viber) previews the campaign
 * instead of the generic app. It is the built index.html with another title and Open Graph tags, written to
 * dist/<path>/index.html, which Azure Static Web Apps serves for /<path>. Same bundle, same router.
 * The shells stay out of the service-worker precache (globIgnores below): a precached shell would outlive a deploy.
 */
const CAMPAIGN_SHELLS = [{
  path: 'karacsony',
  title: 'Karácsonyi menü könnyebben · Kalmio',
  ogTitle: 'Karácsonyi menü, amely után jólesik felállni az asztaltól',
  description: 'Hat könnyebb ünnepi recept négy főre: halászlé, diós bundában sült süllő, pulykás töltött káposzta, sült alma. Ingyenes regisztráció után e-mailben küldjük.',
  image: '/assets/karacsony/og.jpg',
}];
const SITE_ORIGIN = 'https://www.kalmio.hu';

function campaignShells(): Plugin {
  let outDir = 'dist';
  const attr = (value: string) => value.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
  return {
    name: 'kalmio-campaign-shells',
    apply: 'build',
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      const indexFile = path.join(outDir, 'index.html');
      if (!fs.existsSync(indexFile)) return;
      const index = fs.readFileSync(indexFile, 'utf8');
      for (const shell of CAMPAIGN_SHELLS) {
        const url = `${SITE_ORIGIN}/${shell.path}`;
        const head = [
          `<title>${shell.title}</title>`,
          `<meta name="description" content="${attr(shell.description)}" />`,
          `<link rel="canonical" href="${url}" />`,
          '<meta property="og:type" content="website" />',
          '<meta property="og:site_name" content="Kalmio" />',
          '<meta property="og:locale" content="hu_HU" />',
          `<meta property="og:url" content="${url}" />`,
          `<meta property="og:title" content="${attr(shell.ogTitle)}" />`,
          `<meta property="og:description" content="${attr(shell.description)}" />`,
          `<meta property="og:image" content="${SITE_ORIGIN}${shell.image}" />`,
          '<meta property="og:image:width" content="1200" />',
          '<meta property="og:image:height" content="630" />',
          '<meta name="twitter:card" content="summary_large_image" />',
        ].join('\n    ');
        if (!/<title>[^<]*<\/title>/.test(index)) throw new Error('campaign shell: index.html has no <title>');
        const html = index
          .replace(/\s*<meta name="description"[^>]*>/, '')
          .replace(/<title>[^<]*<\/title>/, head);
        fs.mkdirSync(path.join(outDir, shell.path), { recursive: true });
        fs.writeFileSync(path.join(outDir, shell.path, 'index.html'), html);
      }
    },
  };
}

// More info at: https://storybook.js.org/docs/next/writing-tests/integrations/vitest-addon
export default defineConfig({
  plugins: [react(), tailwindcss(), VitePWA({
    registerType: 'autoUpdate',
    includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
    manifest: {
      name: 'Kalmio – Calorie Planner',
      short_name: 'Kalmio',
      description: 'Nutrition-first meal planner powered by Kalmio',
      theme_color: '#1A1A1A',
      background_color: '#F9F7F2',
      display: 'standalone',
      start_url: '/',
      icons: [{
        src: '/icons/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any'
      }, {
        src: '/icons/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any'
      }, {
        src: '/icons/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable'
      }]
    },
    // Switch to injectManifest so we can ship a custom service worker (src/sw.ts)
    // that handles the notificationclick event and routes actions to open clients.
    // KALMIO-316: without a custom SW there is no notificationclick handler.
    strategies: 'injectManifest',
    srcDir: 'src',
    filename: 'sw.ts',
    injectManifest: {
      globPatterns: ['**/*.{js,css,html,ico,svg,woff2}', 'assets/images/*.png'],
      // Main bundle is ~2.1 MB after the Wave 1-4 ticket sweep; raise the precache
      // ceiling so CI passes. Follow-up: KALMIO-XXX to code-split via dynamic import().
      maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
      globIgnores: CAMPAIGN_SHELLS.map((shell) => `${shell.path}/**`),
    }
  }), campaignShells()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src')
    }
  },
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:8090',
        changeOrigin: true
      }
    }
  },
  test: {
    projects: [
      // ── Unit tests — pure logic, no browser required ───────────────────────
      {
        extends: true,
        test: {
          name: 'unit',
          environment: 'node',
          include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
          exclude: ['src/**/*.stories.*'],
          globals: false,
        },
      },
      // ── Storybook component tests — runs in Playwright/Chromium ───────────
      {
        extends: true,
        plugins: [
          // The plugin will run tests for the stories defined in your Storybook config
          // See options at: https://storybook.js.org/docs/next/writing-tests/integrations/vitest-addon#storybooktest
          storybookTest({
            configDir: path.join(dirname, '.storybook'),
          }),
        ],
        test: {
          name: 'storybook',
          browser: {
            enabled: true,
            headless: true,
            provider: playwright({}),
            instances: [{ browser: 'chromium' }],
          },
        },
      },
    ]
  }
});
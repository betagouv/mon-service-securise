import { sentryVitePlugin } from '@sentry/vite-plugin';
import { defineConfig, createLogger } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { basename, dirname, resolve } from 'node:path';
import { glob } from 'glob';

const loggerPersonnalise = createLogger();
const loggerWarnOnce = loggerPersonnalise.warnOnce;
const loggerInfo = loggerPersonnalise.info;

loggerPersonnalise.warnOnce = (msg, options) => {
  const regexp =
    /assets\/.* referenced in .* didn't resolve at build time, it will remain unchanged to be resolved at runtime/;
  if (msg.match(regexp)) return;

  loggerWarnOnce(msg, options);
};

loggerPersonnalise.info = (msg, options) => {
  const regexp = /\/public\/composants-svelte\/.*[.js .css .mjs]/;
  if (msg.match(regexp)) return;

  loggerInfo(msg, options);
};

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    svelte({ configFile: resolve(import.meta.dirname, 'svelte.config.js') }),
    sentryVitePlugin({
      disable:
        !process.env.SENTRY_AUTH_TOKEN || process.env.NODE_ENV !== 'production',
      url: process.env.SENTRY_URL,
      org: process.env.SENTRY_ORGANISATION,
      project: process.env.SENTRY_PROJET,
      authToken: process.env.SENTRY_AUTH_TOKEN,
      telemetry: false,
    }),
  ],
  root: './lib',
  build: {
    // on build vers le dossier de fichiers statiques /public pour servir les bundles depuis le pug
    outDir: resolve(import.meta.dirname, '../public/composants-svelte'),
    lib: {
      // Seuls les points de montage `lib/<nom>/<nom>.ts` sont des entrées :
      // tout le reste devient des chunks hashés par contenu, compatibles
      // avec le cache `immutable` de /statique/composants-svelte
      entry: glob
        .sync(resolve(import.meta.dirname, './lib/*/*.ts'))
        .filter((file) => basename(dirname(file)) === basename(file, '.ts')),
      fileName: (_, entryname) => `${entryname}.js`,
      formats: ['es'],
      cssFileName: 'style',
    },
    cssCodeSplit: false,
    emptyOutDir: true,
    sourcemap: true,
  },
  define: {
    'process.env.NODE_ENV': "'production'",
  },
  customLogger: loggerPersonnalise,
  css: {
    preprocessorOptions: { scss: { silenceDeprecations: ['legacy-js-api'] } },
  },
  server: {
    port: 3001,
    cors: {
      origin: `http://localhost:${process.env.PORT_MSS}`,
    },
  },
});

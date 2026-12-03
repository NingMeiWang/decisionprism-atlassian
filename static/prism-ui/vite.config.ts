import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

/**
 * Ensures the built Custom UI HTML works cleanly inside Atlassian Forge's strict
 * sandboxed CDN iframe (classic defer script, no crossorigin attribute, single bundle).
 */
function forgeClassicHtmlPlugin(): Plugin {
  return {
    name: 'forge-classic-html',
    enforce: 'post',
    transformIndexHtml(html) {
      return html
        .replace(/\s+crossorigin(=("[^"]*"|'[^']*'|[^\s>]+))?/gi, '')
        .replace(/<script\s+type="module"\s+src="([^"]+)"><\/script>/gi, '<script defer src="$1"></script>');
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), forgeClassicHtmlPlugin()],
  server: {
    port: 5175,
    strictPort: true,
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    sourcemap: false,
    cssCodeSplit: false,
    rollupOptions: {
      output: {
        format: 'iife',
        inlineDynamicImports: true,
        entryFileNames: 'assets/app.js',
        assetFileNames: 'assets/[name][extname]',
      },
    },
  },
});

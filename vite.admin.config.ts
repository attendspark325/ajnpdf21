import fs from 'node:fs';
import path from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

/**
 * Emits a private server-only manifest at server/admin-manifest.json (OUTSIDE dist/)
 * so the server-side admin gate can reference hashed admin JS/CSS assets without
 * placing any public HTML entrypoint or route token inside dist/.
 */
function writeAdminManifestPlugin(): Plugin {
  return {
    name: 'ajn-admin-manifest',
    writeBundle(_options, bundle) {
      let js = '';
      const css: string[] = [];

      for (const [fileName, output] of Object.entries(bundle)) {
        if (output.type === 'chunk' && output.isEntry && fileName.endsWith('.js')) {
          js = `/${fileName}`;
        }
        if (output.type === 'asset' && fileName.endsWith('.css')) {
          css.push(`/${fileName}`);
        }
      }

      if (!js) {
        throw new Error('Admin build did not produce an entry script chunk.');
      }

      const manifestPath = path.resolve(process.cwd(), 'server', 'admin-manifest.json');
      fs.writeFileSync(
        manifestPath,
        `${JSON.stringify({ js, css }, null, 2)}\n`,
        'utf-8'
      );
    },
  };
}

export default defineConfig({
  css: { postcss: { plugins: [] } },
  plugins: [react(), tailwindcss(), writeAdminManifestPlugin()],
  build: {
    outDir: 'dist',
    emptyOutDir: false,
    sourcemap: false,
    cssCodeSplit: false,
    rollupOptions: {
      input: path.resolve(process.cwd(), 'src/admin/main.tsx'),
      output: {
        entryFileNames: 'assets/admin-[hash].js',
        chunkFileNames: 'assets/admin-chunk-[hash].js',
        assetFileNames: (assetInfo) => {
          const name = assetInfo.names?.[0] || assetInfo.name || '';
          if (name.endsWith('.css')) {
            return 'assets/admin-[hash].css';
          }
          return 'assets/admin-asset-[hash][extname]';
        },
      },
    },
  },
});

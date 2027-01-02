import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

function stripOversizedWasm(): Plugin {
  return {
    name: 'strip-oversized-wasm',
    generateBundle(_options, bundle) {
      const MAX_BYTES = 24 * 1024 * 1024; // Cloudflare Pages limit is 25 MiB
      for (const [fileName, output] of Object.entries(bundle)) {
        if (fileName.endsWith('.wasm') && output.type === 'asset') {
          const size =
            typeof output.source === 'string'
              ? new TextEncoder().encode(output.source).byteLength
              : output.source.byteLength;
          if (size > MAX_BYTES) {
            delete bundle[fileName];
          }
        }
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), stripOversizedWasm()],
  server: {
    headers: {
      'Cross-Origin-Opener-Policy': 'same-origin',
      'Cross-Origin-Embedder-Policy': 'credentialless',
    },
  },
  preview: {
    headers: {
      'Cross-Origin-Opener-Policy': 'same-origin',
      'Cross-Origin-Embedder-Policy': 'credentialless',
    },
  },
});
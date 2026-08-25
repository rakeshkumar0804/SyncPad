import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const monacoEditorPath = path.resolve(__dirname, '..', 'node_modules', 'monaco-editor');

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      'monaco-editor/esm': path.join(monacoEditorPath, 'esm'),
    },
  },
  optimizeDeps: {
    exclude: ['monaco-editor', 'y-monaco'],
  },
});

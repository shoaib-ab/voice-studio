import fs from 'node:fs';
import path, { resolve } from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

function syncMissingFromSwiftTools(srcDir: string, destDir: string) {
  if (!fs.existsSync(srcDir)) return;
  fs.mkdirSync(destDir, { recursive: true });
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    const srcPath = path.join(srcDir, entry.name);
    const destPath = path.join(destDir, entry.name);
    if (entry.isDirectory()) {
      syncMissingFromSwiftTools(srcPath, destPath);
    } else if (!fs.existsSync(destPath)) {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

export default defineConfig({
  plugins: [
    {
      name: 'sync-swifttools-missing-files',
      buildStart() {
        syncMissingFromSwiftTools(
          resolve(__dirname, 'theswifttools/src'),
          resolve(__dirname, 'src'),
        );
      },
    },
    react(),
    tailwindcss(),
  ],
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
      'next/link': resolve(__dirname, 'src/next-shims/link.tsx'),
      'next/navigation': resolve(__dirname, 'src/next-shims/navigation.tsx'),
      'next/font/google': resolve(__dirname, 'src/next-shims/google-fonts.ts'),
      'next-themes': resolve(__dirname, 'src/next-shims/themes.tsx'),
      next: resolve(__dirname, 'src/next-shims/next.ts'),
      cn: resolve(__dirname, 'src/lib/utils.ts'),
    },
  },
  server: {
    host: '0.0.0.0',
    port: 3000,
    strictPort: true,
    allowedHosts: true,
    hmr: false,
  },
  preview: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true,
  },
});

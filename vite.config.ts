import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    allowedHosts: true,
    headers: {
      'Access-Control-Allow-Origin': '*',
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom'],
          icons: ['lucide-react'],
          catalog: ['./src/data/storeCatalog.ts'],
          workspaces: [
            './src/components/os/apps/workspaces/BrowserAndDev.tsx',
            './src/components/os/apps/workspaces/CreativeWorkspaces.tsx',
            './src/components/os/apps/workspaces/MediaWorkspaces.tsx',
            './src/components/os/apps/workspaces/ProductivityWorkspaces.tsx',
            './src/components/os/apps/workspaces/SocialAndAiWorkspaces.tsx',
            './src/components/os/apps/workspaces/GamingWorkspaces.tsx',
            './src/components/os/apps/workspaces/UtilityWorkspaces.tsx',
          ],
        },
      },
    },
  },
  preview: {
    host: '0.0.0.0',
    port: 4173,
    allowedHosts: true,
  },
});

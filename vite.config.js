import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { securityHeaders } from './scripts/security-headers.mjs';
import basicSsl from '@vitejs/plugin-basic-ssl';

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  // Default to HTTPS enabled for camera AR support unless explicitly set to 'false'
  const useHttps = env.VITE_USE_HTTPS !== 'false';

  // Guard against deploying production build without Supabase configuration
  if (command === 'build' && mode === 'production') {
    if (!env.VITE_SUPABASE_URL || !env.VITE_SUPABASE_ANON_KEY) {
      throw new Error(
        '🚨 Production build blocked: VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY must be set for guest-app production builds.'
      );
    }
  }

  return {
    plugins: [
      react(),
      ...(useHttps ? [basicSsl()] : []),
    ],
    server: {
      // localhost by default; set VITE_DEV_HOST=0.0.0.0 to test from a phone on the LAN.
      host: env.VITE_DEV_HOST || 'localhost',
      port: 4175,
      strictPort: true,
      https: useHttps,
    },
    // `vite preview` serves the production build with the same security
    // headers as the hosting config (see scripts/security-headers.mjs).
    preview: {
      headers: securityHeaders(),
    },
  };
});

import { cloudflare } from '@cloudflare/vite-plugin'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// One dev server runs both the React app and the API (inside the real Worker runtime).
export default defineConfig({
  plugins: [react(), cloudflare()],
})

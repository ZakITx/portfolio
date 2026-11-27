import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Relative base so the build works under https://zakitx.github.io/<repo>/ on GitHub Pages.
export default defineConfig({
  base: './',
  plugins: [react()],
})

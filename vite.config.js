import { defineConfig } from 'vite';
// Relative base so the build runs from any static host or subfolder.
export default defineConfig({
  base: './',
  build: { chunkSizeWarningLimit: 900 },
  test: { include: ['tests/*.test.js'] }
});

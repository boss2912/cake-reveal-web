import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  build: {
    target: 'safari11',
    cssTarget: 'safari11',
  },
});

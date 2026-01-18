import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/index.ts'],
  format: ['cjs', 'esm'],
  dts: true,
  splitting: false,
  sourcemap: true,
  clean: true,
  minify: false,
  treeshake: true,
  outDir: 'dist',
  target: 'es2020',
  platform: 'neutral',
  external: [],
  noExternal: [],
  esbuildOptions(options) {
    options.banner = {
      js: '/* @360labs/live-transcribe - MIT License - Built by 360labs */',
    };
  },
});

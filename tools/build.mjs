// VOIDSLING V — bundle main.ts for the browser with esbuild.
import { build } from 'esbuild';
import { rmSync, mkdirSync } from 'node:fs';

rmSync('dist', { recursive: true, force: true });
mkdirSync('dist', { recursive: true });

await build({
  entryPoints: ['main.ts'],
  bundle: true,
  external: ['./tools/verify.mjs'],
  format: 'iife',
  target: 'chrome110',
  outfile: 'dist/voidsling5.js',
  sourcemap: false,
  minify: false,
  logLevel: 'info',
});

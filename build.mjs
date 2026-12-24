// Bundles src/main.jsx (React) into app.js, which index.html loads.
import { build } from 'esbuild';

await build({
  entryPoints: ['src/main.jsx'],
  bundle: true,
  minify: true,
  format: 'iife',
  target: 'es2019',
  define: { 'process.env.NODE_ENV': '"production"' },
  outfile: 'app.js',
});
console.log('built app.js');

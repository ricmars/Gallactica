// Copies the static site into dist/ and stamps a cache-busting version.
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const version = (process.env.GITHUB_SHA || String(Date.now())).slice(0, 10);
rmSync('dist', { recursive: true, force: true });
mkdirSync('dist');
for (const p of ['css', 'js', 'assets', 'manifest.webmanifest']) cpSync(p, `dist/${p}`, { recursive: true });
writeFileSync('dist/index.html', readFileSync('index.html', 'utf8').replaceAll('__VERSION__', version));
writeFileSync('dist/.nojekyll', '');
console.log(`Built dist/ (version ${version})`);

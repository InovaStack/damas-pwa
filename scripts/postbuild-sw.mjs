import fs from 'node:fs';
import path from 'node:path';

const outDir = path.resolve('out');
const swPath = path.join(outDir, 'sw.js');

if (!fs.existsSync(outDir) || !fs.existsSync(swPath)) {
  console.log('Skipping SW precache injection: out/ not found');
  process.exit(0);
}

// Necessário no GitHub Pages para servir a pasta _next/
fs.writeFileSync(path.join(outDir, '.nojekyll'), '');

function walk(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walk(full));
    } else {
      const rel = './' + path.relative(outDir, full).replace(/\\/g, '/');
      if (rel !== './sw.js' && !rel.endsWith('.txt') && rel !== './.nojekyll') {
        results.push(rel);
      }
    }
  }
  return results;
}

const allAssets = Array.from(new Set(['./', ...walk(outDir)]));
let swContent = fs.readFileSync(swPath, 'utf8');
swContent = swContent.replace(
  /const PRECACHE_ASSETS = \[[\s\S]*?\];/,
  `const PRECACHE_ASSETS = ${JSON.stringify(allAssets, null, 2)};`
);
fs.writeFileSync(swPath, swContent, 'utf8');
console.log(`Injected ${allAssets.length} assets into out/sw.js and created .nojekyll`);

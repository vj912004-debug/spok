import { cpSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const appDir = dirname(fileURLToPath(import.meta.url));
const webRoot = join(appDir, '..');
const target = join(webRoot, 'node_modules');

function resolvePkg(name) {
  return dirname(require.resolve(`${name}/package.json`));
}

mkdirSync(target, { recursive: true });

for (const name of ['react', 'react-dom', 'scheduler']) {
  const dest = join(target, name);
  if (existsSync(join(dest, 'package.json'))) continue;
  try {
    cpSync(resolvePkg(name), dest, { recursive: true });
    console.log(`[ensure-react] copied ${name}`);
  } catch (err) {
    console.warn(`[ensure-react] skip ${name}:`, err?.message || err);
  }
}

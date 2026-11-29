import { cp, mkdir, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const root = fileURLToPath(new URL('.', import.meta.url));
const output = join(root, '_site');
await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });

// Preserve the existing homepage and tools byte-for-byte at their original URLs.
for (const path of ['index.html', 'barcode', 'clavier-wiki-kouman']) {
  await cp(join(root, path), join(output, path), { recursive: true });
}

// This directory exists only in the ignored build output, never in source.
const drivingOutput = join(output, 'drivers-test');
await mkdir(drivingOutput);
await cp(join(root, 'drivers-test.html'), join(drivingOutput, 'index.html'));
for (const path of ['app.js', 'engine.js', 'content.js', 'ui-copy.js', 'audio.js', 'questions.json', 'styles.css', 'assets', 'docs', 'data']) {
  await cp(join(root, path), join(drivingOutput, path), { recursive: true });
}
await writeFile(join(output, '.nojekyll'), '');
console.log('Built existing tools and En route in _site/');

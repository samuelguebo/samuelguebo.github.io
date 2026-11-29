import { cp, mkdir, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import {readRelease, writeRelease} from './release.mjs';

const root = fileURLToPath(new URL('.', import.meta.url));
const output = join(root, '_site');
const release = await readRelease();
await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });

// Preserve the existing homepage and tools byte-for-byte at their original URLs.
for (const path of ['index.html', 'barcode', 'clavier-wiki-kouman']) {
  await cp(join(root, path), join(output, path), { recursive: true });
}

// Editable En route source lives in the private Unity games repository.
// Only a generated, checksummed release is retained in this public repository.
const drivingOutput = join(output, 'drivers-test');
await mkdir(drivingOutput);
await writeRelease(drivingOutput, release.files);
await writeFile(join(output, '.nojekyll'), '');
console.log('Built existing tools and En route in _site/');

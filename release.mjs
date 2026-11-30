import {readFile, mkdir, writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {join, resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';

const root = fileURLToPath(new URL('.', import.meta.url));
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
export function validateRelease(metadata, compressed) {
  if (metadata.format !== 'en-route-static-v1' || metadata.artifact !== 'en-route.bundle.gz' || metadata.targetPath !== 'drivers-test' || metadata.sourceRepository !== 'samuelguebo/unity' || metadata.sourcePath !== 'games/aicsa-enroute' || !/^[a-f0-9]{40}$/.test(metadata.sourceCommit || '')) throw new Error('Invalid En route release metadata');
  if (digest(compressed) !== metadata.sha256) throw new Error('En route release checksum mismatch');
  const bundle = JSON.parse(gunzipSync(compressed, {maxOutputLength: 32 * 1024 * 1024}).toString('utf8'));
  if (bundle.format !== metadata.format || !Array.isArray(bundle.files) || bundle.files.length !== metadata.files) throw new Error('Invalid release inventory');
  const paths = new Set();
  const files = bundle.files.map(entry => {
    if (typeof entry.path !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9._/-]*$/.test(entry.path) || entry.path.split('/').some(p => ['', '.', '..'].includes(p)) || paths.has(entry.path)) throw new Error('Unsafe or duplicate release path');
    paths.add(entry.path);
    if (typeof entry.data !== 'string') throw new Error('Missing release bytes');
    const bytes = Buffer.from(entry.data, 'base64');
    if (bytes.toString('base64') !== entry.data || digest(bytes) !== entry.sha256) throw new Error(`Release file checksum mismatch: ${entry.path}`);
    return {path: entry.path, bytes};
  });
  for (const path of ['index.html', 'app.js', 'engine.js', 'content.js', 'config.js', 'styles.css', 'data/manifest.json']) if (!paths.has(path)) throw new Error(`Release is missing ${path}`);
  return files;
}

export async function readRelease() {
  const metadata = JSON.parse(await readFile(join(root, 'deployments/en-route.json'), 'utf8'));
  const compressed = await readFile(join(root, 'deployments/en-route.bundle.gz'));
  return {metadata, files: validateRelease(metadata, compressed)};
}

export async function writeRelease(output, files) {
  for (const {path, bytes} of files) {
    const destination = join(output, path);
    await mkdir(resolve(destination, '..'), {recursive: true});
    await writeFile(destination, bytes);
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url) && process.argv.includes('--check')) {
  const {metadata, files} = await readRelease();
  console.log(`Verified ${files.length} release files from Unity ${metadata.sourceCommit.slice(0, 7)}`);
}

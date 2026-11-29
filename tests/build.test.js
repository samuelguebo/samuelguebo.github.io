import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile, readdir, stat} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {readRelease} from '../release.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
test('Pages preserves other tools and publishes the exact Unity release at the same URL', async () => {
  const release = await readRelease();
  execFileSync(process.execPath, ['build.mjs'], {cwd: root});
  async function compare(path) {
    const source = new URL(`../${path}`, import.meta.url);
    if ((await stat(source)).isDirectory()) {
      for (const entry of await readdir(source)) await compare(`${path}/${entry}`);
    } else assert.deepEqual(await readFile(source), await readFile(new URL(`../_site/${path}`,import.meta.url)),path);
  }
  for (const path of ['index.html','barcode','clavier-wiki-kouman']) await compare(path);
  for (const file of release.files) assert.deepEqual(file.bytes,await readFile(new URL(`../_site/drivers-test/${file.path}`,import.meta.url)),file.path);
  assert.equal(release.metadata.sourceRepository,'samuelguebo/unity');
  assert.equal(release.metadata.targetPath,'drivers-test');
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir, stat } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));

test('publication keeps all existing site files unchanged and stages the app at the same URL', async () => {
  execFileSync(process.execPath, ['build.mjs'], { cwd: root });
  async function compare(path) {
    const source = new URL(`../${path}`, import.meta.url);
    if ((await stat(source)).isDirectory()) {
      for (const entry of await readdir(source)) await compare(`${path}/${entry}`);
    } else {
      assert.deepEqual(await readFile(source), await readFile(new URL(`../_site/${path}`, import.meta.url)), path);
    }
  }
  for (const path of ['index.html', 'barcode', 'clavier-wiki-kouman']) await compare(path);
  assert.deepEqual(await readFile(new URL('../drivers-test.html', import.meta.url)), await readFile(new URL('../_site/drivers-test/index.html', import.meta.url)));
  for (const path of ['app.js', 'engine.js', 'content.js', 'ui-copy.js', 'audio.js', 'styles.css', 'questions.json', 'data/manifest.json', 'data/topics.json']) {
    assert.deepEqual(await readFile(new URL(`../${path}`, import.meta.url)), await readFile(new URL(`../_site/drivers-test/${path}`, import.meta.url)));
  }
  for (const entry of JSON.parse(await readFile(new URL('../data/manifest.json', import.meta.url), 'utf8')).packs) {
    for (const file of ['questions.json', 'locales/fr.json', 'locales/en.json']) {
      const path = `data/${entry.path}/${file}`;
      assert.deepEqual(await readFile(new URL(`../${path}`, import.meta.url)), await readFile(new URL(`../_site/drivers-test/${path}`, import.meta.url)));
    }
  }
  assert.ok(!(await readdir(new URL('../', import.meta.url))).includes('drivers-test'));
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
import {validateRelease} from '../release.mjs';
const digest = bytes=>createHash('sha256').update(bytes).digest('hex');
function fixture(extra=[]) {
  const files=['index.html','app.js','engine.js','content.js','config.js','styles.css','data/manifest.json'].map(path=>({path,data:Buffer.from(path).toString('base64'),sha256:digest(path)})).concat(extra);
  const compressed=gzipSync(JSON.stringify({format:'en-route-static-v1',files}));
  const metadata={format:'en-route-static-v1',sourceRepository:'samuelguebo/unity',sourcePath:'games/aicsa-enroute',sourceCommit:'a'.repeat(40),artifact:'en-route.bundle.gz',targetPath:'drivers-test',files:files.length,sha256:digest(compressed)};
  return {metadata,compressed};
}
test('publication checks the release digest and every file before writing',()=>{
  const good=fixture(); assert.equal(validateRelease(good.metadata,good.compressed).length,7);
  assert.throws(()=>validateRelease({...good.metadata,sha256:'bad'},good.compressed),/checksum/);
  const bad=fixture([{path:'bad.txt',data:'eA==',sha256:'wrong'}]);
  assert.throws(()=>validateRelease(bad.metadata,bad.compressed),/checksum/);
});
test('release cannot overwrite other tools with traversal or duplicate entries',()=>{
  for (const path of ['../index.html','data/../../index.html','/index.html','data//x','app.js']) {
    const bytes=Buffer.from('x'), release=fixture([{path,data:bytes.toString('base64'),sha256:digest(bytes)}]);
    assert.throws(()=>validateRelease(release.metadata,release.compressed),/path/);
  }
});

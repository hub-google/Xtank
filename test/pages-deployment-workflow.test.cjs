'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const workflow = fs.readFileSync(path.resolve(__dirname, '../.github/workflows/pages.yml'), 'utf8');

test('Pages publish is a separate job gated by successful build, unit, browser and visual QA', () => {
  assert.match(workflow, /^  build-and-test:\s*$/m);
  assert.match(workflow, /^  deploy:\s*$/m);
  assert.match(workflow, /^    needs: build-and-test\s*$/m);
  assert.match(workflow, /run: npm test/);
  assert.match(workflow, /(?:run: npm run build:web|run: \|\s*\n\s*npm run build:web)/);
  assert.match(workflow, /run: npm run test:web/);
  assert.match(workflow, /run: node scripts\/web-visual\.cjs/);
  const deploy = workflow.split(/^  deploy:\s*$/m)[1];
  assert.ok(deploy, 'deployment job must exist');
  assert.match(deploy, /uses: actions\/deploy-pages@v4/);
  assert.doesNotMatch(workflow.split(/^  deploy:\s*$/m)[0], /uses: actions\/deploy-pages@v4/);
});

test('Pages deploy waits for the uploaded artifact to become visible, without skipping QA', () => {
  const deploy = workflow.split(/^  deploy:\s*$/m)[1];
  assert.match(deploy, /needs: build-and-test/);
  assert.match(deploy, /actions\/runs\/\$\{RUN_ID\}\/artifacts/);
  assert.match(deploy, /ARTIFACT_NAME/);
  assert.match(workflow, /name: github-pages-\$\{\{ github\.run_attempt \}\}/);
  assert.match(deploy, /artifact_name: github-pages-\$\{\{ github\.run_attempt \}\}/);
  assert.match(deploy, /exit 1/);
  assert.match(workflow, /uses: actions\/upload-pages-artifact@v3/);
  assert.match(workflow, /if: always\(\)/);
});

test('out-of-order GitHub push events cannot deploy a stale commit',()=>{
 assert.match(workflow, /group: xtank-pages-\$\{\{ github\.sha \}\}/);
 const deploy=workflow.split(/^  deploy:\s*$/m)[1];
 assert.match(deploy, /git merge-base --is-ancestor/);
 assert.match(deploy, /git diff --quiet/);
 assert.match(deploy, /if: steps\.freshness\.outputs\.current == 'true'/);
 assert.match(deploy, /Skipping stale Pages artifact/);
});

test('Pages retries use a separate artifact from prior run attempts',()=>{
 const build=workflow.split(/^  deploy:\s*$/m)[0];
 const deploy=workflow.split(/^  deploy:\s*$/m)[1];
 assert.match(build, /name: github-pages-\$\{\{ github\.run_attempt \}\}/);
 assert.match(deploy, /artifact_name: github-pages-\$\{\{ github\.run_attempt \}\}/);
 assert.match(deploy, /ARTIFACT_NAME/);
});

test('published site must serve the exact deployed version and pass login check',()=>{const deploy=workflow.split(/^  deploy:\s*$/m)[1];assert.match(workflow,/dist\/version\.txt/);assert.match(deploy,/version\.txt\?sha=/);assert.match(deploy,/node scripts\/web-live-login\.cjs/);assert.match(deploy,/name: xtank-live-login/);});

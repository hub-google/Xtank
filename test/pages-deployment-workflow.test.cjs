'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const workflow = fs.readFileSync(path.resolve(__dirname, '../.github/workflows/pages.yml'), 'utf8');
const acceptance = fs.readFileSync(path.resolve(__dirname, '../.github/workflows/acceptance.yml'), 'utf8');

test('Pages publish is gated by build; functional and visual QA are independent', () => {
  assert.match(workflow, /^  build:\s*$/m);
  assert.match(workflow, /^  deploy:\s*$/m);
  assert.match(workflow, /^    needs: build\s*$/m);
  assert.doesNotMatch(workflow, /run: npm test/);
  assert.match(acceptance, /run: npm test/);
  assert.match(workflow, /(?:run: npm run build:web|run: \|\s*\n\s*npm run build:web)/);
  assert.doesNotMatch(workflow, /run: npm run test:web/);
  assert.match(acceptance, /run: npm run test:web/);
  assert.doesNotMatch(workflow, /run: node scripts\/web-visual\.cjs/);
  assert.match(acceptance, /run: node scripts\/web-visual\.cjs/);
  const deploy = workflow.split(/^  deploy:\s*$/m)[1];
  assert.ok(deploy, 'deployment job must exist');
  assert.match(deploy, /uses: actions\/deploy-pages@v4/);
  assert.doesNotMatch(workflow.split(/^  deploy:\s*$/m)[0], /uses: actions\/deploy-pages@v4/);
});

test('Pages deploy waits for the uploaded artifact to become visible, without skipping QA', () => {
  const deploy = workflow.split(/^  deploy:\s*$/m)[1];
  assert.match(deploy, /needs: build/);
  assert.match(deploy, /actions\/runs\/\$\{RUN_ID\}\/artifacts/);
  assert.match(deploy, /ARTIFACT_NAME/);
  assert.match(workflow, /name: github-pages-\$\{\{ github\.run_attempt \}\}/);
  assert.match(deploy, /artifact_name: github-pages-\$\{\{ github\.run_attempt \}\}/);
  assert.match(deploy, /exit 1/);
  assert.match(workflow, /uses: actions\/upload-pages-artifact@v3/);
  assert.match(deploy, /if: steps\.freshness\.outputs\.current == 'true'/);
});

test('out-of-order GitHub push events cannot deploy a stale commit',()=>{
 assert.match(workflow, /group: xtank-pages-production/);
 assert.match(workflow, /cancel-in-progress: false/);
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

test('published site must serve the exact deployed version and pass login check',()=>{const deploy=workflow.split(/^  deploy:\s*$/m)[1];assert.match(workflow,/dist\/version\.txt/);assert.match(acceptance,/version\.txt\?run=/);assert.match(acceptance,/test "\$version" = "\$\(git rev-parse HEAD\)"/);assert.match(acceptance,/node scripts\/web-live-login\.cjs/);assert.match(acceptance,/name: xtank-live-login/);assert.doesNotMatch(deploy,/web-live-login/);});

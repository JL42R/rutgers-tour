import test from 'node:test';
import assert from 'node:assert/strict';
import { scanGuideSecretPatterns, isReviewedAuditFixture, isForbiddenGuidePath } from '../dev/guide-integration-audit-rules.js';

test('credential scan reports only metadata for key, bearer, JWT and private-key markers', () => {
  const examples = ['sk-proj-' + 'a'.repeat(40), 'Bearer ' + 'b'.repeat(40),
    'eyJ' + 'c'.repeat(30) + '.' + 'd'.repeat(30) + '.' + 'e'.repeat(30), '-----BEGIN ' + 'PRIVATE KEY-----'];
  for (const text of examples) {
    const result = scanGuideSecretPatterns('example.txt', text, 'test-revision');
    assert.equal(result.findings.length, 1); assert.ok(!JSON.stringify(result).includes(text));
    assert.deepEqual(Object.keys(result.findings[0]).sort(), ['category', 'line', 'path', 'revision']);
  }
});

test('reviewed placeholder exemption is restricted to one exact test-file/category/digest', () => {
  const digest = 'd3e8788687fabad91b984df8cc5a4cebce85e79af88f977f595058028b6cf75f';
  assert.equal(isReviewedAuditFixture('test/openai-guide-model.test.js', 'literal_bearer', digest), true);
  assert.equal(isReviewedAuditFixture('src/main.js', 'literal_bearer', digest), false);
  assert.equal(isReviewedAuditFixture('test/openai-guide-model.test.js', 'openai_key', digest), false);
  assert.equal(isReviewedAuditFixture('test/openai-guide-model.test.js', 'literal_bearer', 'other'), false);
});

test('push-path audit excludes private/local artifacts and raw captures while retaining shipped compressed splats', () => {
  for (const path of ['.env', '.env.local', 'worker/.dev.vars', '.wrangler/state/file', 'tmp/cookies.json', 'cookies.txt',
    'dist/index.html', 'captures/raw.MOV', 'backup.bundle', 'private.key', 'recording.har', 'raw.ply']) assert.equal(isForbiddenGuidePath(path), true, path);
  for (const path of ['public/splats/hallway.compressed.ply', 'src/guide-hosted-client.js', 'test/guide-cookie.test.js']) assert.equal(isForbiddenGuidePath(path), false, path);
});

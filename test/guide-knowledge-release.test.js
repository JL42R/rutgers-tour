import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { validateGuideKnowledge } from '../src/guide-knowledge-schema.js';
import { prepareApprovedKnowledge } from '../worker/src/approved-knowledge.js';
import { prepareGuideRelease } from '../worker/src/guide-release.js';
import { HOSTED_GUIDE_CONFIG } from '../src/guide-hosted-config.js';
import { assertHostedGuideDeployment } from '../test-support/guide-hosted-deployment-assertions.js';
import { assistantFixture } from '../test-support/guide-assistant-fixtures.js';

const json = path => JSON.parse(readFileSync(new URL('../' + path, import.meta.url), 'utf8'));
const paths = ['knowledge/rutgers-public.draft.v2.json', 'knowledge/professor-projects.draft.v1.json',
  'knowledge/main-dialogue.draft.v1.json', 'knowledge/rutgers-supplement.draft.v1.json'];
test('all 112 real-source candidates remain schema-valid drafts and cannot become a release', () => {
  let total = 0;
  for (const path of paths) {
    const pack = json(path); assert.equal(validateGuideKnowledge(pack).valid, true, path); total += pack.facts.length;
    for (const type of ['sources', 'topics', 'facts', 'specialists', 'zones']) for (const record of pack[type]) {
      assert.equal(record.status, 'draft'); assert.equal(record.approval, null);
    }
    assert.equal(prepareApprovedKnowledge(pack).approved.facts.length, 0); assert.throws(() => prepareGuideRelease(pack));
  }
  assert.equal(total, 112);
});
test('new dialogue proposals preserve exact names, technical wording and node hashes at inspected main', () => {
  const inventory = json('knowledge/guide-main-integration.review.v1.json');
  const pack = json('knowledge/main-dialogue.draft.v1.json');
  assert.equal(inventory.commit, '4b9ffab0c10e64b024be8e491f98ecc541e9126b'); assert.equal(inventory.dialogues.length, 15);
  assert.equal(inventory.dialogues.filter(d => d.differsFromWorktree).length, 8);
  for (const fact of pack.facts) {
    const source = pack.sources.find(s => s.id === fact.sourceId);
    const dialogue = inventory.dialogues.find(d => source.reference.endsWith(d.path));
    assert.ok(dialogue); const prefix = `The ${dialogue.name} tour script states: `; assert.ok(fact.content.startsWith(prefix));
    const node = dialogue.nodes.find(n => fact.sourceLocation === `nodes.${n.id}.text`); assert.ok(node);
    assert.equal(createHash('sha256').update(fact.content.slice(prefix.length)).digest('hex'), node.textSha256);
    assert.deepEqual(fact.relatedDestinationZoneIds, []); assert.deepEqual(fact.relatedSpecialistIds, []);
  }
});
test('supplemental public proposals have official references and exact source sections without tour mappings', () => {
  const pack = json('knowledge/rutgers-supplement.draft.v1.json'); assert.equal(pack.facts.length, 12);
  for (const source of pack.sources) assert.ok(new URL(source.reference).hostname.endsWith('.rutgers.edu'));
  assert.equal(pack.zones.length, 0); assert.equal(pack.specialists.length, 0);
  for (const fact of pack.facts) assert.ok(fact.sourceLocation.length > 3);
});
test('releasing reviewed records filters unrelated drafts and preserves their approval metadata', () => {
  const raw = assistantFixture({ production: true });
  raw.sources.push({ ...raw.sources[0], id: 'source-withheld-extra', status: 'draft', approval: null });
  const release = prepareGuideRelease(raw);
  assert.equal(release.knowledge.sources.some(s => s.id === 'source-withheld-extra'), false);
  assert.deepEqual(release.knowledge.facts[0].approval, raw.facts[0].approval);
  assert.deepEqual(release.browser.catalog.factIds, release.knowledge.facts.map(f => f.id));
  assert.equal(release.browser.knowledgeVersion, release.knowledge.knowledgeVersion);
});
test('frontend uses a reviewed build state and staging stays paid-off with its reviewed route', () => {
  assertHostedGuideDeployment(HOSTED_GUIDE_CONFIG);
  assert.equal(HOSTED_GUIDE_CONFIG.chatEnabled, true);
  assert.equal(HOSTED_GUIDE_CONFIG.endpoint, 'https://rutgers-core-guide.hhe7.workers.dev/guide-assist');
  assert.equal(HOSTED_GUIDE_CONFIG.publicAccess, true); assert.equal(HOSTED_GUIDE_CONFIG.turnstileSiteKey, '0x4AAAAAAGXS6jAv0DS_GRS-');
  const config = json('worker/wrangler.staging.jsonc');
  assert.equal(config.vars.GUIDE_ENABLED, '0'); assert.equal(config.vars.GUIDE_ENABLE_WEB_SEARCH, '0');
  assert.equal(config.workers_dev, true); assert.equal(config.preview_urls, false); assert.equal(config.routes, undefined);
  assert.equal(config.vars.OPENAI_API_KEY, undefined); assert.equal(config.vars.GUIDE_CLIENT_HASH_SECRET, undefined);
});

import { createHash } from 'node:crypto';

export function isForbiddenGuidePath(path) {
  return /(?:^|\/)(?:\.env(?:\..*)?|\.dev\.vars.*|\.wrangler|node_modules|tmp|dist|captures|outputs|cookies?\.(?:json|txt))(?:\/|$)/i.test(path) ||
    /\.(?:har|bundle|pem|key|mp4|mov)$/i.test(path) ||
    (/\.ply$/i.test(path) && !/^public\/splats\/[^/]+\.compressed\.ply$/i.test(path));
}

// Reviewed existing Authorization assertion with an explicit non-live test placeholder.
// Restrict the exception by file, category AND exact digest; never ignore whole test files.
export function isReviewedAuditFixture(path, category, digest) {
  return path === 'test/openai-guide-model.test.js' && category === 'literal_bearer' &&
    digest === 'd3e8788687fabad91b984df8cc5a4cebce85e79af88f977f595058028b6cf75f';
}

export function scanGuideSecretPatterns(path, text, revision) {
  const findings = [], reviewedFixtures = [];
  const patterns = [
    ['openai_key', /\bsk-(?:proj-|svcacct-)?[A-Za-z0-9_-]{24,}/g],
    ['private_key_block', /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/g],
    ['jwt_literal', /\beyJ[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{15,}/g],
    ['literal_bearer', /Bearer [A-Za-z0-9_-]{32,}/g]
  ];
  for (const [category, pattern] of patterns) for (const match of text.matchAll(pattern)) {
    const record = { revision, path, category, line: text.slice(0, match.index).split('\n').length };
    const digest = createHash('sha256').update(match[0]).digest('hex');
    (isReviewedAuditFixture(path, category, digest) ? reviewedFixtures : findings).push(record);
  }
  return { findings, reviewedFixtures };
}

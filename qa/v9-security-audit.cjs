/* Comprehensive security, CSP, XSS, prototype-pollution, deep-redaction, URL-safety & 748-check proof verification. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function read(f) { return fs.readFileSync(f, 'utf8'); }

// 1. Static XSS / Injection / Inline Script / CSP checks
const jsFiles = [
  'words.js', 'privacy.js', 'rules.js', 'validator.js', 'trust.js', 'questions.js',
  'scope.js', 'replies.js', 'projects.js', 'api.js', 'pdf.js', 'workspace.js',
  'app.js', 'site.js', 'theme-init.js', 'tests-runner.js', 'testdata-full.js'
];
for (const f of jsFiles) {
  const src = read(f);
  assert(!/\binnerHTML\s*=|\bouterHTML\s*=|\binsertAdjacentHTML\s*\(|document\.write\(|\beval\(|\bnew\s+Function\(/.test(src), 'Unsafe DOM/code sink found in ' + f);
}

for (const htmlFile of ['index.html', 'tests.html']) {
  const html = read(htmlFile);
  assert(/<meta http-equiv="Content-Security-Policy"[^>]*script-src 'self'/i.test(html), htmlFile + ' missing strict CSP script-src self');
  assert(!/script-src[^;"]*'unsafe-inline'/i.test(html), htmlFile + ' allows unsafe-inline scripts in CSP');
  assert(!/frame-ancestors/i.test(html), htmlFile + ' must not put frame-ancestors in meta CSP');
  assert(/<meta name="referrer" content="no-referrer"/i.test(html), htmlFile + ' missing no-referrer meta');
  assert(!/<script(?![^>]*\bsrc=)[^>]*>/i.test(html), htmlFile + ' must not have inline <script> blocks');
  assert(!/\son[a-z]+\s*=/i.test(html), htmlFile + ' must not contain inline event handlers');
}

// 2. Load full runtime in VM for functional security tests
const ctx = vm.createContext({
  console, Date, Math, RegExp, JSON, Object, Array, String, Number, Boolean, Set, Map, URL,
  navigator: {}, location: { hash: '' }, window: null
});
ctx.window = ctx; ctx.globalThis = ctx;
for (const f of [
  'words.js', 'privacy.js', 'rules.js', 'validator.js', 'trust.js', 'questions.js',
  'scope.js', 'replies.js', 'projects.js', 'config.js', 'api.js', 'testdata.js',
  'qa/round3/testdata-v2.js', 'qa/round3/testdata-v3.js', 'qa/round3/testdata-r3.js',
  'tests.js', 'testdata-full.js'
]) {
  vm.runInContext(read(f), ctx, { filename: f });
}
const B = ctx.BR;

// 3. Privacy & Deep Redaction Checks
const secretSample = 'Connect postgres://admin:s3cr3t@db.host.local:5432/app and sk-proj-abcdef1234567890 card 4111-2222-3333-4444 mail alice@corp.in phone +91 98765 43210';
const red = B.redactText(secretSample, 'AliceCorp');
assert(!red.includes('s3cr3t') && !red.includes('sk-proj-') && !red.includes('4111-2222') && !red.includes('alice@corp.in') && !red.includes('98765'), 'redactText missed sensitive token: ' + red);

const rec = B.Projects.buildRecord({
  id: 'prj-sec-deep',
  title: 'Acme Portal 9876543210',
  draft: 'Site for Acme Corp. Email bob@acme.com. Phone 9876543210.',
  reviewed: { text: 'Site for Acme Corp. Email bob@acme.com.', mode: 'rules' },
  edits: {
    meanings: { p1: 'Call 9876543210 for Acme' },
    added: [{ id: 'u1', category: 'other', meaning: 'Secret owner bob@acme.com', quotes: ['bob@acme.com'], source: 'user', status: 'confirmed' }]
  },
  extra: {
    title: 'Acme 9876543210',
    rounds: [{ text: '1. Budget? Token sk-proj-secret1234567890', items: [] }],
    replies: [{ round: 0, text: 'Call 9876543210 for budget', time: '' }],
    criteria: { c1: { text: 'Notify bob@acme.com', status: 'Approved' } },
    versions: [{
      number: 1,
      source: { text: 'Site for Acme bob@acme.com', mode: 'rules' },
      working: { draft: 'Call 9876543210', reply: 'bob@acme.com', change: '' },
      edits: { removed: {}, meanings: {}, added: [], priorities: {}, updated: {} },
      points: [{ id: 'p1', category: 'other', meaning: 'Phone 9876543210', quotes: ['9876543210'] }]
    }]
  }
});
const exportedRedacted = B.Projects.exportBundle([rec], { redactSensitive: true, sensitiveTerms: 'Acme Corp, Acme' });
for (const leak of ['9876543210', 'bob@acme.com', 'sk-proj-secret1234567890', 'Acme Corp']) {
  assert(!exportedRedacted.includes(leak), 'Deep redaction leaked "' + leak + '" inside exported workspace JSON');
}

// 4. Prototype Pollution & Allowlist Hardening Checks
assert(B.Projects.hasForbiddenKey(JSON.parse('{"a":{"constructor":{"b":1}}}')), 'hasForbiddenKey missed nested constructor');
const protoImport = B.Projects.validateImport('{"format":"briefready-workspace","schemaVersion":1,"__proto__":{"polluted":true},"projects":[]}', []);
assert(!protoImport.ok, 'Prototype pollution payload must be rejected');

// Reject / strip unexpected extra keys on added points and oversize version text
const evilVerImport = B.Projects.validateImport(JSON.stringify({
  format: 'briefready-workspace',
  schemaVersion: 1,
  projects: [{
    id: 'prj-v-evil',
    title: 'Test',
    draft: 'Need website.',
    edits: {
      added: [{ id: 'u1', category: 'deliverable', meaning: 'Website', source: 'user', status: 'confirmed', evilProp: '<script>alert(1)</script>', unverified: true }]
    },
    extra: {
      versions: [{ number: 1, source: { text: 'Need website. ' + 'x'.repeat(9000), mode: 'rules' } }]
    }
  }]
}), []);
assert(evilVerImport.ok, 'Normalized import should succeed cleanly after stripping/bounding');
const normRec = evilVerImport.projects[0].record;
assert(!('evilProp' in normRec.edits.added[0]), 'Added item must strip arbitrary unknown keys');
assert(normRec.extra.versions[0].source.text.length <= 6000, 'Version source text must be bounded to 6000 chars');

// 5. URL & Worker validation checks
B.CONFIG.workerUrl = 'https://user:pass@evil.example/worker';
assert.equal(B.AI.configured(), false, 'Worker URL with embedded credentials must be rejected');
B.CONFIG.workerUrl = 'http://insecure.example/worker';
assert.equal(B.AI.configured(), false, 'Non-HTTPS Worker URL must be rejected');
B.CONFIG.workerUrl = 'https://briefready.example.workers.dev';
assert.equal(B.AI.configured(), true, 'Clean HTTPS Worker URL allowed');
assert(/can't connect to ai/i.test(B.AI.NOTES.network) && /reached/.test(B.AI.NOTES.network) && /local rules/i.test(B.AI.NOTES.network), 'Network fallback note must clearly state local rules + reached');
assert(/can't connect to ai/i.test(B.AI.NOTES.not_configured_fallback) && /local rules/i.test(B.AI.NOTES.not_configured_fallback), 'Unconfigured AI fallback note must state local rules');

// 6. Full Proof Suite check (748/748, 22/22, 68/68, 0 wrongConfirmed)
const full = B.runExtendedProofTests();
assert.equal(full.requests.requestsOk, 68, 'Expected 68/68 requests');
assert.equal(full.requests.passed, 748, 'Expected 748/748 checks');
assert.equal(full.requests.wrongConfirmed, 0, 'Expected 0 wrong Confirmed');
assert.equal(full.fakeAi.passed, 22, 'Expected 22/22 Fake AI cases caught');
assert.equal(full.audit.passed, 6, 'Expected 6/6 original audit regressions');

console.log('V9 Security, CSP, Deep-Redaction, Import-Hardening & Full 748/748 Proof PASSED');

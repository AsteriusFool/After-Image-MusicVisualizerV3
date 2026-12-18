'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const createStore = require('../token-store');

const tokens = { accessToken: 'test-access', refreshToken: 'test-refresh', expiresAt: 42 };

function fixture(t, overrides = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'after-image-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const file = path.join(dir, 'tokens.json');
  const storage = {
    isEncryptionAvailable: () => true,
    getSelectedStorageBackend: () => 'gnome_libsecret',
    encryptString(value) {
      assert.deepEqual(JSON.parse(value), tokens);
      return Buffer.from('opaque');
    },
    decryptString(raw) {
      if (raw.toString() !== 'opaque') throw Error('Invalid ciphertext');
      return JSON.stringify(tokens);
    },
    ...overrides,
  };
  return { file, open: () => createStore(() => file, storage, 'linux') };
}

test('encrypted tokens survive restart and disconnect removes them', t => {
  const { file, open } = fixture(t);
  open().save(tokens);
  assert.equal(fs.readFileSync(file, 'utf8'), 'opaque');
  const session = open();
  assert.deepEqual(session.load(), tokens);
  session.clear();
  assert.equal(session.load(), null);
  assert.equal(fs.existsSync(file), false);
});

test('legacy JSON is replaced by encrypted data', t => {
  const { file, open } = fixture(t);
  fs.writeFileSync(file, JSON.stringify(tokens));
  assert.deepEqual(open().load(), tokens);
  assert.equal(fs.readFileSync(file, 'utf8'), 'opaque');
});

for (const [name, overrides] of Object.entries({
  unavailable: { isEncryptionAvailable: () => false },
  basic_text: { getSelectedStorageBackend: () => 'basic_text' },
  unknown: { getSelectedStorageBackend: () => 'unknown' },
  locked: { isEncryptionAvailable() { throw Error('locked'); } },
  failure: { encryptString() { throw Error('failed'); } },
})) {
  test(name + ' keeps migrated and refreshed tokens in memory only', t => {
    const { file, open } = fixture(t, overrides);
    fs.writeFileSync(file, JSON.stringify(tokens));
    const session = open();
    assert.deepEqual(session.load(), tokens);
    assert.equal(fs.existsSync(file), false);
    session.save(tokens);
    assert.deepEqual(session.load(), tokens);
    assert.equal(open().load(), null);
    session.clear();
    assert.equal(session.load(), null);
  });
}

test('temporarily inaccessible encrypted data survives a read', t => {
  const { file, open } = fixture(t, { isEncryptionAvailable: () => false });
  fs.writeFileSync(file, 'opaque');
  assert.equal(open().load(), null);
  assert.equal(fs.readFileSync(file, 'utf8'), 'opaque');
});

'use strict';

const fs = require('node:fs');
const path = require('node:path');

module.exports = function createTokenStore(filePath, safeStorage, platform = process.platform) {
  let cached = null;

  function canEncrypt() {
    try {
      if (!safeStorage.isEncryptionAvailable()) return false;
      // Linux basic_text uses a fixed password instead of a user keyring.
      return platform !== 'linux' ||
        ['gnome_libsecret', 'kwallet', 'kwallet5', 'kwallet6'].includes(
          safeStorage.getSelectedStorageBackend());
    } catch {
      return false;
    }
  }

  function removeFile() {
    try {
      fs.rmSync(filePath(), { force: true });
    } catch {
      console.warn('[spotify-auth] Could not remove the previous token file.');
    }
  }

  function save(tokens) {
    cached = tokens;
    if (canEncrypt()) {
      try {
        const encrypted = safeStorage.encryptString(JSON.stringify(tokens));
        const file = filePath();
        fs.mkdirSync(path.dirname(file), { recursive: true });
        fs.writeFileSync(file, encrypted, { mode: 0o600 });
        return;
      } catch {
        console.warn('[spotify-auth] Using session-only Spotify credentials.');
      }
    }
    // Never leave stale tokens or a failed plaintext migration behind.
    removeFile();
  }

  function load() {
    if (cached) return cached;
    let raw;
    try {
      raw = fs.readFileSync(filePath());
    } catch {
      return null;
    }
    if (canEncrypt()) {
      try {
        cached = JSON.parse(safeStorage.decryptString(raw));
        return cached;
      } catch {
        // Only migrate recognizable legacy JSON. Leave unreadable ciphertext alone.
      }
    }
    let legacy;
    try {
      legacy = JSON.parse(raw.toString('utf8'));
    } catch {
      return null;
    }
    if (typeof legacy?.accessToken !== 'string') return null;
    removeFile();
    save(legacy);
    return cached;
  }

  function clear() {
    cached = null;
    removeFile();
  }

  return { save, load, clear };
};

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { genKey, encryptValue, decryptValue } = require('../src/lib/crypt');

describe('crypt', () => {
    const passphrase = 'a-test-passphrase-that-is-over-32-bytes-long';
    const salt = 'a-test-salt-over-16-bytes';

    it('genKey returns a 32-byte Buffer by default', () => {
        const key = genKey(passphrase, salt);
        assert.ok(Buffer.isBuffer(key));
        assert.equal(key.length, 32);
    });

    it('genKey supports custom key lengths', () => {
        const key = genKey(passphrase, salt, 16);
        assert.ok(Buffer.isBuffer(key));
        assert.equal(key.length, 16);
    });

    it('encryptValue and decryptValue round-trip with default aes-256-ecb', () => {
        const payload = JSON.stringify({ filePath: 'hello.txt', bytes: 5 });
        const encrypted = encryptValue(payload, passphrase, salt);
        assert.notEqual(encrypted, payload);
        const decrypted = decryptValue(encrypted, passphrase, salt);
        assert.equal(decrypted, payload);
    });

    it('encryptValue and decryptValue round-trip with aes-256-cbc and IV', () => {
        const iv = crypto.randomBytes(16);
        const payload = 'stream payload test';
        const encrypted = encryptValue(payload, passphrase, salt, iv, 'aes-256-cbc');
        const decrypted = decryptValue(encrypted, passphrase, salt, iv, 'aes-256-cbc');
        assert.equal(decrypted, payload);
    });
});

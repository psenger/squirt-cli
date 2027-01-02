const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {
    verifyBytes,
    filePermissions,
    permissionsToFile,
    setTimeOnFile,
} = require('../src/lib/file');

describe('file', () => {
    let tmpDir;
    let tmpFile;

    before(() => {
        tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'squirt-file-test-'));
        tmpFile = path.join(tmpDir, 'sample.txt');
        fs.writeFileSync(tmpFile, 'hello');
    });

    after(() => {
        fs.rmSync(tmpDir, { recursive: true, force: true });
    });

    it('filePermissions maps mode bits to u/g/o booleans', () => {
        assert.deepEqual(filePermissions({ mode: 0o755 }), {
            u: { r: true, w: true, x: true },
            g: { r: true, w: false, x: true },
            o: { r: true, w: false, x: true },
        });
        assert.deepEqual(filePermissions({ mode: 0o640 }), {
            u: { r: true, w: true, x: false },
            g: { r: true, w: false, x: false },
            o: { r: false, w: false, x: false },
        });
        assert.deepEqual(filePermissions({ mode: 0o000 }), {
            u: { r: false, w: false, x: false },
            g: { r: false, w: false, x: false },
            o: { r: false, w: false, x: false },
        });
    });

    it('permissionsToFile applies permission bits to a file', () => {
        const perms = {
            u: { r: true, w: true, x: false },
            g: { r: true, w: false, x: false },
            o: { r: false, w: false, x: false },
        };
        permissionsToFile(perms, tmpFile);
        const mode = fs.statSync(tmpFile).mode & 0o777;
        assert.equal(mode, 0o640);
    });

    it('setTimeOnFile updates modified time on a file', () => {
        const target = new Date('2024-05-01T12:00:00.000Z');
        setTimeOnFile(target.toISOString(), target.toISOString(), tmpFile);
        const stat = fs.statSync(tmpFile);
        assert.equal(Math.floor(stat.mtimeMs / 1000), Math.floor(target.getTime() / 1000));
    });

    it('verifyBytes checks file size against expected byte count', () => {
        assert.equal(verifyBytes(5, tmpFile), '✅');
        assert.equal(verifyBytes(99, tmpFile), '❌');
    });
});

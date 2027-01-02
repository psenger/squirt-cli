const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { globToRegex } = require('../src/lib/glob');

describe('globToRegex', () => {
    it('matches double-star across directories', () => {
        const re = new RegExp(globToRegex('**'));
        assert.equal(re.test('./a/b/c.txt'), true);
        assert.equal(re.test('file.js'), true);
    });

    it('matches single-star within a single directory segment', () => {
        const re = new RegExp(globToRegex('src/*.js'));
        assert.equal(re.test('src/client.js'), true);
        assert.equal(re.test('src/lib/crypt.js'), false);
    });

    it('matches question mark as a single character', () => {
        const re = new RegExp(globToRegex('file?.txt'));
        assert.equal(re.test('file1.txt'), true);
        assert.equal(re.test('file12.txt'), false);
    });

    it('escapes literal dots', () => {
        const re = new RegExp(globToRegex('app.js'));
        assert.equal(re.test('app.js'), true);
        assert.equal(re.test('appxjs'), false);
    });

    it('supports extension groups', { todo: 'extensionGroup in src/lib/glob.js does not convert commas to | alternation' }, () => {
        const re = new RegExp(globToRegex('*.{js,ts}'));
        assert.equal(re.test('index.js'), true);
        assert.equal(re.test('index.ts'), true);
    });

    it('supports negative character classes', () => {
        const re = new RegExp(globToRegex('[!a]'));
        assert.equal(re.test('b'), true);
        assert.equal(re.test('a'), false);
    });
});

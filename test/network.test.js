const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const net = require('node:net');
const { getIPAddress, isPortFree } = require('../src/lib/network');

describe('network', () => {
    it('getIPAddress returns null or an IPv4 string', () => {
        const ip = getIPAddress();
        if (ip !== null) {
            assert.match(ip, /^\d{1,3}(\.\d{1,3}){3}$/);
        }
    });

    it('isPortFree returns false for a bound port and true after closing', async () => {
        const server = net.createServer();
        await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
        const { port } = server.address();

        try {
            assert.equal(await isPortFree(port, '127.0.0.1'), false);
        } finally {
            await new Promise((resolve) => server.close(resolve));
        }

        assert.equal(await isPortFree(port, '127.0.0.1'), true);
    });
});

import assert from 'node:assert/strict';
import * as net from 'node:net';
import { describe, it } from 'node:test';
import type * as vscode from 'vscode';
import { WslAuthorityResolver } from '../src/authResolver.js';
import type { Logger } from '../src/common/logger.js';
import { WslTunnel } from '../src/server/tunnel.js';
import type { WslManager } from '../src/wsl/wslManager.js';

const logger = { trace() {}, debug() {}, info() {}, warn() {}, error() {} } as unknown as Logger;

/** A free loopback port: listen on 0, read the port, close. */
async function freePort(): Promise<number> {
  const server = net.createServer();
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const { port } = server.address() as net.AddressInfo;
  await new Promise<void>((resolve) => server.close(() => resolve()));
  return port;
}

function isListening(port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.once('error', () => resolve(true));
    server.listen(port, '127.0.0.1', () => server.close(() => resolve(false)));
  });
}

describe('WslAuthorityResolver.tunnelFactory', () => {
  it('opens no listener for a localhost connection when called the way the editor calls it', async () => {
    const resolver = new WslAuthorityResolver({} as WslManager, logger);
    const port = await freePort();
    const options = { remoteAddress: { host: 'localhost', port }, localAddressPort: port } as vscode.TunnelOptions;
    // The editor keeps the function and calls it on its own tunnel service object, not on the resolver.
    const editorTunnelService = { forwardPortProvider: resolver.tunnelFactory };
    const tunnel = await editorTunnelService.forwardPortProvider(options);
    try {
      assert.deepEqual(tunnel.localAddress, { host: 'localhost', port });
      assert.equal(await isListening(port), false);
    } finally {
      await tunnel.dispose();
    }
  });
});

describe('WslTunnel.relay', () => {
  it('releases the local port when setting up the relay fails after it started listening', async () => {
    const port = await freePort();
    const failingLogger = { ...logger, info() { throw new Error('log failed'); } } as unknown as Logger;
    await assert.rejects(WslTunnel.relay({ host: 'localhost', port }, '127.0.0.1', port, failingLogger), /log failed/);
    assert.equal(await isListening(port), false);
  });
});

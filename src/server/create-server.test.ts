import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

registerHooks({
  resolve(specifier, context, nextResolve) {
    try {
      return nextResolve(specifier, context);
    } catch (err) {
      if (!specifier.endsWith('.js')) throw err;
      return nextResolve(`${specifier.slice(0, -3)}.ts`, context);
    }
  },
});
const { createServer } = await import('./create-server.ts');
const { AuthRequiredError } = await import('../auth/token-provider.ts');

async function rpc(method: string, params: object, tokenProvider: object = {}) {
  const server = createServer({ client: {} as never, tokenProvider: tokenProvider as never });
  let deliver: (message: any) => void = () => undefined;
  const response = new Promise<any>((resolve) => (deliver = resolve));
  const transport: any = {
    start: async () => undefined,
    close: async () => undefined,
    send: async (message: unknown) => deliver(message),
  };
  await server.connect(transport);
  transport.onmessage({ jsonrpc: '2.0', id: 1, method, params });
  const { result } = await response;
  await server.close();
  return result;
}

describe('HTTP tool catalog', () => {
  it('has no local-only tools', async () => {
    // When
    const result = await rpc('tools/list', {});
    const names: string[] = result.tools.map((t: any) => t.name);
    // Then
    for (const gone of ['auth_login', 'auth_logout', 'cards_upload_media']) {
      assert.ok(!names.includes(gone), gone);
    }
    for (const kept of ['auth_status', 'cards_media_presign']) {
      assert.ok(names.includes(kept), kept);
    }
  });
});

describe('auth_status', () => {
  const status = async (getProfile: () => Promise<unknown>) => {
    const result = await rpc('tools/call', { name: 'auth_status', arguments: {} }, { getProfile });
    return [JSON.parse(result.content[0].text), result.isError];
  };
  const profile = { uid: 'u1', email: null, displayName: null };

  it('reports the profile, or why there is none', async () => {
    assert.deepEqual(await status(async () => profile), [{ authenticated: true, email: null, displayName: null }, false]);
    assert.deepEqual(await status(async () => null), [{ authenticated: false }, false]);
    assert.deepEqual(
      await status(async () => { throw new AuthRequiredError(); }),
      [{ authenticated: false }, false],
    );
    assert.deepEqual(
      await status(async () => { throw new Error('x'); }),
      [{ authenticated: false, error: 'x' }, true],
    );
    assert.deepEqual(
      await status(async () => { throw 'y'; }),
      [{ authenticated: false, error: 'y' }, true],
    );
  });
});

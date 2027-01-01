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
const { createServer } = await import('../server/create-server.ts');
const { mapToolError, textResult } = await import('./shared.ts');
const { MetraCardsApiError } = await import('../clients/metracards-api.ts');

async function listTools(): Promise<any[]> {
  const server = createServer({ client: {} as never, tokenProvider: {} as never });
  let deliver: (message: any) => void = () => undefined;
  const response = new Promise<any>((resolve) => (deliver = resolve));
  const transport: any = {
    start: async () => undefined,
    close: async () => undefined,
    send: async (message: unknown) => deliver(message),
  };
  await server.connect(transport);
  transport.onmessage({ jsonrpc: '2.0', id: 1, method: 'tools/list', params: {} });
  const { result } = await response;
  await server.close();
  return result.tools;
}

// [readOnlyHint, destructiveHint] by tool name
function expected(name: string): [boolean, boolean] {
  if (/_(list|get)$|^stats_|^auth_status$|^health_check$/.test(name)) return [true, false];
  if (/_(update|delete|delete_batch)$|^cards_generate_audio$/.test(name)) return [false, true];
  assert.match(name, /_(create|create_batch)$|^cards_media_presign$/);
  return [false, false];
}

describe('tool annotations', () => {
  it('declares title and the three hints on every tool', async () => {
    for (const tool of await listTools()) {
      const [readOnlyHint, destructiveHint] = expected(tool.name);
      assert.ok(tool.title, tool.name);
      assert.deepEqual(
        tool.annotations,
        { readOnlyHint, destructiveHint, openWorldHint: false },
        tool.name,
      );
    }
  });
});

describe('returned data', () => {
  it('drops user ids at any depth', () => {
    const { content } = textResult({ id: 'd', user_id: 'u', items: [{ userId: 'u', front: 'a' }] });
    assert.deepEqual(JSON.parse(content[0].text), { id: 'd', items: [{ front: 'a' }] });
  });

  const errorFor = (body?: string) =>
    JSON.parse(
      mapToolError(new MetraCardsApiError('boom', { statusCode: 422, body })).content[0].text,
    );

  it('keeps only code and failed from the API error body', () => {
    assert.deepEqual(errorFor('{"code":"X","failed":["c1"],"stack":"secret","user_id":"u"}'), {
      ok: false,
      error: 'boom',
      statusCode: 422,
      code: 'X',
      failed: ['c1'],
    });
  });

  it('ignores a body that is not a JSON object', () => {
    for (const body of [undefined, 'secret', 'null']) {
      assert.deepEqual(errorFor(body), { ok: false, error: 'boom', statusCode: 422 });
    }
  });
});

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { McpServer } from '@modelcontextprotocol/server';
import { MetraCardsApiClient } from '../clients/metracards-api.ts';

// Tool sources import siblings as ".js"; map them to ".ts" so tests run unbuilt.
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
const { registerCardsTools } = await import('./cards/index.ts');
const { mapToolError } = await import('./shared.ts');
const { MetraCardsApiError } = await import('../clients/metracards-api.ts');
const { AuthRequiredError } = await import('../auth/token-provider.ts');
const { MediaUploadError } = await import('../media/upload.ts');

const DECK = '11111111-1111-4111-8111-111111111111';
const SOURCE = '33333333-3333-4333-8333-333333333333';

type ToolResult = { isError?: boolean; content: { text: string }[] };

/** Calls a cards tool through the MCP protocol, with the API answered by `reply`. */
async function callTool(
  name: string,
  args: Record<string, unknown>,
  reply: { status?: number; body?: unknown } = {},
) {
  const requests: { method: string; path: string; body: unknown }[] = [];
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    requests.push({
      method: init?.method ?? 'GET',
      path: new URL(String(url)).pathname,
      body: init?.body ? JSON.parse(String(init.body)) : undefined,
    });
    return new Response(JSON.stringify(reply.body ?? {}), {
      status: reply.status ?? 200,
    });
  };

  const tokenProvider = {
    getIdToken: async () => 'token',
    clearCache: () => undefined,
  };
  const server = new McpServer({ name: 'test', version: '0' });
  registerCardsTools(
    server,
    new MetraCardsApiClient('http://api.test', tokenProvider),
    { tokenProvider: tokenProvider as never, maxMediaBytes: 1 },
  );

  let deliver: (message: unknown) => void = () => undefined;
  const response = new Promise<any>((resolve) => {
    deliver = resolve;
  });
  const transport: any = {
    start: async () => undefined,
    close: async () => undefined,
    send: async (message: unknown) => deliver(message),
  };
  await server.connect(transport);

  try {
    transport.onmessage({
      jsonrpc: '2.0',
      id: 1,
      method: name === 'tools/list' ? name : 'tools/call',
      params: name === 'tools/list' ? {} : { name, arguments: args },
    });
    const message = await response;
    return { requests, result: message.result as ToolResult & { tools: any[] } };
  } finally {
    globalThis.fetch = originalFetch;
    await server.close();
  }
}

describe('cards_create with source_card_id', () => {
  it('creates a mirror without front, back or id', async () => {
    // When
    const { requests, result } = await callTool('cards_create', {
      deck_id: DECK,
      source_card_id: SOURCE,
    });
    // Then
    assert.notEqual(result.isError, true, result.content[0].text);
    assert.deepEqual(requests, [
      {
        method: 'POST',
        path: '/flashcards',
        body: { deck_id: DECK, source_card_id: SOURCE, front: '', back: '' },
      },
    ]);
  });

  for (const missing of ['front', 'back']) {
    it(`still requires ${missing} for a regular card`, async () => {
      const args: Record<string, unknown> = { deck_id: DECK, front: 'a', back: 'b' };
      delete args[missing];
      const { requests, result } = await callTool('cards_create', args);
      assert.equal(result.isError, true);
      assert.match(result.content[0].text, new RegExp(missing));
      assert.equal(requests.length, 0);
    });
  }

  it('rejects a source_card_id that is not a UUID', async () => {
    const { requests, result } = await callTool('cards_create', {
      deck_id: DECK,
      source_card_id: 'abc',
    });
    assert.equal(result.isError, true);
    assert.equal(requests.length, 0);
  });
});

describe('cards_create_batch with source_card_id', () => {
  it('mixes originals and mirrors keeping the order', async () => {
    const { requests, result } = await callTool('cards_create_batch', {
      items: [
        { deck_id: DECK, source_card_id: SOURCE },
        { id: SOURCE, deck_id: DECK, front: 'a', back: 'b' },
      ],
    });
    assert.notEqual(result.isError, true, result.content[0].text);
    assert.deepEqual(requests[0].body, [
      { deck_id: DECK, source_card_id: SOURCE, front: '', back: '' },
      { id: SOURCE, deck_id: DECK, front: 'a', back: 'b' },
    ]);
  });

  it('requires front and back on items without source_card_id', async () => {
    const { requests, result } = await callTool('cards_create_batch', {
      items: [{ deck_id: DECK }],
    });
    assert.equal(result.isError, true);
    assert.equal(requests.length, 0);
  });

  it('advertises front and back as optional and source_card_id in the schema', async () => {
    const { result } = await callTool('tools/list', {});
    for (const name of ['cards_create', 'cards_create_batch']) {
      const schema = result.tools.find((t) => t.name === name).inputSchema;
      const item = schema.properties.items?.items ?? schema;
      assert.deepEqual(item.required, ['deck_id']);
      assert.equal(item.properties.source_card_id.format, 'uuid');
    }
  });
});

describe('tool descriptions explain inverted cards', () => {
  it('tells the client the mirror rules', async () => {
    const { result } = await callTool('tools/list', {});
    const describe_ = (name: string) =>
      result.tools.find((t) => t.name === name).description as string;

    for (const name of [
      'cards_update',
      'cards_generate_audio',
      'cards_media_presign',
      'cards_upload_media',
    ]) {
      assert.match(describe_(name), /inverted card.*read-only.*edit the original/i, name);
    }
    for (const name of ['cards_delete', 'cards_delete_batch']) {
      assert.match(describe_(name), /original also deletes its inverted card/i, name);
    }
    for (const name of ['cards_list', 'cards_get']) {
      assert.match(describe_(name), /source_card_id/, name);
    }
    const create = result.tools.find((t) => t.name === 'cards_create');
    assert.match(
      create.inputSchema.properties.source_card_id.description,
      /inverted card/i,
    );
  });
});

describe('inverted card API errors', () => {
  const reply = (code: string) => ({
    status: 422,
    body: { code, message: 'rejected', failed: [SOURCE] },
  });
  const mirrorItem = { deck_id: DECK, source_card_id: SOURCE };

  for (const [code, tool, args, hint] of [
    ['SOURCE_CARD_NOT_FOUND', 'cards_create', mirrorItem, /same deck_id/],
    ['SOURCE_CARD_NOT_FOUND', 'cards_create_batch', { items: [mirrorItem] }, /may already have been saved/],
    ['INVALID_INVERTED_CARD_ID', 'cards_create', { ...mirrorItem, id: DECK }, /Omit id/],
    ['INVERTED_CARD_READ_ONLY', 'cards_update', { id: SOURCE, front: 'x' }, /edit the original/i],
  ] as const) {
    it(`${tool} explains how to recover from ${code}`, async () => {
      const { result } = await callTool(tool, args, reply(code));
      const payload = JSON.parse(result.content[0].text);
      assert.equal(result.isError, true);
      assert.equal(payload.statusCode, 422);
      assert.match(payload.body, new RegExp(code));
      assert.match(payload.hint, hint);
    });
  }

  it('adds no hint to other API errors, even if the message quotes a code', async () => {
    const { result } = await callTool('cards_create', mirrorItem, {
      status: 422,
      body: { message: '"SOURCE_CARD_NOT_FOUND" is not allowed' },
    });
    assert.equal(result.isError, true);
    assert.equal('hint' in JSON.parse(result.content[0].text), false);
  });
});

describe('mapToolError for the other failures', () => {
  const payload = (err: unknown) => JSON.parse(mapToolError(err).content[0].text);

  it('keeps the existing envelopes', () => {
    assert.match(payload(new AuthRequiredError()).hint, /auth_login/);
    assert.equal(payload(new MediaUploadError('boom')).statusCode, null);
    assert.deepEqual(payload(new Error('x')), { ok: false, error: 'x' });
    assert.deepEqual(payload('y'), { ok: false, error: 'y' });
    assert.equal(payload(new AuthRequiredError('')).error, 'Not authenticated');
    assert.equal(payload(new MediaUploadError('boom', { statusCode: 403 })).statusCode, 403);
    assert.equal(
      mapToolError(new AuthRequiredError(), { authHint: 'h' }).content[0].text.includes('"h"'),
      true,
    );
    const offline = payload(new MetraCardsApiError('offline'));
    assert.deepEqual([offline.statusCode, offline.body, offline.hint], [null, null, undefined]);
  });
});

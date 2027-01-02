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
const { createHttpApp } = await import('./create-http-app.ts');
const { loadConfig } = await import('../config/index.ts');

async function getChallenge(token?: string): Promise<Response> {
  const config = loadConfig();
  const { app, close } = createHttpApp({
    config: { ...config, openaiAppsChallengeToken: token },
    oauthStore: {} as never,
    projectId: 'p',
    loginPageHtml: '',
  });
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  const { port } = server.address() as { port: number };
  try {
    return await fetch(`http://127.0.0.1:${port}/.well-known/openai-apps-challenge`);
  } finally {
    server.close();
    await close();
  }
}

describe('OpenAI domain verification', () => {
  it('serves the configured token as plain text', async () => {
    const response = await getChallenge('tok-123');
    assert.equal(response.status, 200);
    assert.match(response.headers.get('content-type') ?? '', /^text\/plain/);
    assert.equal(await response.text(), 'tok-123');
  });

  it('is absent without a token', async () => {
    assert.equal((await getChallenge()).status, 404);
  });
});

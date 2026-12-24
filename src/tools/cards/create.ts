import type { McpServer } from '@modelcontextprotocol/server';
import type { MetraCardsApiClient } from '../../clients/metracards-api.js';
import { cardCreateItemSchema } from '../schemas.js';
import { mapToolError, textResult } from '../shared.js';

export function registerCardsCreate(
  server: McpServer,
  client: MetraCardsApiClient,
): void {
  server.registerTool(
    'cards_create',
    {
      description: 'Create a flashcard for the authenticated user',
      inputSchema: cardCreateItemSchema,
    },
    async (input) => {
      try {
        return textResult(await client.createFlashcard(input));
      } catch (err) {
        return mapToolError(err, {
          authHint: 'On stdio call auth_login; on HTTP use OAuth Connect or Authorization: Bearer <Firebase ID token>.',
        });
      }
    },
  );
}

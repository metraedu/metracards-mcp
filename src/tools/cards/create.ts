import type { McpServer } from '@modelcontextprotocol/server';
import type { MetraCardsApiClient } from '../../clients/metracards-api.js';
import { cardCreateItemSchema, CREATE } from '../schemas.js';
import { mapToolError, textResult } from '../shared.js';

export function registerCardsCreate(
  server: McpServer,
  client: MetraCardsApiClient,
): void {
  server.registerTool(
    'cards_create',
    {
      title: 'Create flashcard',
      annotations: CREATE,
      description: 'Create a flashcard for the authenticated user',
      inputSchema: cardCreateItemSchema,
    },
    async (input) => {
      try {
        return textResult(await client.createFlashcard(input));
      } catch (err) {
        return mapToolError(err);
      }
    },
  );
}

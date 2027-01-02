import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/server';
import type { MetraCardsApiClient } from '../../clients/metracards-api.js';
import { cardCreateItemSchema, CREATE } from '../schemas.js';
import { mapToolError, textResult } from '../shared.js';

export function registerCardsCreateBatch(
  server: McpServer,
  client: MetraCardsApiClient,
): void {
  server.registerTool(
    'cards_create_batch',
    {
      title: 'Create flashcards in batch',
      annotations: CREATE,
      description:
        'Create up to 500 flashcards in one request (POST /flashcards/batch)',
      inputSchema: z.object({
        items: z.array(cardCreateItemSchema).min(1).max(500),
      }),
    },
    async ({ items }) => {
      try {
        return textResult(await client.createFlashcardsBatch(items));
      } catch (err) {
        return mapToolError(err);
      }
    },
  );
}

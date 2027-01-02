import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/server';
import type { MetraCardsApiClient } from '../../clients/metracards-api.js';
import { uuidSchema, READ } from '../schemas.js';
import { mapToolError, textResult } from '../shared.js';

export function registerCardsGet(
  server: McpServer,
  client: MetraCardsApiClient,
): void {
  server.registerTool(
    'cards_get',
    {
      title: 'Get flashcard',
      annotations: READ,
      description:
        'Get a flashcard by id. Inverted cards have source_card_id set and come with content already filled in.',
      inputSchema: z.object({ id: uuidSchema }),
    },
    async ({ id }) => {
      try {
        return textResult(await client.getFlashcard(id));
      } catch (err) {
        return mapToolError(err);
      }
    },
  );
}

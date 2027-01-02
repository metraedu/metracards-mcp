import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/server';
import type { MetraCardsApiClient } from '../../clients/metracards-api.js';
import { uuidSchema, READ } from '../schemas.js';
import { mapToolError, textResult } from '../shared.js';

export function registerDecksGet(
  server: McpServer,
  client: MetraCardsApiClient,
): void {
  server.registerTool(
    'decks_get',
    {
      title: 'Get deck',
      annotations: READ,
      description: 'Get a deck by id (includes detail fields from the API)',
      inputSchema: z.object({ id: uuidSchema }),
    },
    async ({ id }) => {
      try {
        return textResult(await client.getDeck(id));
      } catch (err) {
        return mapToolError(err);
      }
    },
  );
}

import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/server';
import type { MetraCardsApiClient } from '../../clients/metracards-api.js';
import { uuidSchema, READ } from '../schemas.js';
import { mapToolError, textResult } from '../shared.js';

export function registerReviewsList(
  server: McpServer,
  client: MetraCardsApiClient,
): void {
  server.registerTool(
    'reviews_list',
    {
      title: 'List reviews',
      annotations: READ,
      description:
        'List review history for the authenticated user (optional card_id / since)',
      inputSchema: z.object({
        card_id: uuidSchema.optional(),
        since: z.string().min(1).optional(),
      }),
    },
    async ({ card_id, since }) => {
      try {
        return textResult(await client.listReviews({ card_id, since }));
      } catch (err) {
        return mapToolError(err);
      }
    },
  );
}

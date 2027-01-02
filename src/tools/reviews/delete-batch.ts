import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/server';
import type { MetraCardsApiClient } from '../../clients/metracards-api.js';
import { uuidSchema, CHANGE } from '../schemas.js';
import { mapToolError, textResult } from '../shared.js';

export function registerReviewsDeleteBatch(
  server: McpServer,
  client: MetraCardsApiClient,
): void {
  server.registerTool(
    'reviews_delete_batch',
    {
      title: 'Delete reviews in batch',
      annotations: CHANGE,
      description: 'Soft-delete up to 500 reviews by id (POST /reviews/batch/delete)',
      inputSchema: z.object({
        ids: z.array(uuidSchema).min(1).max(500),
      }),
    },
    async ({ ids }) => {
      try {
        return textResult(await client.deleteReviewsBatch(ids));
      } catch (err) {
        return mapToolError(err);
      }
    },
  );
}

import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/server';
import type { MetraCardsApiClient } from '../../clients/metracards-api.js';
import { reviewCreateItemSchema, CREATE } from '../schemas.js';
import { mapToolError, textResult } from '../shared.js';

export function registerReviewsCreateBatch(
  server: McpServer,
  client: MetraCardsApiClient,
): void {
  server.registerTool(
    'reviews_create_batch',
    {
      title: 'Create reviews in batch',
      annotations: CREATE,
      description: 'Create up to 500 reviews in one request (POST /reviews/batch)',
      inputSchema: z.object({
        items: z.array(reviewCreateItemSchema).min(1).max(500),
      }),
    },
    async ({ items }) => {
      try {
        return textResult(await client.createReviewsBatch(items));
      } catch (err) {
        return mapToolError(err);
      }
    },
  );
}

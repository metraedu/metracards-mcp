import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/server';
import type { MetraCardsApiClient } from '../../clients/metracards-api.js';
import { uuidSchema, READ } from '../schemas.js';
import { mapToolError, textResult } from '../shared.js';

export function registerReviewsGet(
  server: McpServer,
  client: MetraCardsApiClient,
): void {
  server.registerTool(
    'reviews_get',
    {
      title: 'Get review',
      annotations: READ,
      description: 'Get a review by id',
      inputSchema: z.object({ id: uuidSchema }),
    },
    async ({ id }) => {
      try {
        return textResult(await client.getReview(id));
      } catch (err) {
        return mapToolError(err);
      }
    },
  );
}

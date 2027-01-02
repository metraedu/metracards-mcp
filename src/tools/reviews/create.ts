import type { McpServer } from '@modelcontextprotocol/server';
import type { MetraCardsApiClient } from '../../clients/metracards-api.js';
import { reviewCreateItemSchema, CREATE } from '../schemas.js';
import { mapToolError, textResult } from '../shared.js';

export function registerReviewsCreate(
  server: McpServer,
  client: MetraCardsApiClient,
): void {
  server.registerTool(
    'reviews_create',
    {
      title: 'Create review',
      annotations: CREATE,
      description:
        'Record a review (again|hard|good|easy) for a flashcard; may update spaced-repetition fields server-side',
      inputSchema: reviewCreateItemSchema,
    },
    async (input) => {
      try {
        return textResult(await client.createReview(input));
      } catch (err) {
        return mapToolError(err);
      }
    },
  );
}

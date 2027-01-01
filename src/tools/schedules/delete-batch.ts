import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/server';
import type { MetraCardsApiClient } from '../../clients/metracards-api.js';
import { uuidSchema, CHANGE } from '../schemas.js';
import { mapToolError, textResult } from '../shared.js';

export function registerSchedulesDeleteBatch(
  server: McpServer,
  client: MetraCardsApiClient,
): void {
  server.registerTool(
    'schedules_delete_batch',
    {
      title: 'Delete review schedules in batch',
      annotations: CHANGE,
      description:
        'Soft-delete up to 500 review schedules (POST /review-schedules/batch/delete)',
      inputSchema: z.object({
        ids: z.array(uuidSchema).min(1).max(500),
      }),
    },
    async ({ ids }) => {
      try {
        return textResult(await client.deleteReviewSchedulesBatch(ids));
      } catch (err) {
        return mapToolError(err);
      }
    },
  );
}

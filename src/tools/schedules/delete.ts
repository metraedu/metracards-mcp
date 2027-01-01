import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/server';
import type { MetraCardsApiClient } from '../../clients/metracards-api.js';
import { uuidSchema, CHANGE } from '../schemas.js';
import { mapToolError, textResult } from '../shared.js';

export function registerSchedulesDelete(
  server: McpServer,
  client: MetraCardsApiClient,
): void {
  server.registerTool(
    'schedules_delete',
    {
      title: 'Delete review schedule',
      annotations: CHANGE,
      description:
        'Soft-delete a review schedule by id (API: DELETE /review-schedules/{id})',
      inputSchema: z.object({ id: uuidSchema }),
    },
    async ({ id }) => {
      try {
        return textResult(await client.deleteReviewSchedule(id));
      } catch (err) {
        return mapToolError(err);
      }
    },
  );
}

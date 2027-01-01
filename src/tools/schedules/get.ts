import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/server';
import type { MetraCardsApiClient } from '../../clients/metracards-api.js';
import { uuidSchema, READ } from '../schemas.js';
import { mapToolError, textResult } from '../shared.js';

export function registerSchedulesGet(
  server: McpServer,
  client: MetraCardsApiClient,
): void {
  server.registerTool(
    'schedules_get',
    {
      title: 'Get review schedule',
      annotations: READ,
      description: 'Get a review schedule by id (API: GET /review-schedules/{id})',
      inputSchema: z.object({ id: uuidSchema }),
    },
    async ({ id }) => {
      try {
        return textResult(await client.getReviewSchedule(id));
      } catch (err) {
        return mapToolError(err);
      }
    },
  );
}

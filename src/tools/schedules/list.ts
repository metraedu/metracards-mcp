import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/server';
import type { MetraCardsApiClient } from '../../clients/metracards-api.js';
import { mapToolError, textResult } from '../shared.js';
import { READ } from '../schemas.js';

export function registerSchedulesList(
  server: McpServer,
  client: MetraCardsApiClient,
): void {
  server.registerTool(
    'schedules_list',
    {
      title: 'List review schedules',
      annotations: READ,
      description:
        'List review reminder schedules (API: GET /review-schedules)',
      inputSchema: z.object({
        since: z.string().min(1).optional(),
      }),
    },
    async ({ since }) => {
      try {
        return textResult(await client.listReviewSchedules(since));
      } catch (err) {
        return mapToolError(err);
      }
    },
  );
}

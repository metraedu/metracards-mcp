import type { McpServer } from '@modelcontextprotocol/server';
import type { MetraCardsApiClient } from '../../clients/metracards-api.js';
import { scheduleUpsertItemSchema, CREATE } from '../schemas.js';
import { mapToolError, textResult } from '../shared.js';

export function registerSchedulesCreate(
  server: McpServer,
  client: MetraCardsApiClient,
): void {
  server.registerTool(
    'schedules_create',
    {
      title: 'Create review schedule',
      annotations: CREATE,
      description:
        'Create a review schedule (id + HH:mm time + days_of_week 1-7 CSV or int array). API: POST /review-schedules',
      inputSchema: scheduleUpsertItemSchema,
    },
    async (input) => {
      try {
        return textResult(await client.createReviewSchedule(input));
      } catch (err) {
        return mapToolError(err);
      }
    },
  );
}

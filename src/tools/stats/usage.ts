import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/server';
import type { MetraCardsApiClient } from '../../clients/metracards-api.js';
import { mapToolError, textResult } from '../shared.js';
import { READ } from '../schemas.js';

export function registerStatsUsage(
  server: McpServer,
  client: MetraCardsApiClient,
): void {
  server.registerTool(
    'stats_usage',
    {
      title: 'Get usage stats',
      annotations: READ,
      description:
        'Get card count and media storage usage vs account limits (GET /users/usage-stats)',
      inputSchema: z.object({}),
    },
    async () => {
      try {
        return textResult(await client.getUsageStats());
      } catch (err) {
        return mapToolError(err);
      }
    },
  );
}

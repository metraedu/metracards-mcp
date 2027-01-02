import { McpServer } from '@modelcontextprotocol/server';
import * as z from 'zod/v4';
import type { MetraCardsApiClient } from '../clients/metracards-api.js';
import { mapToolError, textResult } from './shared.js';
import { READ } from './schemas.js';

export function registerHealthCheck(
  server: McpServer,
  client: MetraCardsApiClient,
): void {
  server.registerTool(
    'health_check',
    {
      title: 'Check service health',
      annotations: READ,
      description: 'Check whether MetraCards API is healthy',
      inputSchema: z.object({}),
    },
    async () => {
      try {
        return textResult(await client.getHealth());
      } catch (err) {
        return mapToolError(err);
      }
    },
  );
}

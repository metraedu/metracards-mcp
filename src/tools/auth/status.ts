import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/server';
import { AuthRequiredError } from '../../auth/token-provider.js';
import { textResult } from '../shared.js';
import type { TokenProvider } from '../../auth/token-provider.js';
import { READ } from '../schemas.js';

export function registerAuthStatus(
  server: McpServer,
  tokenProvider: TokenProvider,
): void {
  server.registerTool(
    'auth_status',
    {
      title: 'Check sign-in status',
      annotations: READ,
      description:
        'Show whether MetraCards MCP has an authenticated user',
      inputSchema: z.object({}),
    },
    async () => {
      try {
        const profile = await tokenProvider.getProfile();
        if (!profile) {
          return textResult({ authenticated: false });
        }
        return textResult({
          authenticated: true,
          email: profile.email,
          displayName: profile.displayName,
        });
      } catch (err) {
        if (err instanceof AuthRequiredError) {
          return textResult({ authenticated: false });
        }
        const message = err instanceof Error ? err.message : String(err);
        return textResult({ authenticated: false, error: message }, true);
      }
    },
  );
}

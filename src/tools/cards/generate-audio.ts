import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/server';
import type { MetraCardsApiClient } from '../../clients/metracards-api.js';
import { MIRROR_READ_ONLY, uuidSchema } from '../schemas.js';
import { mapToolError, textResult } from '../shared.js';

export function registerCardsGenerateAudio(
  server: McpServer,
  client: MetraCardsApiClient,
): void {
  server.registerTool(
    'cards_generate_audio',
    {
      description:
        'Generate TTS audio server-side and attach it to the flashcard (updates audio_file_url/audio_file_size on the given side). ' +
        MIRROR_READ_ONLY,
      inputSchema: z.object({
        flashcard_id: uuidSchema,
        side: z.enum(['front', 'back']),
        text: z.string().min(1),
        language: z.string().min(1),
      }),
    },
    async ({ flashcard_id, side, text, language }) => {
      try {
        const updated = await client.generateAudio({
          flashcardId: flashcard_id,
          side,
          text,
          language,
        });
        return textResult(updated as Record<string, unknown>);
      } catch (err) {
        return mapToolError(err, {
          authHint:
            'On stdio call auth_login; on HTTP use OAuth Connect or Authorization: Bearer <Firebase ID token>.',
        });
      }
    },
  );
}

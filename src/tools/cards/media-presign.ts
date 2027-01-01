import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/server';
import type { MetraCardsApiClient } from '../../clients/metracards-api.js';
import { createFlashcardMediaPresign } from '../../media/presign.js';
import { MIRROR_READ_ONLY, fileExtensionSchema, uuidSchema, CREATE } from '../schemas.js';
import { mapToolError, textResult } from '../shared.js';
import type { CardsToolDeps } from './deps.js';

export function registerCardsMediaPresign(
  server: McpServer,
  client: MetraCardsApiClient,
  deps: CardsToolDeps,
): void {
  server.registerTool(
    'cards_media_presign',
    {
      title: 'Get media upload URL',
      annotations: CREATE,
      description:
        'Get a presigned PUT URL to upload flashcard media from the caller machine, without sending base64 through the context. Upload the file with curl, then attach it with cards_update using the returned url_field/size_field. ' +
        MIRROR_READ_ONLY,
      inputSchema: z.object({
        flashcard_id: uuidSchema,
        side: z.enum(['front', 'back']),
        kind: z.enum(['audio', 'image']),
        file_extension: fileExtensionSchema,
      }),
    },
    async ({ flashcard_id, side, kind, file_extension }) => {
      try {
        const uid = await deps.tokenProvider.getUid();
        return textResult(
          await createFlashcardMediaPresign({
            client,
            uid,
            flashcardId: flashcard_id,
            side,
            kind,
            fileExtension: file_extension,
          }),
        );
      } catch (err) {
        return mapToolError(err);
      }
    },
  );
}

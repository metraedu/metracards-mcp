import { z } from 'zod';

export const uuidSchema = z.uuid();

export const fileExtensionSchema = z.string().regex(/^\.?[A-Za-z0-9]{1,8}$/).optional();

export const colorSchema = z
  .string()
  .regex(/^[0-9A-Fa-f]{8}$/, 'color must be 8 hex chars (ARGB)');

export const mediaFieldsSchema = {
  audio_file_url: z.string().nullable().optional(),
  image_file_url: z.string().nullable().optional(),
  back_audio_file_url: z.string().nullable().optional(),
  back_image_file_url: z.string().nullable().optional(),
  audio_file_size: z.number().int().optional(),
  image_file_size: z.number().int().optional(),
  back_audio_file_size: z.number().int().optional(),
  back_image_file_size: z.number().int().optional(),
};

export const reviewResponseSchema = z.enum(['again', 'hard', 'good', 'easy']);

export const hhMmSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'time must be HH:mm (24h)');

export const daysOfWeekSchema = z.union([
  z.string().min(1),
  z.array(z.number().int().min(1).max(7)).min(1),
]);

export const reviewCreateItemSchema = z.object({
  id: uuidSchema.optional(),
  card_id: uuidSchema,
  response: reviewResponseSchema,
  reviewed_at: z.string().optional(),
});

export const scheduleUpsertItemSchema = z.object({
  id: uuidSchema,
  time: hhMmSchema,
  days_of_week: daysOfWeekSchema,
  enabled: z.boolean().optional(),
});

export const deckCreateItemSchema = z.object({
  id: uuidSchema.optional(),
  name: z.string().min(1),
  description: z.string().nullable().optional(),
  color: colorSchema.optional(),
  daily_new_cards_limit: z.number().int().min(1).optional(),
});

const hints = (readOnlyHint: boolean, destructiveHint: boolean) => ({
  readOnlyHint,
  destructiveHint,
  // Every tool only touches the signed-in user's own MetraCards account.
  openWorldHint: false,
});
export const READ = hints(true, false);
export const CREATE = hints(false, false);
export const CHANGE = hints(false, true);

export const MIRROR_READ_ONLY =
  'Content of an inverted card (source_card_id set) is read-only: edit the original instead.';

export const MIRROR_DELETE =
  'Deleting the original also deletes its inverted card; deleting the inverted card keeps the original.';

export const cardCreateItemSchema = z
  .object({
    id: uuidSchema.optional(),
    deck_id: uuidSchema,
    source_card_id: uuidSchema
      .optional()
      .describe(
        'Original card id. Creates its inverted card (front and back swapped): omit front, back, media and id.',
      ),
    front: z.string().optional(),
    back: z.string().optional(),
    category: z.string().nullable().optional(),
    ...mediaFieldsSchema,
  })
  .superRefine((card, ctx) => {
    if (card.source_card_id) return;
    for (const side of ['front', 'back'] as const) {
      if (card[side] === undefined) {
        ctx.addIssue({
          code: 'custom',
          path: [side],
          message: `${side} is required without source_card_id`,
        });
      }
    }
  })
  // The API ignores content on a mirror but still expects both strings.
  .transform((card) => ({
    ...card,
    front: card.front ?? '',
    back: card.back ?? '',
  }));

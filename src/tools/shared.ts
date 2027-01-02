import { AuthRequiredError } from '../auth/token-provider.js';
import { MetraCardsApiError } from '../clients/metracards-api.js';

const BATCH_NOTE =
  'In a batch, cards other than the ones listed in `failed` may already have been saved.';

// Keyed by the `code` the API returns in the error body.
const API_ERROR_HINTS = {
  SOURCE_CARD_NOT_FOUND: `source_card_id must be an existing card of yours, not deleted, not itself inverted, in the same deck_id. ${BATCH_NOTE}`,
  INVALID_INVERTED_CARD_ID: `Omit id: the API derives it from source_card_id. ${BATCH_NOTE}`,
  INVERTED_CARD_READ_ONLY:
    'Inverted cards are read-only: edit the original, whose id is the source_card_id returned by cards_get.',
};

// Internal account ids are of no use to the model.
const dropUserIds = (key: string, value: unknown) =>
  key === 'user_id' || key === 'userId' ? undefined : value;

// Only these fields of the API error body are safe and useful to return.
function publicErrorFields(body?: string) {
  try {
    const { code, failed } = JSON.parse(body ?? '') ?? {};
    return { code, failed };
  } catch {
    return {};
  }
}

export function textResult(payload: unknown, isError = false) {
  return {
    isError,
    content: [
      { type: 'text' as const, text: JSON.stringify(payload, dropUserIds, 2) },
    ],
  };
}

export function mapToolError(err: unknown) {
  if (err instanceof AuthRequiredError) {
    return textResult(
      {
        ok: false,
        error: err.message || 'Not authenticated',
        hint: 'Reconnect MetraCards with OAuth.',
      },
      true,
    );
  }
  if (err instanceof MetraCardsApiError) {
    const hint = Object.entries(API_ERROR_HINTS).find(([code]) =>
      err.body?.includes(`"${code}"`),
    )?.[1];
    return textResult(
      {
        ok: false,
        error: err.message,
        statusCode: err.statusCode ?? null,
        ...publicErrorFields(err.body),
        hint,
      },
      true,
    );
  }
  const message = err instanceof Error ? err.message : String(err);
  return textResult({ ok: false, error: message }, true);
}

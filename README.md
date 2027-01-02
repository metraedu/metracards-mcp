# MetraCards MCP

MCP server for [MetraCards](https://metraedu.com.br). Create and manage decks and flashcards from Cursor, Claude Desktop, Claude Code, or ChatGPT.

You need a MetraCards account (the same Google or Apple login used in the app and website).

## Contents

- [Tools](#tools)
- [Inverted cards](#inverted-cards)
- [Remote HTTP](#remote-http)
- [Upload media without base64](#upload-media-without-base64)
- [Check that it works](#check-that-it-works)
- [Troubleshooting](#troubleshooting)
- [License](#license)

## Tools

| Tool | API / behavior |
|------|----------------|
| `health_check` | `GET /health`. No auth at the API; HTTP transport requires Connect or Bearer. |
| `auth_status` | Check whether a uid/token is available via `TokenProvider` for the current request. |
| `decks_list` | `GET /decks` (auth; optional `since`) |
| `decks_get` | `GET /decks/{id}` (auth) |
| `decks_create` | `POST /decks` (auth) |
| `decks_update` | `PUT /decks/{id}` (auth) |
| `decks_delete` | `DELETE /decks/{id}` (auth) |
| `cards_list` | `GET /flashcards` (auth; optional `deck_id`, `since`) |
| `cards_get` | `GET /flashcards/{id}` (auth) |
| `cards_create` | `POST /flashcards` (auth). With `source_card_id` it creates the [inverted card](#inverted-cards). |
| `cards_update` | `PUT /flashcards/{id}` (auth) |
| `cards_delete` | `DELETE /flashcards/{id}` (auth) |
| `cards_media_presign` | `POST /s3/presigned-url` (auth). Returns a presigned PUT URL plus the flashcard fields to set, so the file never becomes base64 in the context. |
| `cards_generate_audio` | `POST /flashcards/{id}/audio` (auth; `side`, `text`, `language`). The API generates the TTS, stores the mp3 in S3 and attaches it to the flashcard; returns the updated flashcard. |
| `reviews_list` | `GET /reviews` (auth; optional `card_id`, `since`) |
| `reviews_get` | `GET /reviews/{id}` (auth) |
| `reviews_create` | `POST /reviews` (auth) |
| `reviews_delete` | `DELETE /reviews/{id}` (auth; soft-delete) |
| `reviews_create_batch` | `POST /reviews/batch` (auth; 1–500) |
| `reviews_delete_batch` | `POST /reviews/batch/delete` (auth; 1–500 ids) |
| `schedules_list` | `GET /review-schedules` (auth; optional `since`) |
| `schedules_get` | `GET /review-schedules/{id}` (auth) |
| `schedules_create` | `POST /review-schedules` (auth) |
| `schedules_update` | `PUT /review-schedules/{id}` (auth) |
| `schedules_delete` | `DELETE /review-schedules/{id}` (auth; soft-delete) |
| `schedules_create_batch` | `POST /review-schedules/batch` (auth; 1–500) |
| `schedules_delete_batch` | `POST /review-schedules/batch/delete` (auth; 1–500 ids) |
| `decks_create_batch` | `POST /decks/batch` (auth; 1–100) |
| `decks_delete_batch` | `POST /decks/batch/delete` (auth; 1–100 ids; cascade deletes flashcards, review history, and media) |
| `cards_create_batch` | `POST /flashcards/batch` (auth; 1–500; items accept `source_card_id`) |
| `cards_delete_batch` | `POST /flashcards/batch/delete` (auth; 1–500 ids) |
| `stats_usage` | `GET /users/usage-stats` (auth) |
| `stats_activity` | `GET /activity` (auth; optional `months` 1–24, default 12) |

Typical flow: authenticate, pick or create a deck, create a card, call `cards_media_presign`, then optionally `cards_generate_audio`.

## Inverted cards

An inverted card mirrors an original with front and back swapped. It has its own id and review schedule but no content of its own: the API fills it in from the original on every read.

```jsonc
// cards_create: no front, back, media or id
{ "deck_id": "<deck of the original>", "source_card_id": "<original card id>" }
```

| Action | Result |
|--------|--------|
| Create | The API derives the id from `source_card_id`, so there is at most one per original. |
| Edit content (`cards_update`) or generate audio | Rejected with `INVERTED_CARD_READ_ONLY`. Edit the original; the inverted card follows. |
| Delete the original | Deletes both. |
| Delete the inverted card | The original is kept. |

| Error code | Cause |
|------------|-------|
| `SOURCE_CARD_NOT_FOUND` | The original is missing, deleted, in another deck, not yours, or is itself inverted. |
| `INVALID_INVERTED_CARD_ID` | An `id` other than the derived one was sent. Omit `id`. |
| `INVERTED_CARD_READ_ONLY` | Content was sent to an inverted card, or audio generation was requested for it. |

A batch is not a transaction: when one item is rejected (its id is listed in `failed`), others may already have been saved.

---

## Remote HTTP

URL: `https://mcp.metracards.com/mcp`

No local build required. Sign in with MetraCards in the browser when the client asks.

### Standard config (Claude Desktop via mcp-remote)

Settings → Developer → Edit Config (`claude_desktop_config.json`):

- macOS: `~/Library/Application Support/Claude/claude_desktop_config.json`
- Windows: `%APPDATA%\Claude\claude_desktop_config.json`

```json
{
  "mcpServers": {
    "metracards": {
      "command": "npx",
      "args": [
        "-y",
        "mcp-remote",
        "https://mcp.metracards.com/mcp",
        "--transport",
        "http-only"
      ]
    }
  }
}
```

Requires Node.js. Fully quit Claude Desktop and reopen. Closing the window alone is not enough.

### Claude Desktop (Connectors UI)

1. Customize → Connectors → Add custom connector
2. URL: `https://mcp.metracards.com/mcp`
3. Connect → sign in to MetraCards
4. In a chat: + → Connectors → enable MetraCards

No Client ID or Secret required. Most free plans allow one custom connector.

### Claude Code

```bash
claude mcp add --transport http metracards https://mcp.metracards.com/mcp
```

Then `/mcp` in Claude Code and finish browser login if prompted.

Project scope (writes `.mcp.json`):

```bash
claude mcp add --transport http metracards --scope project \
  https://mcp.metracards.com/mcp
```

### Cursor (HTTP)

`~/.cursor/mcp.json` or project `.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "metracards": {
      "url": "https://mcp.metracards.com/mcp"
    }
  }
}
```

Or Settings → MCP → add the same URL. Complete OAuth when Cursor prompts.

### ChatGPT

1. Enable Developer mode (Settings → Apps & Connectors → Advanced, or similar)
2. Create connector / app
3. MCP URL: `https://mcp.metracards.com/mcp`
4. Authentication: OAuth
5. Sign in to MetraCards, then enable the connector in a chat

---

## Upload media without base64

The server has no access to your disk. The presign flow sends the bytes
straight from your machine to S3:

```bash
# 1. cards_media_presign { flashcard_id, side: "front", kind: "audio", file_extension: "mp3" }
# 2. upload the file yourself
curl --fail --upload-file clip.mp3 -H "Content-Type: audio/mpeg" "<url>"
# 3. cards_update { id, audio_file_url: "<key>", audio_file_size: <stat -f%z clip.mp3> }
```

The response carries `url_field` and `size_field`, so you do not have to work
out the `back_` prefix yourself. The URL is short-lived: do not log or share it.

---

## Check that it works

Ask:

- *Am I signed in to MetraCards?* or call `auth_status`
- *List my decks.*
- *Create a test deck called MCP Trial.*

If your decks appear, you are set up correctly.

---

## Troubleshooting

| Problem | Fix |
|---------|-----|
| `npx` not found (Claude Desktop via `mcp-remote`) | Install Node 20+ and ensure it is on PATH; on macOS GUI apps may need the full path |
| Invalid JSON / server ignored | Trailing commas in the JSON break the whole `mcpServers` file. Validate it. |
| Not authenticated | Reconnect MetraCards from the client and sign in again |

## License

MIT. See [LICENSE](LICENSE).

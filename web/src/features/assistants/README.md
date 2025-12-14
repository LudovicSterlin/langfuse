# Assistant Feature

User-scoped chat assistant with LLM integration. Accessible via `/assistant` page.

## Database Schema

### Tables

**Conversation**
| Column    | Type     | Description                              |
|-----------|----------|------------------------------------------|
| id        | String   | Primary key (CUID)                       |
| userId    | String   | User who owns the conversation           |
| name      | String?  | Auto-generated from first message        |
| startedAt | DateTime | When conversation was created            |

**Message**
| Column         | Type       | Description                          |
|----------------|------------|--------------------------------------|
| id             | String     | Primary key (CUID)                   |
| conversationId | String     | FK to Conversation (cascade delete)  |
| sender         | SenderType | USER or ASSISTANT                    |
| content        | String     | Message text                         |
| timestamp      | DateTime   | When message was sent                |

Migration: `packages/shared/prisma/migrations/20251209101010_add_assistant_conversations_and_messages/`

## API (tRPC)

Router: `web/src/features/assistants/server/assistantRouter.ts`

| Procedure     | Type     | Description                              |
|---------------|----------|------------------------------------------|
| `create`      | mutation | Create new conversation                  |
| `all`         | query    | List user's conversations with pagination|
| `byId`        | query    | Get conversation with messages           |
| `sendMessage` | mutation | Send message, get LLM reply              |
| `delete`      | mutation | Delete conversation (cascades messages)  |

## LLM Integration

- Uses `fetchLLMCompletion` from `@langfuse/shared/src/server`
- Provider: Google AI Studio (`LLMAdapter.GoogleAIStudio`)
- Model: `gemini-2.5-flash-lite`
- Langfuse tracing with `sessionId` to group conversation messages

## Environment Variables

```env
ASSISTANT_DEFAULT_API_KEY=your-api-key  # Required for LLM responses

# Optional: For Langfuse tracing
LANGFUSE_AI_FEATURES_SECRET_KEY=...
LANGFUSE_AI_FEATURES_PUBLIC_KEY=...
LANGFUSE_AI_FEATURES_HOST=...
```

## Running Locally

```bash
pnpm run dev:web
# Navigate to http://localhost:3000/assistant
# Login: demo@langfuse.com / password
```

## Testing

```bash
# Backend tests (Jest)
cd web && pnpm test -- --testPathPattern="assistant-trpc"

# Component tests (Jest)
cd web && pnpm test-client --testPathPattern="assistant"

# E2E tests (Playwright)
cd web && pnpm exec playwright test assistant.spec.ts
```

## API Documentation (Fern)

- Spec: `fern/apis/server/definition/conversations.yml`
- Types: `fern/apis/server/definition/commons.yml` (Conversation, Message, SenderType)

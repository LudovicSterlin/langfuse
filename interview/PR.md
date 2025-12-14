# Assistant Feature - Pull Request Summary

## Overview

This PR implements a new **Assistant** feature for Langfuse - a user-scoped chat interface with LLM integration that allows users to have conversations with an AI assistant.

**Access**: `/assistant` (requires authentication)

---

## Changes Made

### 1. Data Model

**New tables** added via Prisma migration:

| Table           | Fields                                                    | Purpose                    |
| --------------- | --------------------------------------------------------- | -------------------------- |
| `conversations` | `id`, `user_id`, `name`, `started_at`                     | Stores chat conversations  |
| `messages`      | `id`, `conversation_id`, `sender`, `content`, `timestamp` | Stores individual messages |

**Key schema decisions**:

- `SenderType` enum (`USER`, `ASSISTANT`) for type-safe message attribution
- `name` field auto-populated from first message (truncated to 50 chars)
- Foreign key with `CASCADE` delete for automatic message cleanup
- **Indexes**:
  - `conversations_user_id_started_at_idx` - optimized conversation listing by user
  - `messages_conversation_id_timestamp_idx` - optimized message history retrieval

**Migration file**: `packages/shared/prisma/migrations/20251209101010_add_assistant_conversations_and_messages/`

### 2. API Endpoints (tRPC)

| Procedure     | Type     | Input                         | Description                        |
| ------------- | -------- | ----------------------------- | ---------------------------------- |
| `create`      | mutation | `{}`                          | Create new conversation            |
| `all`         | query    | `{ limit?, page? }`           | List user's conversations          |
| `byId`        | query    | `{ conversationId }`          | Get conversation with messages     |
| `sendMessage` | mutation | `{ conversationId, content }` | Send message, receive LLM reply    |
| `delete`      | mutation | `{ conversationId }`          | Delete conversation (with cascade) |

**Router file**: `web/src/features/assistants/server/assistantRouter.ts`

### 3. LLM Integration

- Uses `fetchLLMCompletion` from `@langfuse/shared/src/server`
- Model: `gemini-2.5-flash-lite` via Google AI Studio
- Langfuse tracing with `sessionId` to group conversation messages
- Configurable via `ASSISTANT_DEFAULT_API_KEY` environment variable

### 4. Frontend Components

```
web/src/features/assistants/
├── page/
│   └── index.tsx           # Main page, state management
├── components/
│   ├── ConversationList.tsx   # Sidebar with conversation list
│   ├── ChatView.tsx           # Message display + input
│   ├── ChatMessage.tsx        # Individual message bubble
│   └── ChatInput.tsx          # Textarea with Enter-to-send
└── server/
    └── assistantRouter.ts     # tRPC router
```

**UX Features**:

- Optimistic updates (user message appears immediately)
- "Assistant is typing..." loading indicator
- Enter to send, Shift+Enter for newline
- Delete confirmation dialog (shadcn/ui AlertDialog)
- Auto-focus on input after sending
- Conversation naming from first message

---

## Running Locally

### Prerequisites

```bash
pnpm run infra:dev:up        # Start Docker (PostgreSQL, Redis, etc.)
cd packages/shared && pnpm run db:reset   # Reset and seed database
```

### Start Development Server

```bash
pnpm run dev:web
```

### Access the Feature

1. Navigate to `http://localhost:3000/assistant`
2. Login with `demo@langfuse.com` / `password`
3. Click "New Conversation" and start chatting

### Environment Variables

```bash
ASSISTANT_DEFAULT_API_KEY=your-google-ai-studio-key  # Required for LLM responses
```

---

## Testing

### Backend Tests (Jest)

```bash
cd web && pnpm test -- --testPathPattern="assistant-trpc"
```

**Coverage**: conversation CRUD, user isolation, message storage, ownership verification, cascade delete

### Component Tests (Jest + React Testing Library)

```bash
cd web && pnpm test-client --testPathPattern="assistant"
```

**Coverage**: ChatInput, ChatMessage, ChatView, ConversationList components

### E2E Tests (Playwright)

```bash
cd web && pnpm exec playwright test assistant.spec.ts
```

**Coverage**: Full flow - login, create conversation, send messages, verify naming, delete

---

## Design Decisions & Trade-offs

| Decision                   | Rationale                                                     |
| -------------------------- | ------------------------------------------------------------- |
| **tRPC over REST**         | Follows Langfuse patterns for UI features; type-safe          |
| **User-scoped**            | Assistant works across all projects for a user                |
| **authenticatedProcedure** | Simpler auth model vs. project-scoped                         |
| **Optimistic updates**     | Better UX, no visual flicker when sending                     |
| **First-message naming**   | Simple auto-naming; LLM-generated names as future improvement |

### Alternative Considered: Organization-scoped

After deeper exploration of Langfuse architecture, organization-scoped might be better:

- Aligns with org-based feature activation patterns
- Smoother UX with existing sidebar navigation
- Would require migration if changed later

---

## Future Improvements

### Features

- [ ] Search conversations by content
- [ ] Rename conversations manually
- [ ] Mobile-responsive sidebar
- [ ] Allow user to choose assistant model
- [ ] Reuse user's existing Langfuse API keys
- [ ] MCP-like tools to access user's Langfuse project data
- [ ] LLM-generated conversation names

### Security

- [ ] Public REST API endpoints (currently tRPC only)
- [ ] Rate limiting on sendMessage
- [ ] `canCreateConversations` permission check
- [ ] Input sanitization

### Performance

- [ ] Pagination / infinite scroll for conversations
- [ ] Virtual scrolling for long message histories
- [ ] Queue LLM calls via BullMQ worker
- [ ] Redis caching for hot conversations

### Refactor

- [ ] `assistantRouter` -> rename to `conversations: conversationsRouter`
- [ ] Use/Inspire more on ChatMessageRole/Type

### E2E tests

- [ ] Remove waitForTimeout usage
- [ ] Check history loading when switching convs

---

## Files Modified

```
packages/shared/prisma/
├── migrations/20251209101010_.../migration.sql
└── schema.prisma

web/src/
├── features/assistants/
│   ├── server/assistantRouter.ts
│   ├── page/index.tsx
│   ├── components/
│   │   ├── ConversationList.tsx
│   │   ├── ChatView.tsx
│   │   ├── ChatMessage.tsx
│   │   └── ChatInput.tsx
│   └── README.md
├── pages/assistant.tsx
├── server/api/root.ts
├── __tests__/
│   ├── assistant.clienttest.tsx
│   └── async/assistant-trpc.servertest.ts
├── __e2e__/assistant.spec.ts
└── components/layouts/routes.tsx

fern/apis/server/definition/conversations.yml
```

---

## Documentation

- **Feature README**: `web/src/features/assistants/README.md`
- **Fern API Spec**: `fern/apis/server/definition/conversations.yml`
- **OpenAPI Spec**: Auto-generated at `web/public/generated/api/openapi.yml`

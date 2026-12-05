# CHAT-001: List conversations


## Outcome and scope

The user sees authorized conversations ordered by activity.

## Requirements

- Authorize access according to the actor and resource visibility; private data is visible only to permitted users.
- Present the relevant result and actionable loading, empty, validation and failure states in the owning client.
- Persist changes through the owning backend; reject invalid or unauthorized requests without partial effects.
- Messages is marked "soon" in apps/web: header, mobile nav and profile Message entry points are disabled, and `/chat/*` redirects to `/`.
- Conversations contain messages; swap proposals and deal management live on dedicated deal pages. A conversation may link to a deal.

## Acceptance and verification

- The stated outcome succeeds for an eligible actor and is denied for unauthorized access.
- At narrow mobile widths, the disabled Messages entry shows its centered, wrapping label below the chat icon. The icon aligns with the other navigation icons in English and Arabic.
- Verify input and failure handling and the existing behavior through focused backend and client tests appropriate to the scenario.

Existing evidence pointer: apps/api ConversationsController.index. This pointer is not a fresh implementation audit.

## UI Page Used
- N/A — no dedicated UI page

## Backend API Route Used
- N/A — no HTTP route

## Related Files
- apps/api/start/routes/v1/conversations.routes.ts
- apps/api/app/controllers/conversations_controller.ts
- apps/api/app/models/conversation.ts
- apps/web/src/pages/Chat.tsx
- apps/web/src/App.tsx
- apps/web/src/components/Header.tsx
- apps/web/src/components/MobileNav.tsx
- apps/web/src/pages/Profile.tsx

## After Implementation
- Update this PRD’s UI page, API route, and related-files entries to match the implementation.

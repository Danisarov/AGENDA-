# Luma Agenda — Security Specification

## 1. Data Invariants
1. Every document under `/users/{userId}/...` belongs strictly to `userId` (`request.auth.uid == userId`) and carries `ownerId == request.auth.uid`.
2. Unverified accounts (`email_verified != true`) and unauthenticated clients cannot read or write any document.
3. All document IDs match `^[a-zA-Z0-9_\-]+$` with maximum length `128`.
4. `ownerId`, `id`, and `createdAt` are immutable after document creation.
5. Every string and list has explicit length/size limits synchronized with `firebase-blueprint.json`.
6. Every `create` sets `createdAt == request.time` (and `updatedAt == request.time` when applicable); every `update` sets `updatedAt == request.time`.
7. Shadow/extra fields are strictly rejected via `keys().hasOnly(...)` on `create` and `diff().affectedKeys().hasOnly(...)` on `update`.

## 2. Dirty Dozen Attack Payloads (Expected: PERMISSION_DENIED)
1. Cross-user read/write: User A writes `/users/USER_B/folders/f1` -> DENIED.
2. Identity spoofing: User A writes `/users/USER_A/pages/p1` with `ownerId: "USER_B"` -> DENIED.
3. Unverified email spoof: Token with `email_verified: false` attempts `create` -> DENIED.
4. Shadow field injection: `create` on `folders` includes `isAdmin: true` -> DENIED.
5. ID poisoning: `create` with `folderId` of 150 chars or spaces/slashes -> DENIED.
6. Immutable `ownerId` hijack: `update` attempts changing `ownerId` -> DENIED.
7. Timestamp spoofing: `create` passes client `Date.now()` instead of `request.time` -> DENIED.
8. Oversized stroke payload: `strokes` document with `points.size() > 40000` -> DENIED.
9. Oversized tags list: `pages` document with `tags.size() == 15` (limit 10) -> DENIED.
10. Invalid enum value: `reminders` document with `priority: "critical"` -> DENIED.
11. Unbounded image payload: `blocks` document with `content.size() > 250000` -> DENIED.
12. Query trust bypass: User A runs `list` on `/users/USER_B/reminders` -> DENIED.

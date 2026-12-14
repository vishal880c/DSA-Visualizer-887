# Security Specification & Dirty Dozen Audit

## Data Invariants
1. **Identity Integrity**: Every `users/{userId}`, `userProgress/{userId}`, and `leaderboard/{userId}` document must have `uid == request.auth.uid == userId` on create, and `uid` (plus `createdAt` on timestamped entities) is immutable forever.
2. **Privilege Escalation Prevention**: Non-admin users may only register with `role == 'user'`, cannot modify `role`, cannot write to `/admins/{adminUid}`, and cannot create/edit/delete `/adminContent/{contentId}`. Only verified bootstrapped admin (`sah474142@gmail.com` with `email_verified == true`) or existing `/admins` members hold admin privileges.
3. **Immutable Audit Trail**: `authEvents`, `inspectionLogs`, and `userProgress/{userId}/activities` are strictly append-only (`update` and `delete` denied for everyone) and require `createdAt == request.time`.
4. **PII Isolation & Query Enforcement**: Only the profile owner or an admin can read/get `/users/{userId}`, `/userProgress/{userId}`, or list `authEvents`/`inspectionLogs`. Non-admins listing `authEvents` or `inspectionLogs` are restricted by rule (`resource.data.uid == request.auth.uid`). Public `/leaderboard` entries strictly forbid email or PII fields.
5. **Master Gate, Battle State Locking & Bounded Lists**: `/userProgress/{userId}/activities/{activityId}` checks parent ownership (`exists` / `existsAfter` on `userProgress/$(userId)`). `/battles/{battleId}` locks updates once `status == 'finished'` (except admins), enforces action-specific `affectedKeys().hasOnly(...)` for joining vs host/guest progress, and forbids open room listing (`allow list: if false`). Bounded arrays enforce `.size()` and first-element type checks.

## Dirty Dozen Attack Payloads (All Must Yield PERMISSION_DENIED)
1. Unauthenticated read on `/users/{uid}`, `/userProgress/{uid}`, or `/battles/{room}` -> DENIED.
2. Unauthenticated write on `/authEvents/{eventId}`, `/userProgress/{uid}`, `/leaderboard/{uid}`, or `/battles/{room}` -> DENIED.
3. User creating `/users/{uid}` with `role: "admin"` when not admin -> DENIED.
4. User updating `/users/{uid}` to change `role: "admin"` -> DENIED.
5. User updating `/users/{uid}`, `/userProgress/{uid}`, `/leaderboard/{uid}`, or `/battles/{room}` with a shadow field `isSuper: true` -> DENIED (`hasOnly` check).
6. User creating `/users/{otherUid}`, `/userProgress/{otherUid}`, or `/leaderboard/{otherUid}` with mismatched `uid` -> DENIED.
7. Unverified email spoofing admin email (`email_verified: false`) -> DENIED.
8. Non-admin calling `list` on `/users`, `/userProgress`, or `/battles` -> DENIED.
9. Non-admin reading another user's `/authEvents/{eventId}` or `/userProgress/{otherUid}/activities/{actId}` -> DENIED.
10. Any non-host/non-guest user attempting to overwrite a `finished` `/battles/{room}` or hijack `winnerUid` after a winner is set -> DENIED.
11. Non-admin attempting `create`, `update`, or `delete` on `/adminContent/{contentId}` -> DENIED.
12. Client forging `createdAt`/`updatedAt` timestamps, injecting oversized IDs, or writing unbounded arrays -> DENIED (`isValidId` + `.size()` + `request.time` checks).

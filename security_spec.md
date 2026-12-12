# Security Specification & Dirty Dozen Audit

## Data Invariants
1. **Identity Integrity**: Every `users/{userId}` and `userProgress/{userId}` document must have `uid == request.auth.uid == userId` on create, and `uid` and `createdAt` are immutable forever.
2. **Privilege Escalation Prevention**: Non-admin users may only register with `role == 'user'`, cannot modify `role`, and cannot write to `/admins/{adminUid}`. Only verified bootstrapped admin (`sah474142@gmail.com` with `email_verified == true`) or existing `/admins` members hold admin privileges.
3. **Immutable Audit Trail**: `authEvents`, `inspectionLogs`, and `userProgress/{userId}/activities` are strictly append-only (`update` and `delete` denied for everyone) and require `createdAt == request.time`.
4. **PII Isolation & Query Enforcement**: Only the profile owner or an admin can read/get `/users/{userId}`, `/userProgress/{userId}`, or list `authEvents`/`inspectionLogs`. Non-admins listing `authEvents` or `inspectionLogs` are restricted by rule (`resource.data.uid == request.auth.uid`).
5. **Master Gate & Bounded Lists**: `/userProgress/{userId}/activities/{activityId}` checks parent ownership (`get(.../userProgress/$(userId)).data.uid == request.auth.uid`), and bounded arrays (`solvedChallengeIds`, `dailyCompletedDates`, `visitedModules`) enforce `.size()` and first-element type validation.

## Dirty Dozen Attack Payloads (All Must Yield PERMISSION_DENIED)
1. Unauthenticated read on `/users/{uid}` or `/userProgress/{uid}` -> DENIED.
2. Unauthenticated write on `/authEvents/{eventId}` or `/userProgress/{uid}` -> DENIED.
3. User creating `/users/{uid}` with `role: "admin"` when not admin -> DENIED.
4. User updating `/users/{uid}` to change `role: "admin"` -> DENIED.
5. User updating `/users/{uid}` or `/userProgress/{uid}` with a shadow field `isSuper: true` -> DENIED (`hasOnly` check).
6. User creating `/users/{otherUid}` or `/userProgress/{otherUid}` with mismatched `uid` -> DENIED.
7. Unverified email spoofing admin email (`email_verified: false`) -> DENIED.
8. Non-admin calling `list` on `/users` or `/userProgress` -> DENIED.
9. Non-admin reading another user's `/authEvents/{eventId}` or `/userProgress/{otherUid}/activities/{actId}` -> DENIED.
10. Any client attempting `update` or `delete` on `/authEvents/{eventId}`, `/inspectionLogs/{logId}`, or `/userProgress/{uid}/activities/{actId}` -> DENIED.
11. Client forging `createdAt` or `updatedAt` timestamp instead of `request.time` -> DENIED.
12. Client injecting oversized `1500`-char document ID or unbounded array `solvedChallengeIds` (>150 items) -> DENIED (`isValidId` + `.size()` checks).

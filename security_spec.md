# Firestore Security Specification (Phase 0)

## Data Invariants
1. **Identity Integrity**: Every `Quiz` (`creatorId`), `QuizAttempt` (`userId`), `LeaderboardProfile` (`userId`), and `UserPrivateProfile` (`userId`) must bind its owner field strictly to `request.auth.uid` on creation and keep it immutable on update.
2. **PII Isolation**: User email addresses reside exclusively in `/users/{userId}`, which is strictly readable and writable only by the authenticated owner (`request.auth.uid == userId`). `/leaderboard/{userId}` contains zero PII.
3. **Referential & Temporal Integrity**: All `createdAt`, `updatedAt`, and `completedAt` fields must equal `request.time`. Every `QuizAttempt` must reference an existing (or batch-created) `Quiz` via `existsAfter`.
4. **Strict Payload Boundaries**: Every string, number, and array (`questions`, `options`, `selectedAnswers`) is bounded in length/count and checked against allowlisted keys (`hasAll` + `hasOnly` on create, `affectedKeys().hasOnly(...)` on update).

## The "Dirty Dozen" Attack Payloads
1. **Unauthenticated Quiz Creation**: Anonymous write to `/quizzes/quiz_1` -> `PERMISSION_DENIED`.
2. **Unverified Email Write**: Authenticated user with `email_verified: false` attempts to create `/quizzes/quiz_1` -> `PERMISSION_DENIED`.
3. **Creator Spoofing**: User A sets `creatorId: "user_B"` on `/quizzes/quiz_1` -> `PERMISSION_DENIED`.
4. **Shadow Field Injection**: User adds `"isFeatured": true` to `/quizzes/quiz_1` -> `PERMISSION_DENIED`.
5. **Oversized ID Poisoning**: Creating `/quizzes/<150-char-invalid-id>` -> `PERMISSION_DENIED`.
6. **Non-Owner Quiz Tampering**: User B tries to modify `questions` or `title` on User A's quiz -> `PERMISSION_DENIED`.
7. **Attempt Counter Manipulation**: User B increments `totalAttempts` by `+500` instead of `+1` -> `PERMISSION_DENIED`.
8. **Orphaned Attempt**: Creating `/attempts/att_1` referencing a nonexistent `quizId` -> `PERMISSION_DENIED`.
9. **Client Timestamp Spoofing**: Submitting `createdAt` with a client-supplied past/future timestamp instead of `request.time` -> `PERMISSION_DENIED`.
10. **PII Blanket Read**: User B attempts `get` or `list` on `/users/user_A` -> `PERMISSION_DENIED`.
11. **XP / Accuracy Inflation**: User attempts to set `xpEarned: 999999` or `accuracy: 150` on `/attempts/att_1` -> `PERMISSION_DENIED`.
12. **Blanket Private Quiz Listing**: User B attempts to `get` a `private` quiz owned by User A -> `PERMISSION_DENIED`.

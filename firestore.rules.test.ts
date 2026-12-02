/**
 * Phase 0: Security Rules Verification Spec
 * Documents adversarial Dirty Dozen test assertions against DRAFT_firestore.rules / firestore.rules.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  collection: string;
  operation: 'create' | 'update' | 'get' | 'list' | 'delete';
  payload: Record<string, unknown>;
  expectedResult: 'PERMISSION_DENIED';
  enforcedBy: string;
}

export const DIRTY_DOZEN_CASES: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Unauthenticated Quiz Creation',
    collection: 'quizzes/quiz_1',
    operation: 'create',
    payload: { title: 'Test', creatorId: 'anon' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedBy: 'isVerifiedUser()',
  },
  {
    id: 2,
    name: 'Unverified Email Write',
    collection: 'quizzes/quiz_1',
    operation: 'create',
    payload: { title: 'Test', creatorId: 'unverified_uid' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedBy: 'request.auth.token.email_verified == true',
  },
  {
    id: 3,
    name: 'Creator Spoofing',
    collection: 'quizzes/quiz_1',
    operation: 'create',
    payload: { creatorId: 'victim_uid', title: 'Spoofed' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedBy: 'incoming().creatorId == request.auth.uid',
  },
  {
    id: 4,
    name: 'Shadow Field Injection',
    collection: 'quizzes/quiz_1',
    operation: 'create',
    payload: { creatorId: 'user_a', isFeatured: true },
    expectedResult: 'PERMISSION_DENIED',
    enforcedBy: 'data.keys().hasOnly([...])',
  },
  {
    id: 5,
    name: 'Oversized / Invalid Path ID Poisoning',
    collection: `quizzes/${'a'.repeat(140)}`,
    operation: 'create',
    payload: { creatorId: 'user_a' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedBy: 'isValidId(quizId)',
  },
  {
    id: 6,
    name: 'Non-Owner Quiz Content Tampering',
    collection: 'quizzes/quiz_owned_by_a',
    operation: 'update',
    payload: { title: 'Hacked Title' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedBy: 'existing().creatorId == request.auth.uid',
  },
  {
    id: 7,
    name: 'Attempt Counter Jump Manipulation',
    collection: 'quizzes/quiz_owned_by_a',
    operation: 'update',
    payload: { totalAttempts: 500 },
    expectedResult: 'PERMISSION_DENIED',
    enforcedBy: 'incoming().totalAttempts == existing().totalAttempts + 1',
  },
  {
    id: 8,
    name: 'Orphaned Attempt Write',
    collection: 'attempts/att_orphan',
    operation: 'create',
    payload: { userId: 'user_a', quizId: 'nonexistent_quiz' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedBy: 'existsAfter(/databases/$(database)/documents/quizzes/$(incoming().quizId))',
  },
  {
    id: 9,
    name: 'Client Timestamp Spoofing',
    collection: 'quizzes/quiz_1',
    operation: 'create',
    payload: { createdAt: '2020-01-01T00:00:00Z' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedBy: 'incoming().createdAt == request.time',
  },
  {
    id: 10,
    name: 'Cross-User PII Blanket Read',
    collection: 'users/user_a',
    operation: 'get',
    payload: {},
    expectedResult: 'PERMISSION_DENIED',
    enforcedBy: 'request.auth.uid == userId',
  },
  {
    id: 11,
    name: 'XP and Accuracy Inflation',
    collection: 'attempts/att_inflated',
    operation: 'create',
    payload: { xpEarned: 999999, accuracy: 150 },
    expectedResult: 'PERMISSION_DENIED',
    enforcedBy: 'data.accuracy >= 0 && data.accuracy <= 100 && data.xpEarned <= 5000',
  },
  {
    id: 12,
    name: 'Unauthorized Private Quiz Read',
    collection: 'quizzes/private_quiz_a',
    operation: 'get',
    payload: {},
    expectedResult: 'PERMISSION_DENIED',
    enforcedBy: "existing().visibility == 'public' || existing().creatorId == request.auth.uid",
  },
];

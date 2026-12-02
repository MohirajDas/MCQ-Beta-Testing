import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import {
  BLUEPRINT_LIMITS,
  LeaderboardProfile,
  McqQuestion,
  Quiz,
  QuizDifficulty,
  QuizVisibility,
} from '../types/quiz';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'ST';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  await syncUserProfile(result.user);
  return result.user;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

export async function syncUserProfile(user: User): Promise<void> {
  const displayName = (user.displayName || user.email?.split('@')[0] || 'Student')
    .trim()
    .slice(0, BLUEPRINT_LIMITS.MAX_DISPLAY_NAME_LENGTH);
  const email = (user.email || 'student@example.com').trim().slice(0, 160);
  const initials = getInitials(displayName);

  const userRef = doc(db, 'users', user.uid);
  const userPath = `users/${user.uid}`;
  try {
    const userSnap = await getDoc(userRef);
    if (!userSnap.exists()) {
      await setDoc(userRef, {
        userId: user.uid,
        email,
        displayName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(userRef, {
        email,
        displayName,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }

  const lbRef = doc(db, 'leaderboard', user.uid);
  const lbPath = `leaderboard/${user.uid}`;
  try {
    const lbSnap = await getDoc(lbRef);
    if (!lbSnap.exists()) {
      await setDoc(lbRef, {
        userId: user.uid,
        displayName,
        avatarInitials: initials,
        totalXp: 0,
        quizzesCompleted: 0,
        totalCorrect: 0,
        totalAnswered: 0,
        averageAccuracy: 0,
        currentStreak: 0,
        bestStreak: 0,
        isPublic: true,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, lbPath);
  }
}

export interface CreateQuizInput {
  title: string;
  description?: string;
  subject: string;
  difficulty: QuizDifficulty;
  visibility: QuizVisibility;
  timeLimitMinutes: number;
  questions: McqQuestion[];
}

export async function createQuizInFirestore(
  input: CreateQuizInput,
  user: User
): Promise<string> {
  const quizId = `quiz_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const path = `quizzes/${quizId}`;
  const creatorName = (user.displayName || user.email?.split('@')[0] || 'Student')
    .trim()
    .slice(0, BLUEPRINT_LIMITS.MAX_CREATOR_NAME_LENGTH);

  const sanitizedQuestions = input.questions
    .slice(0, BLUEPRINT_LIMITS.MAX_QUESTIONS)
    .map((q, idx) => ({
      id: BLUEPRINT_LIMITS.ID_PATTERN.test(q.id) ? q.id.slice(0, 64) : `q_${idx + 1}`,
      prompt: q.prompt.trim().slice(0, BLUEPRINT_LIMITS.MAX_PROMPT_LENGTH),
      options: q.options
        .slice(0, BLUEPRINT_LIMITS.MAX_OPTIONS)
        .map((opt) => opt.trim().slice(0, BLUEPRINT_LIMITS.MAX_OPTION_LENGTH)),
      correctIndex: q.correctIndex,
      ...(q.explanation && q.explanation.trim()
        ? { explanation: q.explanation.trim().slice(0, BLUEPRINT_LIMITS.MAX_EXPLANATION_LENGTH) }
        : {}),
    }));

  const payload: Record<string, unknown> = {
    creatorId: user.uid,
    creatorName,
    title: input.title.trim().slice(0, BLUEPRINT_LIMITS.MAX_TITLE_LENGTH),
    subject: input.subject.trim().slice(0, BLUEPRINT_LIMITS.MAX_SUBJECT_LENGTH),
    difficulty: input.difficulty,
    visibility: input.visibility,
    timeLimitMinutes: Math.max(
      BLUEPRINT_LIMITS.MIN_TIME_LIMIT,
      Math.min(BLUEPRINT_LIMITS.MAX_TIME_LIMIT, Math.round(input.timeLimitMinutes))
    ),
    questionCount: sanitizedQuestions.length,
    questions: sanitizedQuestions,
    totalAttempts: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (input.description && input.description.trim()) {
    payload.description = input.description
      .trim()
      .slice(0, BLUEPRINT_LIMITS.MAX_DESCRIPTION_LENGTH);
  }

  try {
    await setDoc(doc(db, 'quizzes', quizId), payload);
    return quizId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteQuizFromFirestore(quizId: string): Promise<void> {
  const path = `quizzes/${quizId}`;
  try {
    await deleteDoc(doc(db, 'quizzes', quizId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function calculateAttemptXp(score: number, totalQuestions: number): {
  accuracy: number;
  xpEarned: number;
} {
  const accuracy =
    totalQuestions > 0 ? Math.round((score / totalQuestions) * 1000) / 10 : 0;
  const baseXp = score * 10;
  const completionBonus = 25;
  const accuracyBonus = accuracy >= 80 ? 30 : accuracy >= 60 ? 15 : 0;
  const xpEarned = Math.min(5000, baseXp + completionBonus + accuracyBonus);
  return { accuracy, xpEarned };
}

export async function submitQuizAttemptAndUpdateLeaderboard(params: {
  user: User;
  quiz: Quiz;
  selectedAnswers: number[];
  durationSeconds: number;
}): Promise<{
  attemptId: string;
  score: number;
  accuracy: number;
  xpEarned: number;
}> {
  const { user, quiz, selectedAnswers, durationSeconds } = params;
  const totalQuestions = quiz.questions.length;
  let score = 0;
  quiz.questions.forEach((q, idx) => {
    if (selectedAnswers[idx] === q.correctIndex) {
      score += 1;
    }
  });

  const { accuracy, xpEarned } = calculateAttemptXp(score, totalQuestions);
  const clampedDuration = Math.max(0, Math.min(18000, Math.round(durationSeconds)));
  const normalizedAnswers = quiz.questions.map((_, idx) =>
    Number.isInteger(selectedAnswers[idx]) ? selectedAnswers[idx] : -1
  );

  const attemptId = `att_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const quizRef = doc(db, 'quizzes', quiz.id);
  const lbRef = doc(db, 'leaderboard', user.uid);
  const attemptRef = doc(db, 'attempts', attemptId);

  let quizExists = false;
  let currentTotalAttempts = 0;
  let quizVisibility: QuizVisibility = quiz.visibility;

  try {
    const quizSnap = await getDoc(quizRef);
    if (quizSnap.exists()) {
      quizExists = true;
      const data = quizSnap.data();
      currentTotalAttempts = typeof data.totalAttempts === 'number' ? data.totalAttempts : 0;
      quizVisibility = data.visibility === 'private' ? 'private' : 'public';
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `quizzes/${quiz.id}`);
  }

  let existingLb: LeaderboardProfile | null = null;
  try {
    const lbSnap = await getDoc(lbRef);
    if (lbSnap.exists()) {
      existingLb = lbSnap.data() as LeaderboardProfile;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `leaderboard/${user.uid}`);
  }

  const displayName = (user.displayName || user.email?.split('@')[0] || 'Student')
    .trim()
    .slice(0, BLUEPRINT_LIMITS.MAX_DISPLAY_NAME_LENGTH);
  const avatarInitials = getInitials(displayName);

  const prevXp = existingLb?.totalXp ?? 0;
  const prevCompleted = existingLb?.quizzesCompleted ?? 0;
  const prevCorrect = existingLb?.totalCorrect ?? 0;
  const prevAnswered = existingLb?.totalAnswered ?? 0;
  const prevStreak = existingLb?.currentStreak ?? 0;
  const prevBestStreak = existingLb?.bestStreak ?? 0;

  const nextTotalCorrect = prevCorrect + score;
  const nextTotalAnswered = prevAnswered + totalQuestions;
  const nextAverageAccuracy =
    nextTotalAnswered > 0
      ? Math.round((nextTotalCorrect / nextTotalAnswered) * 1000) / 10
      : 0;
  const nextStreak = accuracy >= 50 ? prevStreak + 1 : 0;
  const nextBestStreak = Math.max(prevBestStreak, nextStreak);

  const batch = writeBatch(db);

  if (!quizExists) {
    const sanitizedStarterQuestions = quiz.questions.map((q, idx) => ({
      id: BLUEPRINT_LIMITS.ID_PATTERN.test(q.id) ? q.id.slice(0, 64) : `q_${idx + 1}`,
      prompt: q.prompt.trim().slice(0, BLUEPRINT_LIMITS.MAX_PROMPT_LENGTH),
      options: q.options
        .slice(0, BLUEPRINT_LIMITS.MAX_OPTIONS)
        .map((opt) => opt.trim().slice(0, BLUEPRINT_LIMITS.MAX_OPTION_LENGTH)),
      correctIndex: q.correctIndex,
      ...(q.explanation && q.explanation.trim()
        ? { explanation: q.explanation.trim().slice(0, BLUEPRINT_LIMITS.MAX_EXPLANATION_LENGTH) }
        : {}),
    }));

    const starterPayload: Record<string, unknown> = {
      creatorId: user.uid,
      creatorName: quiz.creatorName.slice(0, BLUEPRINT_LIMITS.MAX_CREATOR_NAME_LENGTH),
      title: quiz.title.slice(0, BLUEPRINT_LIMITS.MAX_TITLE_LENGTH),
      subject: quiz.subject.slice(0, BLUEPRINT_LIMITS.MAX_SUBJECT_LENGTH),
      difficulty: quiz.difficulty,
      visibility: 'public',
      timeLimitMinutes: quiz.timeLimitMinutes,
      questionCount: sanitizedStarterQuestions.length,
      questions: sanitizedStarterQuestions,
      totalAttempts: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (quiz.description) {
      starterPayload.description = quiz.description.slice(
        0,
        BLUEPRINT_LIMITS.MAX_DESCRIPTION_LENGTH
      );
    }
    batch.set(quizRef, starterPayload);
  } else if (quizVisibility === 'public') {
    batch.update(quizRef, {
      totalAttempts: currentTotalAttempts + 1,
      updatedAt: serverTimestamp(),
    });
  }

  batch.set(attemptRef, {
    userId: user.uid,
    quizId: quiz.id,
    quizTitle: quiz.title.slice(0, BLUEPRINT_LIMITS.MAX_TITLE_LENGTH),
    subject: quiz.subject.slice(0, BLUEPRINT_LIMITS.MAX_SUBJECT_LENGTH),
    score,
    totalQuestions,
    accuracy,
    xpEarned,
    durationSeconds: clampedDuration,
    selectedAnswers: normalizedAnswers,
    completedAt: serverTimestamp(),
  });

  batch.set(lbRef, {
    userId: user.uid,
    displayName,
    avatarInitials,
    totalXp: prevXp + xpEarned,
    quizzesCompleted: prevCompleted + 1,
    totalCorrect: nextTotalCorrect,
    totalAnswered: nextTotalAnswered,
    averageAccuracy: nextAverageAccuracy,
    currentStreak: nextStreak,
    bestStreak: nextBestStreak,
    isPublic: true,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return { attemptId, score, accuracy, xpEarned };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `attempts/${attemptId}`);
  }
}

export { collection, db as firestoreDb };

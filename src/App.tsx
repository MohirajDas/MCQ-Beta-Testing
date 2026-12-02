import React, { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { AlertTriangle } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { Header, NavTab } from './components/Header';
import { JsonUploaderView } from './components/JsonUploaderView';
import { LeaderboardView } from './components/LeaderboardView';
import { PracticeView } from './components/PracticeView';
import { ProgressView } from './components/ProgressView';
import { QuizPlayer } from './components/QuizPlayer';
import { STARTER_QUIZZES } from './data/starterQuizzes';
import {
  auth,
  createQuizInFirestore,
  CreateQuizInput,
  db,
  deleteQuizFromFirestore,
  handleFirestoreError,
  OperationType,
  signInWithGoogle,
  signOutUser,
  submitQuizAttemptAndUpdateLeaderboard,
  syncUserProfile,
} from './lib/firebase';
import { LeaderboardProfile, Quiz, QuizAttempt } from './types/quiz';

function toMillis(ts: QuizAttempt['completedAt']): number {
  if (!ts) return 0;
  if (ts instanceof Date) return ts.getTime();
  if (typeof ts === 'string') return new Date(ts).getTime() || 0;
  if (typeof ts === 'object' && 'toMillis' in ts && typeof ts.toMillis === 'function') {
    return ts.toMillis();
  }
  return 0;
}

function AppContent() {
  const [activeTab, setActiveTab] = useState<NavTab>('practice');
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [publicQuizzes, setPublicQuizzes] = useState<Quiz[]>([]);
  const [myQuizzes, setMyQuizzes] = useState<Quiz[]>([]);
  const [quizzesLoading, setQuizzesLoading] = useState(true);

  const [attempts, setAttempts] = useState<QuizAttempt[]>([]);
  const [attemptsLoading, setAttemptsLoading] = useState(false);

  const [leaderboard, setLeaderboard] = useState<LeaderboardProfile[]>([]);
  const [leaderboardLoading, setLeaderboardLoading] = useState(true);

  const [activeQuiz, setActiveQuiz] = useState<Quiz | null>(null);
  const [bannerError, setBannerError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthLoading(false);
      if (nextUser) {
        void syncUserProfile(nextUser).catch((err) => {
          setBannerError(
            err instanceof Error ? err.message : 'Unable to sync user profile.'
          );
        });
      }
    });
    return () => unsubscribe();
  }, []);

  // Subscribe to public quizzes
  useEffect(() => {
    const q = query(collection(db, 'quizzes'), where('visibility', '==', 'public'));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const docs = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Quiz, 'id'>),
        }));
        setPublicQuizzes(docs);
        setQuizzesLoading(false);
      },
      (error) => {
        setQuizzesLoading(false);
        try {
          handleFirestoreError(error, OperationType.LIST, 'quizzes');
        } catch (err) {
          setBannerError(err instanceof Error ? err.message : 'Failed to load quizzes.');
        }
      }
    );
    return () => unsubscribe();
  }, []);

  // Subscribe to user's own created quizzes (including private)
  useEffect(() => {
    if (!user) {
      setMyQuizzes([]);
      return;
    }
    const q = query(collection(db, 'quizzes'), where('creatorId', '==', user.uid));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const docs = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Quiz, 'id'>),
        }));
        setMyQuizzes(docs);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, 'quizzes');
        } catch (err) {
          setBannerError(err instanceof Error ? err.message : 'Failed to load your quizzes.');
        }
      }
    );
    return () => unsubscribe();
  }, [user]);

  // Subscribe to user's attempts
  useEffect(() => {
    if (!user) {
      setAttempts([]);
      setAttemptsLoading(false);
      return;
    }
    setAttemptsLoading(true);
    const q = query(collection(db, 'attempts'), where('userId', '==', user.uid));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const docs = snapshot.docs
          .map((d) => ({
            id: d.id,
            ...(d.data() as Omit<QuizAttempt, 'id'>),
          }))
          .sort((a, b) => toMillis(b.completedAt) - toMillis(a.completedAt));
        setAttempts(docs);
        setAttemptsLoading(false);
      },
      (error) => {
        setAttemptsLoading(false);
        try {
          handleFirestoreError(error, OperationType.LIST, 'attempts');
        } catch (err) {
          setBannerError(err instanceof Error ? err.message : 'Failed to load attempts.');
        }
      }
    );
    return () => unsubscribe();
  }, [user]);

  // Subscribe to public leaderboard
  useEffect(() => {
    const q = query(collection(db, 'leaderboard'), where('isPublic', '==', true));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const docs = snapshot.docs.map((d) => d.data() as LeaderboardProfile);
        setLeaderboard(docs);
        setLeaderboardLoading(false);
      },
      (error) => {
        setLeaderboardLoading(false);
        try {
          handleFirestoreError(error, OperationType.LIST, 'leaderboard');
        } catch (err) {
          setBannerError(err instanceof Error ? err.message : 'Failed to load leaderboard.');
        }
      }
    );
    return () => unsubscribe();
  }, []);

  const allQuizzes = useMemo(() => {
    const byId = new Map<string, Quiz>();
    STARTER_QUIZZES.forEach((sq) => byId.set(sq.id, sq));
    publicQuizzes.forEach((pq) => byId.set(pq.id, pq));
    myQuizzes.forEach((mq) => byId.set(mq.id, mq));
    return Array.from(byId.values()).sort(
      (a, b) => toMillis(b.createdAt) - toMillis(a.createdAt)
    );
  }, [publicQuizzes, myQuizzes]);

  const currentUserProfile = useMemo(
    () => (user ? leaderboard.find((l) => l.userId === user.uid) ?? null : null),
    [leaderboard, user]
  );

  const handleSignIn = async () => {
    setBannerError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : 'Google sign-in failed.');
      throw err;
    }
  };

  const handleSignOut = async () => {
    setBannerError(null);
    await signOutUser();
  };

  const handleCreateQuiz = async (input: CreateQuizInput) => {
    const activeUser = auth.currentUser;
    if (!activeUser) {
      throw new Error('Please sign in first to publish a quiz.');
    }
    return createQuizInFirestore(input, activeUser);
  };

  const handleDeleteQuiz = async (quizId: string) => {
    await deleteQuizFromFirestore(quizId);
  };

  const handleSubmitAttempt = async (params: {
    quiz: Quiz;
    selectedAnswers: number[];
    durationSeconds: number;
  }) => {
    const activeUser = auth.currentUser;
    if (!activeUser) {
      throw new Error('Please sign in to save your progress.');
    }
    return submitQuizAttemptAndUpdateLeaderboard({
      user: activeUser,
      quiz: params.quiz,
      selectedAnswers: params.selectedAnswers,
      durationSeconds: params.durationSeconds,
    });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#0B0F17] text-slate-100">
      <Header
        activeTab={activeTab}
        onSelectTab={(tab) => {
          setActiveQuiz(null);
          setActiveTab(tab);
        }}
        user={user}
        authLoading={authLoading}
        onSignIn={() => void handleSignIn().catch(() => undefined)}
        onSignOut={() => void handleSignOut()}
      />

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
        {bannerError && (
          <div className="mb-6 p-4 bg-rose-950/30 border border-rose-800/50 rounded-xl flex items-center justify-between gap-4 text-sm text-rose-200">
            <div className="flex items-center gap-2.5 min-w-0">
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
              <span className="truncate">{bannerError}</span>
            </div>
            <button
              type="button"
              onClick={() => setBannerError(null)}
              className="text-xs font-medium text-rose-300 hover:text-white shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {activeQuiz ? (
          <QuizPlayer
            quiz={activeQuiz}
            user={user}
            onExit={() => setActiveQuiz(null)}
            onSignIn={handleSignIn}
            onSubmitAttempt={handleSubmitAttempt}
            onGoToLeaderboard={() => {
              setActiveQuiz(null);
              setActiveTab('leaderboard');
            }}
            onGoToProgress={() => {
              setActiveQuiz(null);
              setActiveTab('progress');
            }}
          />
        ) : activeTab === 'practice' ? (
          <PracticeView
            quizzes={allQuizzes}
            loading={quizzesLoading}
            user={user}
            onStartQuiz={(quiz) => setActiveQuiz(quiz)}
            onNavigateUpload={() => setActiveTab('upload')}
            onDeleteQuiz={handleDeleteQuiz}
          />
        ) : activeTab === 'upload' ? (
          <JsonUploaderView
            user={user}
            onSignIn={handleSignIn}
            onCreateQuiz={handleCreateQuiz}
            onQuizCreated={() => setActiveTab('practice')}
          />
        ) : activeTab === 'progress' ? (
          <ProgressView
            user={user}
            attempts={attempts}
            profile={currentUserProfile}
            quizzes={allQuizzes}
            loading={attemptsLoading}
            onSignIn={handleSignIn}
            onStartQuiz={(quiz) => setActiveQuiz(quiz)}
            onBrowsePractice={() => setActiveTab('practice')}
          />
        ) : (
          <LeaderboardView
            entries={leaderboard}
            loading={leaderboardLoading}
            user={user}
            onSignIn={handleSignIn}
            onBrowsePractice={() => setActiveTab('practice')}
          />
        )}
      </main>

      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppContent />
    </ErrorBoundary>
  );
}

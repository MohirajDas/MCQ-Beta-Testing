import React, { useEffect, useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Flag,
  LogIn,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { calculateAttemptXp } from '../lib/firebase';
import { Quiz } from '../types/quiz';

interface QuizPlayerProps {
  quiz: Quiz;
  user: User | null;
  onExit: () => void;
  onSignIn: () => Promise<void>;
  onSubmitAttempt: (params: {
    quiz: Quiz;
    selectedAnswers: number[];
    durationSeconds: number;
  }) => Promise<{
    attemptId: string;
    score: number;
    accuracy: number;
    xpEarned: number;
  }>;
  onGoToLeaderboard: () => void;
  onGoToProgress: () => void;
}

type PracticeMode = 'instant' | 'exam';

export const QuizPlayer: React.FC<QuizPlayerProps> = ({
  quiz,
  user,
  onExit,
  onSignIn,
  onSubmitAttempt,
  onGoToLeaderboard,
  onGoToProgress,
}) => {
  const [mode, setMode] = useState<PracticeMode>('instant');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<number[]>(() =>
    Array(quiz.questions.length).fill(-1)
  );
  const [flagged, setFlagged] = useState<boolean[]>(() =>
    Array(quiz.questions.length).fill(false)
  );
  const [revealed, setRevealed] = useState<boolean[]>(() =>
    Array(quiz.questions.length).fill(false)
  );
  const [secondsElapsed, setSecondsElapsed] = useState(0);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [savedResult, setSavedResult] = useState<{
    attemptId: string;
    score: number;
    accuracy: number;
    xpEarned: number;
  } | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const totalLimitSeconds = quiz.timeLimitMinutes * 60;
  const secondsRemaining = Math.max(0, totalLimitSeconds - secondsElapsed);

  useEffect(() => {
    if (isSubmitted) return;
    const timer = window.setInterval(() => {
      setSecondsElapsed((prev) => {
        const next = prev + 1;
        return next;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isSubmitted]);

  useEffect(() => {
    if (!isSubmitted && secondsElapsed >= totalLimitSeconds) {
      void handleFinishQuiz();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [secondsElapsed, totalLimitSeconds, isSubmitted]);

  const currentQuestion = quiz.questions[currentIndex];
  const answeredCount = useMemo(
    () => selectedAnswers.filter((ans) => ans !== -1).length,
    [selectedAnswers]
  );

  const localSummary = useMemo(() => {
    let score = 0;
    quiz.questions.forEach((q, idx) => {
      if (selectedAnswers[idx] === q.correctIndex) score += 1;
    });
    const { accuracy, xpEarned } = calculateAttemptXp(score, quiz.questions.length);
    return { score, accuracy, xpEarned };
  }, [quiz.questions, selectedAnswers]);

  const formatClock = (totalSecs: number) => {
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const handleSelectOption = (optionIdx: number) => {
    if (isSubmitted) return;
    if (mode === 'instant' && revealed[currentIndex]) return;

    setSelectedAnswers((prev) => {
      const next = [...prev];
      next[currentIndex] = optionIdx;
      return next;
    });

    if (mode === 'instant') {
      setRevealed((prev) => {
        const next = [...prev];
        next[currentIndex] = true;
        return next;
      });
    }
  };

  const toggleFlag = () => {
    setFlagged((prev) => {
      const next = [...prev];
      next[currentIndex] = !next[currentIndex];
      return next;
    });
  };

  const handleFinishQuiz = async () => {
    if (isSubmitted || submitting) return;
    setIsSubmitted(true);
    setSubmitError(null);

    if (!user) return;
    setSubmitting(true);
    try {
      const res = await onSubmitAttempt({
        quiz,
        selectedAnswers,
        durationSeconds: secondsElapsed,
      });
      setSavedResult(res);
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Unable to save attempt right now.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignInAndSave = async () => {
    setSubmitting(true);
    setSubmitError(null);
    try {
      await onSignIn();
      const res = await onSubmitAttempt({
        quiz,
        selectedAnswers,
        durationSeconds: secondsElapsed,
      });
      setSavedResult(res);
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Sign-in or save failed. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleRetake = () => {
    setCurrentIndex(0);
    setSelectedAnswers(Array(quiz.questions.length).fill(-1));
    setFlagged(Array(quiz.questions.length).fill(false));
    setRevealed(Array(quiz.questions.length).fill(false));
    setSecondsElapsed(0);
    setIsSubmitted(false);
    setSavedResult(null);
    setSubmitError(null);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isSubmitted) return;
      if (e.key === 'ArrowRight') {
        setCurrentIndex((prev) => Math.min(quiz.questions.length - 1, prev + 1));
      } else if (e.key === 'ArrowLeft') {
        setCurrentIndex((prev) => Math.max(0, prev - 1));
      } else {
        const num = Number(e.key);
        if (num >= 1 && num <= currentQuestion.options.length) {
          handleSelectOption(num - 1);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSubmitted, currentIndex, currentQuestion.options.length, mode, revealed]);

  if (isSubmitted) {
    const displayScore = savedResult?.score ?? localSummary.score;
    const displayAccuracy = savedResult?.accuracy ?? localSummary.accuracy;
    const displayXp = savedResult?.xpEarned ?? localSummary.xpEarned;

    return (
      <div className="max-w-4xl mx-auto space-y-8">
        <div className="bg-[#131924] border border-slate-800 rounded-xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-800">
            <div>
              <p className="text-xs text-slate-400">
                {quiz.subject} · {quiz.difficulty}
              </p>
              <h1 className="text-2xl font-bold text-slate-50 mt-1 font-display">
                {quiz.title}
              </h1>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={handleRetake}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-200 bg-[#0B0F17] border border-slate-800 rounded-lg hover:border-slate-700 transition-colors whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-4 h-4" />
                Retake
              </button>
              <button
                type="button"
                onClick={onExit}
                className="px-4 py-2 text-sm font-semibold text-slate-950 bg-sky-400 rounded-lg hover:bg-sky-300 transition-colors whitespace-nowrap shrink-0"
              >
                All Quizzes
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="p-4 bg-[#0B0F17] border border-slate-800/80 rounded-lg">
              <p className="text-xs text-slate-400">Score</p>
              <p className="text-2xl font-semibold text-slate-50 mt-1 font-mono tabular-nums">
                {displayScore}/{quiz.questions.length}
              </p>
            </div>
            <div className="p-4 bg-[#0B0F17] border border-slate-800/80 rounded-lg">
              <p className="text-xs text-slate-400">Accuracy</p>
              <p className="text-2xl font-semibold text-emerald-400 mt-1 font-mono tabular-nums">
                {displayAccuracy}%
              </p>
            </div>
            <div className="p-4 bg-[#0B0F17] border border-slate-800/80 rounded-lg">
              <p className="text-xs text-slate-400">XP Earned</p>
              <p className="text-2xl font-semibold text-sky-400 mt-1 font-mono tabular-nums">
                +{displayXp}
              </p>
            </div>
            <div className="p-4 bg-[#0B0F17] border border-slate-800/80 rounded-lg">
              <p className="text-xs text-slate-400">Time Taken</p>
              <p className="text-2xl font-semibold text-slate-50 mt-1 font-mono tabular-nums">
                {formatClock(secondsElapsed)}
              </p>
            </div>
          </div>

          {!user ? (
            <div className="p-5 bg-[#0B0F17] border border-sky-500/30 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-slate-100">
                  Save this attempt to your Progress Tracker & Leaderboard
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  Sign in with Google to claim +{displayXp} XP and record your accuracy history.
                </p>
              </div>
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleSignInAndSave()}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-slate-950 bg-sky-400 rounded-lg hover:bg-sky-300 transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
              >
                <LogIn className="w-4 h-4" />
                {submitting ? 'Saving...' : 'Sign in & Save'}
              </button>
            </div>
          ) : savedResult ? (
            <div className="p-4 bg-emerald-950/20 border border-emerald-800/40 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-sm text-emerald-300">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Saved to your Progress Tracker and Leaderboard (+{savedResult.xpEarned} XP).</span>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={onGoToProgress}
                  className="text-xs font-medium text-slate-200 hover:text-white underline underline-offset-4 whitespace-nowrap"
                >
                  View Progress
                </button>
                <button
                  type="button"
                  onClick={onGoToLeaderboard}
                  className="text-xs font-medium text-sky-400 hover:text-sky-300 underline underline-offset-4 whitespace-nowrap"
                >
                  View Leaderboard
                </button>
              </div>
            </div>
          ) : submitting ? (
            <p className="text-sm text-slate-400">Syncing score and XP to leaderboard...</p>
          ) : null}

          {submitError && (
            <p className="text-sm text-rose-400 bg-rose-950/30 border border-rose-800/40 rounded-lg p-3">
              {submitError}
            </p>
          )}
        </div>

        {/* Question-by-question breakdown */}
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-slate-100 font-display">
            Answer Review
          </h2>
          {quiz.questions.map((q, idx) => {
            const chosen = selectedAnswers[idx];
            const isCorrect = chosen === q.correctIndex;
            return (
              <div
                key={q.id}
                className="bg-[#131924] border border-slate-800 rounded-xl p-6 space-y-4"
              >
                <div className="flex items-start justify-between gap-4">
                  <p className="text-sm font-medium text-slate-100 leading-relaxed">
                    <span className="font-mono text-slate-400 mr-2">
                      {String(idx + 1).padStart(2, '0')}.
                    </span>
                    {q.prompt}
                  </p>
                  <span
                    className={`inline-flex items-center gap-1.5 text-xs font-medium shrink-0 ${
                      isCorrect ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {isCorrect ? (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        Correct
                      </>
                    ) : (
                      <>
                        <XCircle className="w-4 h-4" />
                        {chosen === -1 ? 'Skipped' : 'Incorrect'}
                      </>
                    )}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {q.options.map((opt, optIdx) => {
                    const isRightOption = optIdx === q.correctIndex;
                    const isChosenWrong = optIdx === chosen && !isRightOption;
                    return (
                      <div
                        key={optIdx}
                        className={`px-3.5 py-2.5 rounded-lg border text-sm flex items-center justify-between gap-2 ${
                          isRightOption
                            ? 'bg-emerald-950/30 border-emerald-600/60 text-emerald-200'
                            : isChosenWrong
                            ? 'bg-rose-950/30 border-rose-600/60 text-rose-200'
                            : 'bg-[#0B0F17] border-slate-800 text-slate-400'
                        }`}
                      >
                        <span>
                          <span className="font-mono mr-2 text-xs opacity-75">
                            {String.fromCharCode(65 + optIdx)}.
                          </span>
                          {opt}
                        </span>
                        {isRightOption && (
                          <span className="text-xs font-medium text-emerald-400 shrink-0">
                            Answer
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>

                {q.explanation && (
                  <p className="text-xs text-slate-300 leading-relaxed pt-2 border-t border-slate-800/80">
                    Explanation: {q.explanation}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  const chosenForCurrent = selectedAnswers[currentIndex];
  const isRevealedCurrent = mode === 'instant' && revealed[currentIndex];

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Top Assessment Header */}
      <div className="bg-[#131924] border border-slate-800 rounded-xl p-4 sm:px-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-slate-100 transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            Exit
          </button>
          <div className="h-5 w-px bg-slate-800" aria-hidden="true" />
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-semibold text-slate-100 truncate font-display">
              {quiz.title}
            </h1>
            <p className="text-xs text-slate-400 truncate">
              {quiz.subject} · {answeredCount}/{quiz.questions.length} answered
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 shrink-0">
          {/* Practice Mode Toggle */}
          <div
            role="group"
            aria-label="Practice mode"
            className="inline-flex items-center gap-1 p-1 bg-[#0B0F17] border border-slate-800 rounded-lg"
          >
            <button
              type="button"
              onClick={() => setMode('instant')}
              className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                mode === 'instant'
                  ? 'bg-slate-800 text-slate-50'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Instant Check
            </button>
            <button
              type="button"
              onClick={() => setMode('exam')}
              className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                mode === 'exam'
                  ? 'bg-slate-800 text-slate-50'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Exam Mode
            </button>
          </div>

          <div
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-sm font-mono tabular-nums ${
              secondsRemaining <= 60
                ? 'bg-rose-950/30 border-rose-700/60 text-rose-300'
                : 'bg-[#0B0F17] border-slate-800 text-slate-200'
            }`}
          >
            <Clock className="w-3.5 h-3.5 shrink-0" />
            <span>{formatClock(secondsRemaining)}</span>
          </div>
        </div>
      </div>

      {/* Main Two-Zone Practice Stage */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Question Stage */}
        <div className="lg:col-span-8 bg-[#131924] border border-slate-800 rounded-xl p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between gap-4">
            <span className="text-xs font-mono text-sky-400 tabular-nums">
              Question {String(currentIndex + 1).padStart(2, '0')} of{' '}
              {String(quiz.questions.length).padStart(2, '0')}
            </span>
            <button
              type="button"
              onClick={toggleFlag}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                flagged[currentIndex]
                  ? 'bg-amber-950/30 border-amber-500/50 text-amber-300'
                  : 'bg-[#0B0F17] border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              <Flag className="w-3.5 h-3.5" />
              {flagged[currentIndex] ? 'Flagged' : 'Flag'}
            </button>
          </div>

          <h2 className="text-lg sm:text-xl font-medium text-slate-50 leading-relaxed">
            {currentQuestion.prompt}
          </h2>

          <div className="space-y-3">
            {currentQuestion.options.map((option, optIdx) => {
              const isSelected = chosenForCurrent === optIdx;
              const isCorrectOption = optIdx === currentQuestion.correctIndex;

              let cardClasses =
                'bg-[#0B0F17] border-slate-800 text-slate-200 hover:border-slate-600';
              if (isRevealedCurrent) {
                if (isCorrectOption) {
                  cardClasses =
                    'bg-emerald-950/30 border-emerald-500/70 text-emerald-100';
                } else if (isSelected) {
                  cardClasses = 'bg-rose-950/30 border-rose-500/70 text-rose-100';
                } else {
                  cardClasses = 'bg-[#0B0F17] border-slate-800/60 text-slate-500';
                }
              } else if (isSelected) {
                cardClasses = 'bg-sky-950/30 border-sky-400 text-sky-50';
              }

              return (
                <button
                  key={optIdx}
                  type="button"
                  onClick={() => handleSelectOption(optIdx)}
                  className={`w-full min-h-[48px] px-4 py-3 text-left rounded-lg border transition-colors flex items-center justify-between gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${cardClasses}`}
                >
                  <div className="flex items-start gap-3">
                    <span className="font-mono text-xs mt-0.5 px-2 py-0.5 rounded bg-slate-800/80 text-slate-300 shrink-0">
                      {String.fromCharCode(65 + optIdx)}
                    </span>
                    <span className="text-sm sm:text-base leading-snug">{option}</span>
                  </div>
                  {isRevealedCurrent && isCorrectOption && (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400 shrink-0">
                      <CheckCircle2 className="w-4 h-4" />
                      Correct
                    </span>
                  )}
                  {isRevealedCurrent && isSelected && !isCorrectOption && (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-rose-400 shrink-0">
                      <XCircle className="w-4 h-4" />
                      Incorrect
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {isRevealedCurrent && currentQuestion.explanation && (
            <div className="p-4 bg-[#0B0F17] border border-slate-800 rounded-lg text-sm text-slate-300 leading-relaxed">
              <span className="font-semibold text-slate-100">Explanation: </span>
              {currentQuestion.explanation}
            </div>
          )}

          {/* Question Footer Nav */}
          <div className="pt-4 border-t border-slate-800 flex items-center justify-between gap-4">
            <button
              type="button"
              disabled={currentIndex === 0}
              onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-200 bg-[#0B0F17] border border-slate-800 rounded-lg hover:border-slate-700 disabled:opacity-40 transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              Previous
            </button>

            {currentIndex < quiz.questions.length - 1 ? (
              <button
                type="button"
                onClick={() =>
                  setCurrentIndex((prev) =>
                    Math.min(quiz.questions.length - 1, prev + 1)
                  )
                }
                className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-slate-950 bg-sky-400 rounded-lg hover:bg-sky-300 transition-colors whitespace-nowrap shrink-0"
              >
                Next
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void handleFinishQuiz()}
                className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-slate-950 bg-emerald-400 rounded-lg hover:bg-emerald-300 transition-colors whitespace-nowrap shrink-0"
              >
                Submit Quiz
              </button>
            )}
          </div>
        </div>

        {/* Right: Question Navigator & Controls */}
        <aside className="lg:col-span-4 bg-[#131924] border border-slate-800 rounded-xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-100 font-display">
              Question Navigator
            </h3>
            <span className="text-xs font-mono text-slate-400 tabular-nums">
              {answeredCount}/{quiz.questions.length}
            </span>
          </div>

          <div className="grid grid-cols-5 gap-2">
            {quiz.questions.map((q, idx) => {
              const isCurrent = idx === currentIndex;
              const isAnswered = selectedAnswers[idx] !== -1;
              const isFlaggedItem = flagged[idx];
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setCurrentIndex(idx)}
                  className={`h-10 rounded-lg text-xs font-mono tabular-nums border transition-colors relative ${
                    isCurrent
                      ? 'bg-sky-400 text-slate-950 border-sky-400 font-semibold'
                      : isAnswered
                      ? 'bg-slate-800 text-slate-100 border-slate-700'
                      : 'bg-[#0B0F17] text-slate-400 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  {idx + 1}
                  {isFlaggedItem && (
                    <span
                      aria-label="Flagged"
                      className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-amber-400"
                    />
                  )}
                </button>
              );
            })}
          </div>

          <div className="pt-4 border-t border-slate-800 space-y-3">
            <p className="text-xs text-slate-400 leading-relaxed">
              Keyboard shortcuts: Press <span className="font-mono text-slate-300">1–4</span> to
              pick an answer, and <span className="font-mono text-slate-300">← / →</span> to
              move between questions.
            </p>
            <button
              type="button"
              onClick={() => void handleFinishQuiz()}
              className="w-full py-2.5 px-4 text-sm font-semibold text-slate-100 bg-slate-800 border border-slate-700 rounded-lg hover:bg-slate-700 transition-colors whitespace-nowrap"
            >
              Finish & Grade Quiz
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
};

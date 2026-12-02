import React, { useMemo } from 'react';
import { User } from 'firebase/auth';
import { LogIn, Play } from 'lucide-react';
import { LeaderboardProfile, Quiz, QuizAttempt } from '../types/quiz';

interface ProgressViewProps {
  user: User | null;
  attempts: QuizAttempt[];
  profile: LeaderboardProfile | null;
  quizzes: Quiz[];
  loading: boolean;
  onSignIn: () => Promise<void>;
  onStartQuiz: (quiz: Quiz) => void;
  onBrowsePractice: () => void;
}

function formatDate(value: QuizAttempt['completedAt']): string {
  if (!value) return 'Just now';
  if (value instanceof Date) {
    return value.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  }
  if (typeof value === 'string') {
    const d = new Date(value);
    return Number.isNaN(d.getTime())
      ? value
      : d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  }
  if (typeof value === 'object' && 'toDate' in value && typeof value.toDate === 'function') {
    return value.toDate().toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  }
  return 'Recent';
}

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}m ${String(s).padStart(2, '0')}s`;
}

export const ProgressView: React.FC<ProgressViewProps> = ({
  user,
  attempts,
  profile,
  quizzes,
  loading,
  onSignIn,
  onStartQuiz,
  onBrowsePractice,
}) => {
  const subjectStats = useMemo(() => {
    const map = new Map<
      string,
      { subject: string; attempts: number; correct: number; total: number }
    >();
    attempts.forEach((a) => {
      const prev = map.get(a.subject) || {
        subject: a.subject,
        attempts: 0,
        correct: 0,
        total: 0,
      };
      prev.attempts += 1;
      prev.correct += a.score;
      prev.total += a.totalQuestions;
      map.set(a.subject, prev);
    });
    return Array.from(map.values())
      .map((item) => ({
        ...item,
        accuracy: item.total > 0 ? Math.round((item.correct / item.total) * 1000) / 10 : 0,
      }))
      .sort((a, b) => b.attempts - a.attempts);
  }, [attempts]);

  const recentChartAttempts = useMemo(() => {
    return [...attempts].slice(0, 10).reverse();
  }, [attempts]);

  const quizById = useMemo(() => {
    const m = new Map<string, Quiz>();
    quizzes.forEach((q) => m.set(q.id, q));
    return m;
  }, [quizzes]);

  if (!user) {
    return (
      <div className="bg-[#131924] border border-slate-800 rounded-xl p-10 text-center max-w-2xl mx-auto space-y-5">
        <h1 className="text-2xl font-bold text-slate-50 font-display">
          Track Your Quiz Progress
        </h1>
        <p className="text-sm sm:text-base text-slate-400 leading-relaxed">
          Sign in with Google to record every practice session, monitor subject-by-subject
          accuracy trends, and build your study streak.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => void onSignIn()}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-slate-950 bg-sky-400 rounded-lg hover:bg-sky-300 transition-colors whitespace-nowrap shrink-0"
          >
            <LogIn className="w-4 h-4" />
            Sign in with Google
          </button>
          <button
            type="button"
            onClick={onBrowsePractice}
            className="px-5 py-2.5 text-sm font-medium text-slate-200 bg-[#0B0F17] border border-slate-800 rounded-lg hover:border-slate-700 transition-colors whitespace-nowrap shrink-0"
          >
            Browse Practice Quizzes
          </button>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-28 bg-[#131924] border border-slate-800 rounded-xl p-5 animate-pulse"
            />
          ))}
        </div>
        <div className="h-64 bg-[#131924] border border-slate-800 rounded-xl animate-pulse" />
      </div>
    );
  }

  const quizzesCompleted = profile?.quizzesCompleted ?? attempts.length;
  const averageAccuracy =
    profile?.averageAccuracy ??
    (attempts.length > 0
      ? Math.round(
          (attempts.reduce((acc, a) => acc + a.accuracy, 0) / attempts.length) * 10
        ) / 10
      : 0);
  const totalXp = profile?.totalXp ?? attempts.reduce((acc, a) => acc + a.xpEarned, 0);
  const bestStreak = profile?.bestStreak ?? 0;
  const currentStreak = profile?.currentStreak ?? 0;

  return (
    <div className="space-y-8">
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-800/80">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-50 font-display">
            Student Progress
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Performance history and subject mastery for{' '}
            <span className="text-slate-200 font-medium">
              {user.displayName || 'Student'}
            </span>
          </p>
        </div>
        <button
          type="button"
          onClick={onBrowsePractice}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-slate-950 bg-sky-400 rounded-lg hover:bg-sky-300 transition-colors whitespace-nowrap shrink-0"
        >
          <Play className="w-4 h-4" />
          New Practice Session
        </button>
      </section>

      {/* 4-Column KPI Row */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#131924] border border-slate-800 rounded-xl p-5">
          <p className="text-xs text-slate-400">Quizzes Completed</p>
          <p className="text-3xl font-bold text-slate-50 mt-2 font-mono tabular-nums">
            {quizzesCompleted}
          </p>
        </div>
        <div className="bg-[#131924] border border-slate-800 rounded-xl p-5">
          <p className="text-xs text-slate-400">Average Accuracy</p>
          <p className="text-3xl font-bold text-emerald-400 mt-2 font-mono tabular-nums">
            {averageAccuracy}%
          </p>
        </div>
        <div className="bg-[#131924] border border-slate-800 rounded-xl p-5">
          <p className="text-xs text-slate-400">Total XP</p>
          <p className="text-3xl font-bold text-sky-400 mt-2 font-mono tabular-nums">
            {totalXp.toLocaleString()}
          </p>
        </div>
        <div className="bg-[#131924] border border-slate-800 rounded-xl p-5">
          <p className="text-xs text-slate-400">Active / Best Streak</p>
          <p className="text-3xl font-bold text-amber-400 mt-2 font-mono tabular-nums">
            {currentStreak} / {bestStreak}
          </p>
        </div>
      </section>

      {attempts.length === 0 ? (
        <div className="bg-[#131924] border border-slate-800 rounded-xl p-10 text-center space-y-4">
          <h2 className="text-lg font-semibold text-slate-100">
            No completed quizzes yet
          </h2>
          <p className="text-sm text-slate-400 max-w-md mx-auto">
            Complete any practice quiz to start populating your accuracy trend chart, subject
            breakdown, and attempt log.
          </p>
          <button
            type="button"
            onClick={onBrowsePractice}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-slate-950 bg-sky-400 rounded-lg hover:bg-sky-300 transition-colors whitespace-nowrap"
          >
            Start First Practice Quiz
          </button>
        </div>
      ) : (
        <>
          {/* Trend Chart + Subject Mastery Split */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-[#131924] border border-slate-800 rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-slate-100 font-display">
                  Recent Accuracy Trend
                </h2>
                <span className="text-xs font-mono text-slate-400 tabular-nums">
                  Last {recentChartAttempts.length} attempts
                </span>
              </div>

              <div className="h-52 flex items-end gap-2 sm:gap-3 pt-6 pb-2 border-b border-slate-800">
                {recentChartAttempts.map((attempt, idx) => {
                  const heightPct = Math.max(8, Math.round(attempt.accuracy));
                  const barColor =
                    attempt.accuracy >= 80
                      ? 'bg-emerald-400'
                      : attempt.accuracy >= 50
                      ? 'bg-sky-400'
                      : 'bg-rose-400';
                  return (
                    <div
                      key={attempt.id}
                      className="flex-1 h-full flex flex-col items-center justify-end gap-2 group"
                      title={`${attempt.quizTitle}: ${attempt.accuracy}% (${attempt.score}/${attempt.totalQuestions})`}
                    >
                      <span className="text-[11px] font-mono tabular-nums text-slate-400 group-hover:text-slate-100 transition-colors">
                        {Math.round(attempt.accuracy)}%
                      </span>
                      <div className="w-full max-w-[36px] flex-1 flex items-end">
                        <div
                          className={`w-full rounded-t ${barColor} transition-opacity group-hover:opacity-90`}
                          style={{ height: `${heightPct}%` }}
                        />
                      </div>
                      <span className="text-[11px] font-mono text-slate-500 tabular-nums">
                        #{idx + 1}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-5 bg-[#131924] border border-slate-800 rounded-xl p-6 space-y-4">
              <h2 className="text-base font-semibold text-slate-100 font-display">
                Subject Mastery
              </h2>
              <div className="space-y-4">
                {subjectStats.map((sub) => (
                  <div key={sub.subject} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-200 truncate pr-2">
                        {sub.subject}
                      </span>
                      <span className="font-mono tabular-nums text-slate-400 shrink-0">
                        {sub.accuracy}% · {sub.attempts} quiz{sub.attempts === 1 ? '' : 'zes'}
                      </span>
                    </div>
                    <div className="h-2 bg-[#0B0F17] rounded-full overflow-hidden border border-slate-800/80">
                      <div
                        className="h-full bg-sky-400 rounded-full"
                        style={{ width: `${Math.min(100, sub.accuracy)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Compact Attempt History Table */}
          <section className="bg-[#131924] border border-slate-800 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-100 font-display">
                Attempt History
              </h2>
              <span className="text-xs font-mono text-slate-400 tabular-nums">
                {attempts.length} recorded
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-xs text-slate-400">
                    <th className="py-3 px-6 font-medium">Quiz</th>
                    <th className="py-3 px-4 font-medium">Subject</th>
                    <th className="py-3 px-4 font-medium text-right">Score</th>
                    <th className="py-3 px-4 font-medium text-right">Accuracy</th>
                    <th className="py-3 px-4 font-medium text-right">XP</th>
                    <th className="py-3 px-4 font-medium text-right">Duration</th>
                    <th className="py-3 px-6 font-medium text-right">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70 text-sm">
                  {attempts.map((attempt) => {
                    const matchedQuiz = quizById.get(attempt.quizId);
                    return (
                      <tr
                        key={attempt.id}
                        className="hover:bg-slate-800/30 transition-colors h-11"
                      >
                        <td className="py-2.5 px-6 font-medium text-slate-100">
                          {matchedQuiz ? (
                            <button
                              type="button"
                              onClick={() => onStartQuiz(matchedQuiz)}
                              className="text-left hover:text-sky-400 transition-colors truncate max-w-[260px] block"
                            >
                              {attempt.quizTitle}
                            </button>
                          ) : (
                            <span className="truncate max-w-[260px] block">
                              {attempt.quizTitle}
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-4 text-xs text-slate-400 whitespace-nowrap">
                          {attempt.subject}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-200 whitespace-nowrap">
                          {attempt.score}/{attempt.totalQuestions}
                        </td>
                        <td
                          className={`py-2.5 px-4 text-right font-mono tabular-nums whitespace-nowrap ${
                            attempt.accuracy >= 80
                              ? 'text-emerald-400'
                              : attempt.accuracy >= 50
                              ? 'text-sky-400'
                              : 'text-rose-400'
                          }`}
                        >
                          {attempt.accuracy}%
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums text-sky-400 whitespace-nowrap">
                          +{attempt.xpEarned}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-400 whitespace-nowrap">
                          {formatDuration(attempt.durationSeconds)}
                        </td>
                        <td className="py-2.5 px-6 text-right font-mono tabular-nums text-xs text-slate-400 whitespace-nowrap">
                          {formatDate(attempt.completedAt)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
};

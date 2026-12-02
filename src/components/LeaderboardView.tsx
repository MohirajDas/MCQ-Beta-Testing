import React, { useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import { Award, Flame, LogIn, Trophy } from 'lucide-react';
import { LeaderboardProfile } from '../types/quiz';

interface LeaderboardViewProps {
  entries: LeaderboardProfile[];
  loading: boolean;
  user: User | null;
  onSignIn: () => Promise<void>;
  onBrowsePractice: () => void;
}

type SortKey = 'xp' | 'accuracy' | 'streak';

export const LeaderboardView: React.FC<LeaderboardViewProps> = ({
  entries,
  loading,
  user,
  onSignIn,
  onBrowsePractice,
}) => {
  const [sortBy, setSortBy] = useState<SortKey>('xp');

  const sortedEntries = useMemo(() => {
    const copy = [...entries];
    copy.sort((a, b) => {
      if (sortBy === 'accuracy') {
        if (b.averageAccuracy !== a.averageAccuracy) {
          return b.averageAccuracy - a.averageAccuracy;
        }
        return b.totalXp - a.totalXp;
      }
      if (sortBy === 'streak') {
        if (b.bestStreak !== a.bestStreak) {
          return b.bestStreak - a.bestStreak;
        }
        return b.totalXp - a.totalXp;
      }
      if (b.totalXp !== a.totalXp) return b.totalXp - a.totalXp;
      return b.averageAccuracy - a.averageAccuracy;
    });
    return copy;
  }, [entries, sortBy]);

  const topThree = sortedEntries.slice(0, 3);
  const currentUserRank = user
    ? sortedEntries.findIndex((e) => e.userId === user.uid) + 1
    : 0;

  return (
    <div className="space-y-8">
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-800/80">
        <div className="space-y-2">
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-50 font-display">
            Student Leaderboard
          </h1>
          <p className="text-sm sm:text-base text-slate-400">
            Earn XP from every correct answer, accuracy milestone, and active study streak.
          </p>
        </div>

        <div
          role="group"
          aria-label="Sort leaderboard"
          className="inline-flex items-center gap-1 p-1 bg-[#131924] border border-slate-800 rounded-lg shrink-0"
        >
          <button
            type="button"
            onClick={() => setSortBy('xp')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              sortBy === 'xp' ? 'bg-slate-800 text-slate-50' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Total XP
          </button>
          <button
            type="button"
            onClick={() => setSortBy('accuracy')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              sortBy === 'accuracy'
                ? 'bg-slate-800 text-slate-50'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Accuracy
          </button>
          <button
            type="button"
            onClick={() => setSortBy('streak')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              sortBy === 'streak'
                ? 'bg-slate-800 text-slate-50'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Best Streak
          </button>
        </div>
      </section>

      {/* Scoring Rules Summary Strip */}
      <section className="bg-[#131924] border border-slate-800 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3">
          <Award className="w-5 h-5 text-sky-400 shrink-0 mt-0.5 sm:mt-0" />
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            Scoring formula: <span className="font-mono text-slate-100">+10 XP</span> per
            correct answer · <span className="font-mono text-slate-100">+25 XP</span> completion
            bonus · <span className="font-mono text-slate-100">+30 XP</span> for 80%+ accuracy ·
            Streak continues on 50%+ scores.
          </p>
        </div>
        {!user ? (
          <button
            type="button"
            onClick={() => void onSignIn()}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-950 bg-sky-400 rounded-lg hover:bg-sky-300 transition-colors whitespace-nowrap shrink-0"
          >
            <LogIn className="w-3.5 h-3.5" />
            Sign in to Compete
          </button>
        ) : currentUserRank > 0 ? (
          <span className="text-xs font-mono tabular-nums text-sky-400 shrink-0">
            Your Rank: #{currentUserRank} of {sortedEntries.length}
          </span>
        ) : null}
      </section>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-36 bg-[#131924] border border-slate-800 rounded-xl animate-pulse"
            />
          ))}
        </div>
      ) : sortedEntries.length === 0 ? (
        <div className="bg-[#131924] border border-slate-800 rounded-xl p-10 text-center space-y-4">
          <h2 className="text-lg font-semibold text-slate-100">
            The leaderboard is ready for the first contender
          </h2>
          <p className="text-sm text-slate-400 max-w-md mx-auto">
            Sign in and complete a practice quiz to claim the #1 rank and start your XP streak.
          </p>
          <button
            type="button"
            onClick={onBrowsePractice}
            className="px-5 py-2.5 text-sm font-semibold text-slate-950 bg-sky-400 rounded-lg hover:bg-sky-300 transition-colors whitespace-nowrap"
          >
            Start Practicing
          </button>
        </div>
      ) : (
        <>
          {/* Top 3 Podium */}
          <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {topThree.map((entry, idx) => {
              const rank = idx + 1;
              const isMe = user?.uid === entry.userId;
              const rankColor =
                rank === 1
                  ? 'text-amber-400 border-amber-500/40'
                  : rank === 2
                  ? 'text-slate-200 border-slate-600'
                  : 'text-sky-400 border-sky-500/40';
              return (
                <div
                  key={entry.userId}
                  className={`bg-[#131924] border rounded-xl p-6 space-y-4 ${
                    rank === 1 ? 'border-amber-500/40' : 'border-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className={`inline-flex items-center gap-1.5 text-xs font-mono font-semibold ${rankColor.split(' ')[0]}`}>
                      <Trophy className="w-4 h-4" />
                      Rank #{rank}
                    </span>
                    <span className="text-xs font-mono tabular-nums text-slate-400">
                      {entry.quizzesCompleted} quiz{entry.quizzesCompleted === 1 ? '' : 'zes'}
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-[#0B0F17] border border-slate-800 flex items-center justify-center text-xs font-mono font-semibold text-slate-200 shrink-0">
                      {entry.avatarInitials}
                    </div>
                    <div className="min-w-0">
                      <p className="text-base font-semibold text-slate-50 truncate font-display">
                        {entry.displayName} {isMe ? '(You)' : ''}
                      </p>
                      <p className="text-xs text-slate-400 font-mono tabular-nums">
                        {entry.averageAccuracy}% accuracy
                      </p>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-800 flex items-center justify-between text-sm font-mono tabular-nums">
                    <span className="font-semibold text-sky-400">
                      {entry.totalXp.toLocaleString()} XP
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs text-amber-400">
                      <Flame className="w-3.5 h-3.5" />
                      {entry.bestStreak} best streak
                    </span>
                  </div>
                </div>
              );
            })}
          </section>

          {/* Full Rankings Table */}
          <section className="bg-[#131924] border border-slate-800 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-xs text-slate-400">
                    <th className="py-3 px-6 font-medium">Rank</th>
                    <th className="py-3 px-4 font-medium">Student</th>
                    <th className="py-3 px-4 font-medium text-right">Quizzes</th>
                    <th className="py-3 px-4 font-medium text-right">Accuracy</th>
                    <th className="py-3 px-4 font-medium text-right">Active Streak</th>
                    <th className="py-3 px-4 font-medium text-right">Best Streak</th>
                    <th className="py-3 px-6 font-medium text-right">Total XP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70 text-sm">
                  {sortedEntries.map((entry, idx) => {
                    const rank = idx + 1;
                    const isMe = user?.uid === entry.userId;
                    return (
                      <tr
                        key={entry.userId}
                        className={`h-12 transition-colors ${
                          isMe ? 'bg-sky-950/20' : 'hover:bg-slate-800/30'
                        }`}
                      >
                        <td className="py-2.5 px-6 font-mono tabular-nums text-slate-300 font-semibold whitespace-nowrap">
                          #{rank}
                        </td>
                        <td className="py-2.5 px-4">
                          <div className="flex items-center gap-3">
                            <span className="w-7 h-7 rounded bg-[#0B0F17] border border-slate-800 inline-flex items-center justify-center text-[11px] font-mono text-slate-300 shrink-0">
                              {entry.avatarInitials}
                            </span>
                            <span className="font-medium text-slate-100 truncate max-w-[200px]">
                              {entry.displayName}
                              {isMe && (
                                <span className="ml-2 text-xs text-sky-400 font-normal">
                                  You
                                </span>
                              )}
                            </span>
                          </div>
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-300">
                          {entry.quizzesCompleted}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums text-emerald-400">
                          {entry.averageAccuracy}%
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-300">
                          {entry.currentStreak}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums text-amber-400">
                          {entry.bestStreak}
                        </td>
                        <td className="py-2.5 px-6 text-right font-mono tabular-nums font-semibold text-sky-400">
                          {entry.totalXp.toLocaleString()}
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

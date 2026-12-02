import React, { useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import { Download, Play, Search, Trash2, Upload } from 'lucide-react';
import { Quiz, QuizDifficulty } from '../types/quiz';

interface PracticeViewProps {
  quizzes: Quiz[];
  loading: boolean;
  user: User | null;
  onStartQuiz: (quiz: Quiz) => void;
  onNavigateUpload: () => void;
  onDeleteQuiz: (quizId: string) => Promise<void>;
}

const DIFFICULTIES: ('All' | QuizDifficulty)[] = [
  'All',
  'Beginner',
  'Intermediate',
  'Advanced',
];

export const PracticeView: React.FC<PracticeViewProps> = ({
  quizzes,
  loading,
  user,
  onStartQuiz,
  onNavigateUpload,
  onDeleteQuiz,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState<'All' | QuizDifficulty>('All');
  const [subjectFilter, setSubjectFilter] = useState<string>('All');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const subjects = useMemo(() => {
    const unique = Array.from(new Set(quizzes.map((q) => q.subject))).sort();
    return ['All', ...unique];
  }, [quizzes]);

  const filteredQuizzes = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return quizzes.filter((quiz) => {
      if (difficultyFilter !== 'All' && quiz.difficulty !== difficultyFilter) return false;
      if (subjectFilter !== 'All' && quiz.subject !== subjectFilter) return false;
      if (!query) return true;
      return (
        quiz.title.toLowerCase().includes(query) ||
        quiz.subject.toLowerCase().includes(query) ||
        (quiz.description?.toLowerCase().includes(query) ?? false)
      );
    });
  }, [quizzes, searchQuery, difficultyFilter, subjectFilter]);

  const handleExportJson = (quiz: Quiz) => {
    const exportPayload = {
      title: quiz.title,
      description: quiz.description || '',
      subject: quiz.subject,
      difficulty: quiz.difficulty,
      timeLimitMinutes: quiz.timeLimitMinutes,
      questions: quiz.questions,
    };
    const blob = new Blob([JSON.stringify(exportPayload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${quiz.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleDelete = async (quizId: string) => {
    setDeletingId(quizId);
    try {
      await onDeleteQuiz(quizId);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-8">
      {/* Editorial Hero Strip */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-slate-800/80">
        <div className="max-w-2xl space-y-3">
          <p className="text-xs font-medium tracking-wide text-sky-400">
            Made by Mohiraj Das · Beta Testing Only
          </p>
          <h1
            className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-50 font-display"
            style={{ textWrap: 'balance' }}
          >
            Practice MCQ Quizzes & Track Mastery
          </h1>
          <p className="text-base text-slate-300 leading-relaxed">
            Upload structured JSON question banks, run timed or instant-feedback practice sessions,
            and measure accuracy improvements against the live student leaderboard.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onNavigateUpload}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-slate-950 bg-sky-400 rounded-lg hover:bg-sky-300 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300"
          >
            <Upload className="w-4 h-4 shrink-0" />
            Upload MCQ JSON
          </button>
        </div>
      </section>

      {/* Filter & Search Toolbar */}
      <section className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 sm:flex-initial sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search quizzes or subjects..."
              aria-label="Search quizzes or subjects"
              className="w-full h-10 pl-10 pr-4 text-sm bg-[#131924] border border-slate-800 rounded-lg text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
            />
          </div>

          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            aria-label="Filter by subject"
            className="h-10 px-3 text-sm bg-[#131924] border border-slate-800 rounded-lg text-slate-200 focus:outline-none focus:border-sky-400"
          >
            {subjects.map((sub) => (
              <option key={sub} value={sub}>
                {sub === 'All' ? 'All Subjects' : sub}
              </option>
            ))}
          </select>
        </div>

        {/* Interactive Difficulty Segmented Control */}
        <div
          role="group"
          aria-label="Filter by difficulty"
          className="inline-flex items-center gap-1 p-1 bg-[#131924] border border-slate-800 rounded-lg overflow-x-auto"
        >
          {DIFFICULTIES.map((level) => {
            const active = difficultyFilter === level;
            return (
              <button
                key={level}
                type="button"
                onClick={() => setDifficultyFilter(level)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-slate-800 text-slate-50'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {level}
              </button>
            );
          })}
        </div>
      </section>

      {/* Quiz Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-56 bg-[#131924] border border-slate-800 rounded-xl p-6 animate-pulse flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="h-3 w-36 bg-slate-800 rounded" />
                <div className="h-5 w-3/4 bg-slate-800 rounded" />
                <div className="h-4 w-full bg-slate-800/70 rounded" />
              </div>
              <div className="h-10 w-full bg-slate-800 rounded-lg" />
            </div>
          ))}
        </div>
      ) : filteredQuizzes.length === 0 ? (
        <div className="bg-[#131924] border border-slate-800 rounded-xl p-10 text-center space-y-4">
          <h2 className="text-lg font-semibold text-slate-100">
            No matching practice quizzes found
          </h2>
          <p className="text-sm text-slate-400 max-w-md mx-auto">
            Try clearing your search filters, or upload a new MCQ JSON bank to build a custom quiz.
          </p>
          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setDifficultyFilter('All');
                setSubjectFilter('All');
              }}
              className="px-4 py-2 text-sm font-medium text-slate-200 bg-slate-800 rounded-lg hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0"
            >
              Reset filters
            </button>
            <button
              type="button"
              onClick={onNavigateUpload}
              className="px-4 py-2 text-sm font-semibold text-slate-950 bg-sky-400 rounded-lg hover:bg-sky-300 transition-colors whitespace-nowrap shrink-0"
            >
              Upload MCQ JSON
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredQuizzes.map((quiz) => {
            const isOwner = Boolean(
              user && quiz.creatorId === user.uid && !quiz.id.startsWith('starter_')
            );
            return (
              <article
                key={quiz.id}
                className="bg-[#131924] border border-slate-800 rounded-xl p-6 flex flex-col justify-between gap-5 hover:border-slate-700 transition-colors"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                    <span className="truncate">
                      {quiz.subject} · {quiz.difficulty}
                    </span>
                    <span className="font-mono tabular-nums shrink-0">
                      {quiz.visibility === 'private' ? 'Private' : 'Public'}
                    </span>
                  </div>

                  <h2 className="text-lg font-semibold text-slate-50 leading-snug line-clamp-2 font-display">
                    {quiz.title}
                  </h2>

                  <p className="text-sm text-slate-400 leading-relaxed line-clamp-2">
                    {quiz.description || `Practice assessment created by ${quiz.creatorName}.`}
                  </p>
                </div>

                <div className="space-y-4 pt-2 border-t border-slate-800/80">
                  <div className="flex items-center justify-between text-xs text-slate-400 font-mono tabular-nums">
                    <span>
                      {quiz.questionCount} Qs · {quiz.timeLimitMinutes} min
                    </span>
                    <span>{quiz.totalAttempts} attempts</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onStartQuiz(quiz)}
                      className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-slate-950 bg-sky-400 rounded-lg hover:bg-sky-300 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300"
                    >
                      <Play className="w-4 h-4 shrink-0" />
                      Start Practice
                    </button>

                    <button
                      type="button"
                      onClick={() => handleExportJson(quiz)}
                      title="Download quiz JSON"
                      aria-label={`Export ${quiz.title} as JSON`}
                      className="h-10 w-10 inline-flex items-center justify-center text-slate-300 bg-[#0B0F17] border border-slate-800 rounded-lg hover:border-slate-700 hover:text-white transition-colors shrink-0"
                    >
                      <Download className="w-4 h-4" />
                    </button>

                    {isOwner && (
                      <button
                        type="button"
                        disabled={deletingId === quiz.id}
                        onClick={() => void handleDelete(quiz.id)}
                        title="Delete your quiz"
                        aria-label={`Delete ${quiz.title}`}
                        className="h-10 w-10 inline-flex items-center justify-center text-rose-400 bg-[#0B0F17] border border-slate-800 rounded-lg hover:border-rose-500/50 hover:bg-rose-950/30 transition-colors shrink-0 disabled:opacity-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};

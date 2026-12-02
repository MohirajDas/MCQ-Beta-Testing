import React, { useMemo, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileJson,
  LogIn,
  Upload,
} from 'lucide-react';
import { SAMPLE_UPLOAD_JSON } from '../data/starterQuizzes';
import { CreateQuizInput } from '../lib/firebase';
import {
  BLUEPRINT_LIMITS,
  parseMcqJson,
  QuizDifficulty,
  QuizVisibility,
} from '../types/quiz';

interface JsonUploaderViewProps {
  user: User | null;
  onSignIn: () => Promise<void>;
  onCreateQuiz: (input: CreateQuizInput) => Promise<string>;
  onQuizCreated: () => void;
}

export const JsonUploaderView: React.FC<JsonUploaderViewProps> = ({
  user,
  onSignIn,
  onCreateQuiz,
  onQuizCreated,
}) => {
  const [title, setTitle] = useState('Modern Web & TypeScript Essentials');
  const [subject, setSubject] = useState('Web Engineering');
  const [description, setDescription] = useState(
    'Practice questions covering TypeScript narrowing, React hooks, and browser performance.'
  );
  const [difficulty, setDifficulty] = useState<QuizDifficulty>('Intermediate');
  const [visibility, setVisibility] = useState<QuizVisibility>('public');
  const [timeLimitMinutes, setTimeLimitMinutes] = useState<number>(8);
  const [jsonText, setJsonText] = useState<string>(SAMPLE_UPLOAD_JSON);
  const [dragActive, setDragActive] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [publishError, setPublishError] = useState<string | null>(null);
  const [publishedId, setPublishedId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const parsedResult = useMemo(() => parseMcqJson(jsonText), [jsonText]);

  const applyParsedMetadata = (rawText: string) => {
    setJsonText(rawText);
    const res = parseMcqJson(rawText);
    if (res.ok && res.data) {
      if (res.data.title) setTitle(res.data.title);
      if (res.data.subject) setSubject(res.data.subject);
      if (res.data.description) setDescription(res.data.description);
      if (res.data.difficulty) setDifficulty(res.data.difficulty);
      if (res.data.timeLimitMinutes) setTimeLimitMinutes(res.data.timeLimitMinutes);
    }
  };

  const handleFile = async (file: File) => {
    if (!file.name.toLowerCase().endsWith('.json') && file.type !== 'application/json') {
      setPublishError('Please upload a valid .json file.');
      return;
    }
    setPublishError(null);
    const text = await file.text();
    applyParsedMetadata(text);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void handleFile(file);
  };

  const handleDownloadTemplate = () => {
    const blob = new Blob([SAMPLE_UPLOAD_JSON], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'prepdeck-mcq-template.json';
    link.click();
    URL.revokeObjectURL(url);
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    setPublishError(null);
    setPublishedId(null);

    if (!parsedResult.ok || !parsedResult.data) {
      setPublishError('Fix JSON validation errors before publishing.');
      return;
    }
    if (title.trim().length < BLUEPRINT_LIMITS.MIN_TITLE_LENGTH) {
      setPublishError('Quiz title must be at least 2 characters.');
      return;
    }
    if (subject.trim().length < BLUEPRINT_LIMITS.MIN_SUBJECT_LENGTH) {
      setPublishError('Subject must be at least 2 characters.');
      return;
    }

    if (!user) {
      setPublishing(true);
      try {
        await onSignIn();
      } catch (err) {
        setPublishError(
          err instanceof Error ? err.message : 'Sign-in failed. Please try again.'
        );
        setPublishing(false);
        return;
      }
    }

    setPublishing(true);
    try {
      const id = await onCreateQuiz({
        title: title.trim(),
        description: description.trim(),
        subject: subject.trim(),
        difficulty,
        visibility,
        timeLimitMinutes,
        questions: parsedResult.data.questions,
      });
      setPublishedId(id);
    } catch (err) {
      setPublishError(
        err instanceof Error ? err.message : 'Failed to publish quiz to database.'
      );
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div className="space-y-8">
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-800/80">
        <div className="space-y-2 max-w-2xl">
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-50 font-display">
            Upload MCQs via JSON
          </h1>
          <p className="text-sm sm:text-base text-slate-400 leading-relaxed">
            Drop a <span className="font-mono text-slate-300">.json</span> file or paste an array
            of multiple-choice questions. Supports numeric{' '}
            <span className="font-mono text-slate-300">correctIndex</span>, letter keys (
            <span className="font-mono text-slate-300">"A"–"F"</span>), or exact answer text.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => applyParsedMetadata(SAMPLE_UPLOAD_JSON)}
            className="px-3.5 py-2 text-xs font-medium text-slate-200 bg-[#131924] border border-slate-800 rounded-lg hover:border-slate-700 transition-colors whitespace-nowrap shrink-0"
          >
            Load Sample
          </button>
          <button
            type="button"
            onClick={handleDownloadTemplate}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-200 bg-[#131924] border border-slate-800 rounded-lg hover:border-slate-700 transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            Template
          </button>
        </div>
      </section>

      <form onSubmit={(e) => void handlePublish(e)} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Zone: Metadata + Dropzone + JSON Editor */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-[#131924] border border-slate-800 rounded-xl p-6 space-y-4">
            <h2 className="text-base font-semibold text-slate-100 font-display">
              Quiz Configuration
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Quiz Title
                </label>
                <input
                  type="text"
                  required
                  maxLength={BLUEPRINT_LIMITS.MAX_TITLE_LENGTH}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Operating Systems Midterm Practice"
                  className="w-full h-10 px-3.5 text-sm bg-[#0B0F17] border border-slate-800 rounded-lg text-slate-100 focus:outline-none focus:border-sky-400"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Subject
                </label>
                <input
                  type="text"
                  required
                  maxLength={BLUEPRINT_LIMITS.MAX_SUBJECT_LENGTH}
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="e.g., Computer Science"
                  className="w-full h-10 px-3.5 text-sm bg-[#0B0F17] border border-slate-800 rounded-lg text-slate-100 focus:outline-none focus:border-sky-400"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Difficulty
                </label>
                <select
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value as QuizDifficulty)}
                  className="w-full h-10 px-3 text-sm bg-[#0B0F17] border border-slate-800 rounded-lg text-slate-100 focus:outline-none focus:border-sky-400"
                >
                  <option value="Beginner">Beginner</option>
                  <option value="Intermediate">Intermediate</option>
                  <option value="Advanced">Advanced</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Time Limit (minutes)
                </label>
                <input
                  type="number"
                  min={BLUEPRINT_LIMITS.MIN_TIME_LIMIT}
                  max={BLUEPRINT_LIMITS.MAX_TIME_LIMIT}
                  value={timeLimitMinutes}
                  onChange={(e) =>
                    setTimeLimitMinutes(Math.max(1, Math.min(180, Number(e.target.value) || 1)))
                  }
                  className="w-full h-10 px-3.5 text-sm font-mono tabular-nums bg-[#0B0F17] border border-slate-800 rounded-lg text-slate-100 focus:outline-none focus:border-sky-400"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Visibility
                </label>
                <select
                  value={visibility}
                  onChange={(e) => setVisibility(e.target.value as QuizVisibility)}
                  className="w-full h-10 px-3 text-sm bg-[#0B0F17] border border-slate-800 rounded-lg text-slate-100 focus:outline-none focus:border-sky-400"
                >
                  <option value="public">Public (All students)</option>
                  <option value="private">Private (Only me)</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Description (optional)
                </label>
                <input
                  type="text"
                  maxLength={BLUEPRINT_LIMITS.MAX_DESCRIPTION_LENGTH}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Short summary of topics covered"
                  className="w-full h-10 px-3.5 text-sm bg-[#0B0F17] border border-slate-800 rounded-lg text-slate-100 focus:outline-none focus:border-sky-400"
                />
              </div>
            </div>
          </div>

          {/* Drag & Drop File Zone + JSON Editor */}
          <div className="bg-[#131924] border border-slate-800 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-base font-semibold text-slate-100 font-display">
                MCQ JSON Input
              </h2>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-sky-400 bg-[#0B0F17] border border-slate-800 rounded-lg hover:border-sky-500/50 transition-colors whitespace-nowrap shrink-0"
              >
                <FileJson className="w-3.5 h-3.5" />
                Choose .json File
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handleFile(file);
                }}
              />
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={handleDrop}
              className={`border border-dashed rounded-lg p-4 text-center transition-colors ${
                dragActive
                  ? 'border-sky-400 bg-sky-950/20'
                  : 'border-slate-700 bg-[#0B0F17]/60'
              }`}
            >
              <p className="text-xs text-slate-400">
                Drag and drop a <span className="font-mono text-slate-200">.json</span> file here,
                or edit the JSON payload directly below.
              </p>
            </div>

            <textarea
              value={jsonText}
              onChange={(e) => setJsonText(e.target.value)}
              rows={15}
              spellCheck={false}
              aria-label="MCQ JSON payload editor"
              className="w-full p-4 text-xs leading-relaxed font-mono bg-[#0B0F17] border border-slate-800 rounded-lg text-slate-200 focus:outline-none focus:border-sky-400 resize-y"
            />
          </div>
        </div>

        {/* Right Zone: Live Schema Validation & Preview */}
        <div className="lg:col-span-5 bg-[#131924] border border-slate-800 rounded-xl p-6 space-y-5">
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-800">
            <h2 className="text-base font-semibold text-slate-100 font-display">
              Live Validation & Preview
            </h2>
            {parsedResult.ok && parsedResult.data ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400 font-mono tabular-nums">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                {parsedResult.data.questions.length} valid MCQs
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-400">
                <AlertCircle className="w-4 h-4 shrink-0" />
                Needs fixes
              </span>
            )}
          </div>

          {!parsedResult.ok ? (
            <div className="space-y-2.5 bg-rose-950/20 border border-rose-800/40 rounded-lg p-4">
              <p className="text-xs font-semibold text-rose-300">Validation Errors</p>
              <ul className="space-y-1.5 text-xs text-rose-200 list-disc pl-4">
                {parsedResult.errors.map((err, i) => (
                  <li key={i}>{err}</li>
                ))}
              </ul>
            </div>
          ) : (
            <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
              {parsedResult.data?.questions.map((q, idx) => (
                <div
                  key={q.id}
                  className="p-4 bg-[#0B0F17] border border-slate-800/80 rounded-lg space-y-2"
                >
                  <p className="text-xs font-medium text-slate-100 leading-relaxed">
                    <span className="font-mono text-slate-400 mr-1.5">
                      {String(idx + 1).padStart(2, '0')}.
                    </span>
                    {q.prompt}
                  </p>
                  <div className="space-y-1">
                    {q.options.map((opt, optIdx) => {
                      const isCorrect = optIdx === q.correctIndex;
                      return (
                        <div
                          key={optIdx}
                          className={`text-xs px-2.5 py-1 rounded flex items-center justify-between gap-2 ${
                            isCorrect
                              ? 'bg-emerald-950/30 text-emerald-300 border border-emerald-700/40'
                              : 'text-slate-400'
                          }`}
                        >
                          <span className="truncate">
                            <span className="font-mono mr-1.5">
                              {String.fromCharCode(65 + optIdx)}.
                            </span>
                            {opt}
                          </span>
                          {isCorrect && (
                            <span className="text-[11px] font-medium text-emerald-400 shrink-0">
                              Correct
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          {publishError && (
            <div className="p-3 bg-rose-950/30 border border-rose-800/40 rounded-lg text-xs text-rose-300">
              {publishError}
            </div>
          )}

          {publishedId && (
            <div className="p-4 bg-emerald-950/20 border border-emerald-800/40 rounded-lg space-y-2">
              <div className="flex items-center gap-2 text-sm font-medium text-emerald-300">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                Practice quiz published successfully
              </div>
              <button
                type="button"
                onClick={onQuizCreated}
                className="text-xs font-medium text-sky-400 hover:text-sky-300 underline underline-offset-4"
              >
                Open in Practice Library →
              </button>
            </div>
          )}

          <button
            type="submit"
            disabled={!parsedResult.ok || publishing}
            className="w-full py-2.5 px-4 inline-flex items-center justify-center gap-2 text-sm font-semibold text-slate-950 bg-sky-400 rounded-lg hover:bg-sky-300 transition-colors disabled:opacity-50 whitespace-nowrap"
          >
            {!user ? <LogIn className="w-4 h-4" /> : <Upload className="w-4 h-4" />}
            {publishing
              ? 'Publishing Quiz...'
              : user
              ? 'Publish Practice Quiz'
              : 'Sign in & Publish Quiz'}
          </button>
        </div>
      </form>
    </div>
  );
};

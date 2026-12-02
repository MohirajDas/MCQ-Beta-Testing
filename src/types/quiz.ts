import { Timestamp } from 'firebase/firestore';

export const BLUEPRINT_LIMITS = {
  MAX_ID_LENGTH: 128,
  ID_PATTERN: /^[a-zA-Z0-9_\-]+$/,
  MAX_CREATOR_NAME_LENGTH: 80,
  MIN_TITLE_LENGTH: 2,
  MAX_TITLE_LENGTH: 120,
  MAX_DESCRIPTION_LENGTH: 500,
  MIN_SUBJECT_LENGTH: 2,
  MAX_SUBJECT_LENGTH: 60,
  MIN_TIME_LIMIT: 1,
  MAX_TIME_LIMIT: 180,
  MIN_QUESTIONS: 1,
  MAX_QUESTIONS: 100,
  MAX_PROMPT_LENGTH: 2000,
  MIN_OPTIONS: 2,
  MAX_OPTIONS: 6,
  MAX_OPTION_LENGTH: 500,
  MAX_EXPLANATION_LENGTH: 1000,
  MAX_DISPLAY_NAME_LENGTH: 60,
} as const;

export type QuizDifficulty = 'Beginner' | 'Intermediate' | 'Advanced';
export type QuizVisibility = 'public' | 'private';

export interface McqQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation?: string;
}

export interface Quiz {
  id: string;
  creatorId: string;
  creatorName: string;
  title: string;
  description?: string;
  subject: string;
  difficulty: QuizDifficulty;
  visibility: QuizVisibility;
  timeLimitMinutes: number;
  questionCount: number;
  questions: McqQuestion[];
  totalAttempts: number;
  createdAt?: Timestamp | Date | string;
  updatedAt?: Timestamp | Date | string;
  isStarter?: boolean;
}

export interface QuizAttempt {
  id: string;
  userId: string;
  quizId: string;
  quizTitle: string;
  subject: string;
  score: number;
  totalQuestions: number;
  accuracy: number;
  xpEarned: number;
  durationSeconds: number;
  selectedAnswers: number[];
  completedAt?: Timestamp | Date | string;
}

export interface LeaderboardProfile {
  userId: string;
  displayName: string;
  avatarInitials: string;
  totalXp: number;
  quizzesCompleted: number;
  totalCorrect: number;
  totalAnswered: number;
  averageAccuracy: number;
  currentStreak: number;
  bestStreak: number;
  isPublic: boolean;
  updatedAt?: Timestamp | Date | string;
}

export interface ParsedQuizPayload {
  title?: string;
  description?: string;
  subject?: string;
  difficulty?: QuizDifficulty;
  timeLimitMinutes?: number;
  questions: McqQuestion[];
}

export interface JsonParseResult {
  ok: boolean;
  data?: ParsedQuizPayload;
  errors: string[];
}

function resolveCorrectIndex(raw: Record<string, unknown>, options: string[]): number | null {
  if (typeof raw.correctIndex === 'number' && Number.isInteger(raw.correctIndex)) {
    return raw.correctIndex >= 0 && raw.correctIndex < options.length ? raw.correctIndex : null;
  }
  if (typeof raw.correctOption === 'number' && Number.isInteger(raw.correctOption)) {
    return raw.correctOption >= 0 && raw.correctOption < options.length ? raw.correctOption : null;
  }
  const answerRaw = raw.correctAnswer ?? raw.answer ?? raw.correct;
  if (typeof answerRaw === 'number' && Number.isInteger(answerRaw)) {
    return answerRaw >= 0 && answerRaw < options.length ? answerRaw : null;
  }
  if (typeof answerRaw === 'string') {
    const trimmed = answerRaw.trim();
    const letterMatch = /^[A-Fa-f]$/.exec(trimmed);
    if (letterMatch) {
      const idx = trimmed.toUpperCase().charCodeAt(0) - 65;
      return idx >= 0 && idx < options.length ? idx : null;
    }
    const optionIdx = options.findIndex(
      (opt) => opt.trim().toLowerCase() === trimmed.toLowerCase()
    );
    if (optionIdx !== -1) return optionIdx;
  }
  return null;
}

export function parseMcqJson(rawText: string): JsonParseResult {
  const errors: string[] = [];
  if (!rawText.trim()) {
    return { ok: false, errors: ['JSON input is empty. Paste JSON or drop a .json file.'] };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch (err) {
    return {
      ok: false,
      errors: [`Invalid JSON syntax: ${err instanceof Error ? err.message : 'Unable to parse'}`],
    };
  }

  let rawQuestions: unknown[] = [];
  const meta: Omit<ParsedQuizPayload, 'questions'> = {};

  if (Array.isArray(parsed)) {
    rawQuestions = parsed;
  } else if (parsed && typeof parsed === 'object') {
    const obj = parsed as Record<string, unknown>;
    if (typeof obj.title === 'string' && obj.title.trim()) {
      meta.title = obj.title.trim().slice(0, BLUEPRINT_LIMITS.MAX_TITLE_LENGTH);
    }
    if (typeof obj.description === 'string' && obj.description.trim()) {
      meta.description = obj.description.trim().slice(0, BLUEPRINT_LIMITS.MAX_DESCRIPTION_LENGTH);
    }
    if (typeof obj.subject === 'string' && obj.subject.trim()) {
      meta.subject = obj.subject.trim().slice(0, BLUEPRINT_LIMITS.MAX_SUBJECT_LENGTH);
    }
    if (
      obj.difficulty === 'Beginner' ||
      obj.difficulty === 'Intermediate' ||
      obj.difficulty === 'Advanced'
    ) {
      meta.difficulty = obj.difficulty;
    }
    if (
      typeof obj.timeLimitMinutes === 'number' &&
      Number.isInteger(obj.timeLimitMinutes) &&
      obj.timeLimitMinutes >= BLUEPRINT_LIMITS.MIN_TIME_LIMIT &&
      obj.timeLimitMinutes <= BLUEPRINT_LIMITS.MAX_TIME_LIMIT
    ) {
      meta.timeLimitMinutes = obj.timeLimitMinutes;
    }

    if (Array.isArray(obj.questions)) {
      rawQuestions = obj.questions;
    } else if (Array.isArray(obj.mcqs)) {
      rawQuestions = obj.mcqs;
    } else if (Array.isArray(obj.items)) {
      rawQuestions = obj.items;
    } else {
      return {
        ok: false,
        errors: ['Expected a JSON array of questions or an object containing a "questions" array.'],
      };
    }
  } else {
    return {
      ok: false,
      errors: ['Root JSON value must be an object with "questions" or an array of questions.'],
    };
  }

  if (rawQuestions.length < BLUEPRINT_LIMITS.MIN_QUESTIONS) {
    return { ok: false, errors: ['At least 1 question is required.'] };
  }
  if (rawQuestions.length > BLUEPRINT_LIMITS.MAX_QUESTIONS) {
    return {
      ok: false,
      errors: [`Maximum ${BLUEPRINT_LIMITS.MAX_QUESTIONS} questions allowed per quiz (found ${rawQuestions.length}).`],
    };
  }

  const questions: McqQuestion[] = [];
  rawQuestions.forEach((item, index) => {
    const label = `Question #${index + 1}`;
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      errors.push(`${label}: Must be a JSON object.`);
      return;
    }
    const qObj = item as Record<string, unknown>;
    const promptRaw = qObj.prompt ?? qObj.question ?? qObj.text;
    if (typeof promptRaw !== 'string' || !promptRaw.trim()) {
      errors.push(`${label}: Missing non-empty "prompt" or "question" string.`);
      return;
    }
    const prompt = promptRaw.trim().slice(0, BLUEPRINT_LIMITS.MAX_PROMPT_LENGTH);

    const optionsRaw = qObj.options ?? qObj.choices;
    if (!Array.isArray(optionsRaw)) {
      errors.push(`${label}: Missing "options" array.`);
      return;
    }
    const options = optionsRaw
      .map((opt) => (typeof opt === 'string' ? opt.trim().slice(0, BLUEPRINT_LIMITS.MAX_OPTION_LENGTH) : ''))
      .filter((opt) => opt.length > 0);

    if (options.length < BLUEPRINT_LIMITS.MIN_OPTIONS || options.length > BLUEPRINT_LIMITS.MAX_OPTIONS) {
      errors.push(
        `${label}: Must have between ${BLUEPRINT_LIMITS.MIN_OPTIONS} and ${BLUEPRINT_LIMITS.MAX_OPTIONS} non-empty string options.`
      );
      return;
    }

    const correctIndex = resolveCorrectIndex(qObj, options);
    if (correctIndex === null) {
      errors.push(
        `${label}: Invalid or missing "correctIndex" (0-${options.length - 1}) or matching "answer" string/letter.`
      );
      return;
    }

    const explanationRaw = qObj.explanation ?? qObj.rationale;
    const explanation =
      typeof explanationRaw === 'string' && explanationRaw.trim()
        ? explanationRaw.trim().slice(0, BLUEPRINT_LIMITS.MAX_EXPLANATION_LENGTH)
        : undefined;

    const rawId = typeof qObj.id === 'string' && BLUEPRINT_LIMITS.ID_PATTERN.test(qObj.id)
      ? qObj.id.slice(0, 64)
      : `q_${index + 1}`;

    questions.push({
      id: rawId,
      prompt,
      options,
      correctIndex,
      ...(explanation ? { explanation } : {}),
    });
  });

  if (errors.length > 0) {
    return { ok: false, errors: errors.slice(0, 8) };
  }

  return {
    ok: true,
    data: {
      ...meta,
      questions,
    },
    errors: [],
  };
}

import { legacyPlan, lessons } from '../data/lessons';

export const LESSON_PROGRESS_KEY = 'python-course-progress-v2';
export const TASK_PROGRESS_KEY = 'python-course-tasks-v1';
export const LEGACY_LESSON_KEY = 'python-course-progress';
export const LEGACY_TASK_KEY = 'pyc-completed';
export const LEGACY_PRACTICE_KEY = 'pygen_v3';
export const MISTAKES_KEY = 'python-course-mistakes-v1';
export const CERTIFICATE_NAME_KEY = 'python-course-certificate-name';

export interface ProgressState {
  lessons: number[];
  tasks: string[];
}

export type MistakeSource = 'quiz' | 'game';

export interface MistakeEntry {
  id: string;
  source: MistakeSource;
  lessonId?: number;
  question: string;
  code?: string;
  options?: string[];
  correctAnswer?: number;
  correctLabel: string;
  userAnswer: string;
  explanation?: string;
  createdAt: number;
}

export interface ProgressSnapshot extends ProgressState {
  mistakes: MistakeEntry[];
  certificateName: string;
}

export function quizMistakeId(lessonId: number, question: string, code = ''): string {
  return `quiz|${lessonId}|${question}|${code}`;
}

export function gameMistakeId(question: string, code = ''): string {
  return `game|${question}|${code}`;
}

const lessonByLegacyId = new Map<number, number>(
  legacyPlan.map((item) => [item.legacyId, item.id]),
);
const lessonByAlias = new Map<string, number>();
for (const lesson of lessons) {
  lessonByAlias.set(lesson.sourceId, lesson.id);
  for (const alias of lesson.sourceIds) lessonByAlias.set(alias, lesson.id);
}
const lessonByTask = new Map<string, number>();
const taskIds = new Set<string>();
for (const lesson of lessons) {
  for (const task of lesson.tasks) {
    lessonByTask.set(task.id, lesson.id);
    taskIds.add(task.id);
  }
}

function readJson<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function uniqueNumbers(values: number[]): number[] {
  const valid = new Set(lessons.map((lesson) => lesson.id));
  return [...new Set(values)].filter((value) => Number.isInteger(value) && valid.has(value));
}

function uniqueStrings(values: string[]): string[] {
  return [...new Set(values)].filter((value) => taskIds.has(value));
}

export function loadProgress(): ProgressState {
  let lessonIds: number[] = [];
  let solvedTasks: string[] = [];

  const savedLessons = readJson<unknown>(LESSON_PROGRESS_KEY);
  if (Array.isArray(savedLessons)) {
    lessonIds = uniqueNumbers(savedLessons.filter((value): value is number => typeof value === 'number'));
  } else {
    const oldLessons = readJson<unknown>(LEGACY_LESSON_KEY);
    if (Array.isArray(oldLessons)) {
      lessonIds = uniqueNumbers(
        oldLessons
          .filter((value): value is number => typeof value === 'number')
          .map((value) => lessonByLegacyId.get(value) ?? value),
      );
    }
  }

  const savedTasks = readJson<unknown>(TASK_PROGRESS_KEY);
  if (Array.isArray(savedTasks)) {
    solvedTasks = uniqueStrings(savedTasks.filter((value): value is string => typeof value === 'string'));
  } else {
    const legacyTasks = readJson<unknown>(LEGACY_TASK_KEY);
    if (Array.isArray(legacyTasks)) {
      for (const entry of legacyTasks) {
        if (typeof entry !== 'string') continue;
        if (entry.startsWith('task:')) {
          const taskId = entry.slice(5);
          if (taskIds.has(taskId)) solvedTasks.push(taskId);
          continue;
        }
        if (entry.startsWith('quiz:')) {
          const lessonId = lessonByAlias.get(entry.slice(5));
          if (lessonId) lessonIds.push(lessonId);
          continue;
        }
        if (taskIds.has(entry)) solvedTasks.push(entry);
      }
    }

    const practice = readJson<{ done?: Record<string, unknown> }>(LEGACY_PRACTICE_KEY);
    if (practice?.done && typeof practice.done === 'object') {
      for (const [key, value] of Object.entries(practice.done)) {
        if (!value) continue;
        const lessonId = lessonByAlias.get(key);
        if (lessonId) lessonIds.push(lessonId);
        if (taskIds.has(key)) solvedTasks.push(key);
      }
    }
  }

  solvedTasks = uniqueStrings(solvedTasks);
  const solved = new Set(solvedTasks);
  for (const lesson of lessons) {
    if (lesson.tasks.length > 0 && lesson.tasks.every((task) => solved.has(task.id))) {
      lessonIds.push(lesson.id);
    }
  }

  return {
    lessons: uniqueNumbers(lessonIds),
    tasks: solvedTasks,
  };
}

export function saveProgress(state: ProgressState) {
  try {
    localStorage.setItem(LESSON_PROGRESS_KEY, JSON.stringify(state.lessons));
    localStorage.setItem(TASK_PROGRESS_KEY, JSON.stringify(state.tasks));
  } catch {
    // Storage can be unavailable in private mode — the course still works in memory.
  }
}

export function clearProgress() {
  for (const key of [
    LESSON_PROGRESS_KEY,
    TASK_PROGRESS_KEY,
    LEGACY_LESSON_KEY,
    LEGACY_TASK_KEY,
    LEGACY_PRACTICE_KEY,
    MISTAKES_KEY,
    CERTIFICATE_NAME_KEY,
  ]) {
    try {
      localStorage.removeItem(key);
    } catch {
      // Ignore unavailable storage.
    }
  }
}

function sanitizeMistake(value: unknown, validLessonIds: Set<number>): MistakeEntry | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const raw = value as Record<string, unknown>;
  if (typeof raw.id !== 'string' || !raw.id || typeof raw.question !== 'string' || typeof raw.correctLabel !== 'string') {
    return null;
  }
  const entry: MistakeEntry = {
    id: raw.id,
    source: raw.source === 'game' ? 'game' : 'quiz',
    question: raw.question,
    correctLabel: raw.correctLabel,
    userAnswer: typeof raw.userAnswer === 'string' ? raw.userAnswer : '',
    createdAt: typeof raw.createdAt === 'number' && Number.isFinite(raw.createdAt) ? raw.createdAt : Date.now(),
  };
  if (typeof raw.lessonId === 'number' && validLessonIds.has(raw.lessonId)) entry.lessonId = raw.lessonId;
  if (typeof raw.code === 'string' && raw.code) entry.code = raw.code;
  if (Array.isArray(raw.options)) {
    const options = raw.options.filter((option): option is string => typeof option === 'string');
    if (options.length > 0) entry.options = options;
  }
  if (typeof raw.correctAnswer === 'number' && Number.isInteger(raw.correctAnswer)) {
    entry.correctAnswer = raw.correctAnswer;
  }
  if (typeof raw.explanation === 'string' && raw.explanation) entry.explanation = raw.explanation;
  return entry;
}

function sanitizeMistakes(value: unknown): MistakeEntry[] {
  if (!Array.isArray(value)) return [];
  const validLessonIds = new Set(lessons.map((lesson) => lesson.id));
  const result: MistakeEntry[] = [];
  const seen = new Set<string>();
  for (const item of value) {
    const entry = sanitizeMistake(item, validLessonIds);
    if (!entry || seen.has(entry.id)) continue;
    seen.add(entry.id);
    result.push(entry);
    if (result.length >= 100) break;
  }
  return result;
}

export function loadMistakes(): MistakeEntry[] {
  return sanitizeMistakes(readJson<unknown>(MISTAKES_KEY));
}

export function saveMistakes(mistakes: MistakeEntry[]) {
  try {
    localStorage.setItem(MISTAKES_KEY, JSON.stringify(mistakes.slice(0, 100)));
  } catch {
    // Ignore unavailable storage.
  }
}

export function loadCertificateName(): string {
  try {
    return (localStorage.getItem(CERTIFICATE_NAME_KEY) || '').trim().slice(0, 80);
  } catch {
    return '';
  }
}

export function saveCertificateName(name: string) {
  try {
    const trimmed = name.trim().slice(0, 80);
    if (trimmed) localStorage.setItem(CERTIFICATE_NAME_KEY, trimmed);
    else localStorage.removeItem(CERTIFICATE_NAME_KEY);
  } catch {
    // Ignore unavailable storage.
  }
}

export function exportProgress(snapshot: ProgressSnapshot): string {
  return JSON.stringify(
    {
      app: 'py-genesis',
      version: 1,
      exportedAt: new Date().toISOString(),
      lessons: snapshot.lessons,
      tasks: snapshot.tasks,
      mistakes: snapshot.mistakes,
      certificateName: snapshot.certificateName,
    },
    null,
    2,
  );
}

export function parseProgressImport(text: string): ProgressSnapshot {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error('Не удалось прочитать файл: это не JSON.');
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Неверный формат файла прогресса.');
  }
  const data = parsed as Record<string, unknown>;
  if (!Array.isArray(data.lessons) || !Array.isArray(data.tasks)) {
    throw new Error('В файле нет списков пройденных уроков и решённых заданий.');
  }
  return {
    lessons: uniqueNumbers(data.lessons.filter((value): value is number => typeof value === 'number')),
    tasks: uniqueStrings(data.tasks.filter((value): value is string => typeof value === 'string')),
    mistakes: sanitizeMistakes(data.mistakes),
    certificateName: typeof data.certificateName === 'string' ? data.certificateName.trim().slice(0, 80) : '',
  };
}

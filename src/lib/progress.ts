import { legacyPlan, lessons } from '../data/lessons';

export const LESSON_PROGRESS_KEY = 'python-course-progress-v2';
export const TASK_PROGRESS_KEY = 'python-course-tasks-v1';
export const LEGACY_LESSON_KEY = 'python-course-progress';
export const LEGACY_TASK_KEY = 'pyc-completed';
export const LEGACY_PRACTICE_KEY = 'pygen_v3';

export interface ProgressState {
  lessons: number[];
  tasks: string[];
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
  ]) {
    try {
      localStorage.removeItem(key);
    } catch {
      // Ignore unavailable storage.
    }
  }
}

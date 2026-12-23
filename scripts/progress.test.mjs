import assert from 'node:assert/strict';
import test from 'node:test';
import { lessons } from '../src/data/lessons.ts';
import {
  clearProgress, exportProgress, loadProgress, parseProgressImport, quizId, saveProgress, withCompletedLessons,
} from '../src/lib/progress.ts';

const tasks = lessons.flatMap((lesson) => lesson.tasks.map((task) => task.id));
const quizzes = lessons.flatMap((lesson) => lesson.quizzes.map((quiz) => quizId(lesson.id, quiz)));

test('Каждое задание и каждый вопрос нужны для зачёта своего урока', () => {
  const all = withCompletedLessons({ lessons: [], tasks, quizzes });
  assert.deepEqual(all.lessons, lessons.filter((l) => !l.reference).map((l) => l.id));
  assert.equal(new Set(quizzes).size, quizzes.length);
  for (const lesson of lessons) {
    const state = {
      lessons: [],
      tasks: lesson.tasks.map((task) => task.id),
      quizzes: lesson.quizzes.map((quiz) => quizId(lesson.id, quiz)),
    };
    for (const key of ['tasks', 'quizzes']) {
      for (const id of state[key]) {
        const partial = { ...state, [key]: state[key].filter((v) => v !== id) };
        assert.deepEqual(withCompletedLessons(partial).lessons, [], `Урок ${lesson.id}: пропущено ${id}`);
      }
    }
  }
});

test('Старые резервные копии сохраняют зачёты; одной практики недостаточно', () => {
  const saved = parseProgressImport(JSON.stringify({ lessons: [1, 1, -1], tasks }));
  assert.deepEqual(saved.lessons, [1]);
  assert.deepEqual(saved.quizzes, []);
  assert.deepEqual(saved.tasks, tasks);
});

test('Порядок прохождения, перезагрузка, копия и сброс прогресса', () => {
  const store = new Map();
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => store.set(key, value),
    removeItem: (key) => store.delete(key),
  } });
  const lesson = lessons.find((l) => l.tasks.length && l.quizzes.length);
  const solved = {
    tasks: lesson.tasks.map((task) => task.id),
    quizzes: lesson.quizzes.map((quiz) => quizId(lesson.id, quiz)),
  };
  for (const key of ['tasks', 'quizzes']) {
    const partial = { lessons: [], tasks: [], quizzes: [], [key]: solved[key] };
    saveProgress(partial);
    assert.deepEqual(loadProgress(), partial);
    const complete = withCompletedLessons({ ...loadProgress(), ...solved });
    assert.deepEqual(complete.lessons, [lesson.id]);
    const backup = { ...complete, mistakes: [], certificateName: '' };
    assert.deepEqual(parseProgressImport(exportProgress(backup)), backup);
    saveProgress(complete);
    assert.deepEqual(loadProgress(), complete);
    clearProgress();
    assert.deepEqual(loadProgress(), { lessons: [], tasks: [], quizzes: [] });
  }
});

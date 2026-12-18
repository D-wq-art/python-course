const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const archive = path.join(root, 'scripts', 'sources');
const sources = {
  full: fs.readFileSync(path.join(archive, 'full-course.html'), 'utf8'),
  practice: fs.readFileSync(path.join(archive, 'python-course.html'), 'utf8'),
  // Ранняя версия того же курса на 18 тем: в ней сохранились задачи,
  // примеры и вопросы, которые не вошли в финальную редакцию.
  eighteen: fs.readFileSync(path.join(archive, 'eighteen.html'), 'utf8'),
  // Статическая версия курса на 32 темы: больше вопросов и пояснений.
  static: fs.readFileSync(path.join(archive, 'python-course-lessons.html'), 'utf8'),
  // Неоновый прототип с укороченной теорией и примерами.
  final: fs.readFileSync(path.join(archive, 'python-course-final.html'), 'utf8'),
  originalReact: JSON.parse(fs.readFileSync(path.join(root, 'src', 'data', 'legacy-lessons.json'), 'utf8')),
};

function readLiteral(source, marker, open = '[') {
  const declaration = source.indexOf(marker);
  const start = source.indexOf(open, declaration + marker.length);
  if (declaration < 0 || start < 0) throw new Error(`Could not find ${marker}`);

  let depth = 0;
  let quote = '';
  let escaped = false;
  let templateExpressionDepth = 0;
  const close = open === '[' ? ']' : '}';

  for (let index = start; index < source.length; index += 1) {
    const character = source[index];
    const next = source[index + 1];

    if (quote) {
      if (escaped) {
        escaped = false;
        continue;
      }
      if (character === '\\') {
        escaped = true;
        continue;
      }
      if (quote === '`' && character === '$' && next === '{') {
        templateExpressionDepth += 1;
        index += 1;
        continue;
      }
      if (quote === '`' && character === '}' && templateExpressionDepth > 0) {
        templateExpressionDepth -= 1;
        continue;
      }
      if (character === quote && templateExpressionDepth === 0) quote = '';
      continue;
    }

    if (character === '"' || character === "'" || character === '`') quote = character;
    else if (character === open) depth += 1;
    else if (character === close) {
      depth -= 1;
      if (depth === 0) {
        const sandbox = {};
        vm.runInNewContext(`globalThis.value = ${source.slice(start, index + 1)}`, sandbox, { timeout: 10_000 });
        return sandbox.value;
      }
    }
  }
  throw new Error(`Unterminated ${marker}`);
}

function decodeEntities(value) {
  return String(value)
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)));
}

function inlineText(value = '') {
  return plainText(value)
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\s*\n+\s*/g, ' ')
    .trim();
}

function plainText(html = '') {
  return decodeEntities(String(html)
    .replace(/<pre\b[^>]*>([\s\S]*?)<\/pre>/gi, (_, code) => `\n\`\`\`\n${decodeEntities(code.replace(/<[^>]+>/g, ''))}\n\`\`\`\n`)
    .replace(/<br\s*\/?\s*>/gi, '\n')
    .replace(/<h([2-4])\b[^>]*>([\s\S]*?)<\/h\1\s*>/gi, (_, level, title) => `\n\n${'#'.repeat(Number(level))} ${title.replace(/<[^>]+>/g, '').trim()}\n\n`)
    .replace(/<\/(p|div|li|h[1-6]|blockquote)\s*>/gi, '\n\n')
    .replace(/<li\b[^>]*>/gi, '- ')
    .replace(/<code\b[^>]*>([\s\S]*?)<\/code>/gi, (_, code) => `\`${decodeEntities(code)}\``)
    .replace(/<strong\b[^>]*>([\s\S]*?)<\/strong>|<b\b[^>]*>([\s\S]*?)<\/b>/gi, (_, strong, bold) => `**${decodeEntities(strong || bold)}**`)
    .replace(/<[^>]+>/g, ''))
    .replace(/[ \t]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function quiz(candidate) {
  if (!candidate) return undefined;
  const question = plainText(candidate.q || candidate.question || '');
  if (!question) return undefined;
  const code = candidate.code ? String(candidate.code) : '';
  const explanation = plainText(candidate.w || candidate.why || candidate.explanation || candidate.hint || '');
  const isInput = candidate.type === 'input' || candidate.ans !== undefined || candidate.answer !== undefined;
  if (isInput) {
    const raw = candidate.ans ?? candidate.answer;
    const answers = (Array.isArray(raw) ? raw : [raw])
      .map((value) => decodeEntities(String(value)).trim())
      .filter(Boolean);
    if (answers.length === 0) return undefined;
    return {
      type: 'input',
      question,
      ...(code ? { code } : {}),
      options: [],
      correctAnswer: 0,
      answers,
      explanation,
    };
  }

  const options = (candidate.options || candidate.opts || candidate.o || []).map((option) => decodeEntities(option));
  if (options.length === 0) return undefined;
  let correctAnswer = candidate.correctAnswer ?? candidate.correct ?? candidate.c ?? candidate.a ?? 0;
  if (typeof correctAnswer === 'string') {
    const byText = options.indexOf(correctAnswer);
    correctAnswer = byText >= 0 ? byText : Number(correctAnswer);
  }
  correctAnswer = Number(correctAnswer);
  if (!Number.isInteger(correctAnswer) || correctAnswer < 0 || correctAnswer >= options.length) return undefined;
  return {
    type: 'choice',
    question,
    ...(code ? { code } : {}),
    options,
    correctAnswer,
    explanation,
  };
}

const fullChapters = readLiteral(sources.full, 'var CH=');
const fullTests = readLiteral(sources.full, 'var TASK_TESTS=', '{');
const fullCodes = readLiteral(sources.full, 'var CODES=', '{');
const fullChapterById = new Map(fullChapters.map((chapter) => [chapter.id, chapter]));
const practiceModules = readLiteral(sources.practice, 'const COURSE');
const practiceLessons = practiceModules.flatMap((module) => module.lessons);
const practiceById = new Map(practiceLessons.map((lesson) => [lesson.id, lesson]));
const eighteenChapters = readLiteral(sources.eighteen, 'var CH=');
const eighteenCodes = readLiteral(sources.eighteen, 'var CODES=', '{');
const eighteenById = new Map(eighteenChapters.map((chapter) => [chapter.id, chapter]));
const staticLessons = readLiteral(sources.static, 'const COURSE').flatMap((module) => module.lessons);
const staticById = new Map(staticLessons.map((lesson) => [lesson.id, lesson]));
const finalLessons = readLiteral(sources.final, 'const COURSE').flatMap((module) => module.lessons);
const finalById = new Map(finalLessons.map((lesson) => [lesson.id, lesson]));
const reactLessonById = new Map(sources.originalReact.lessons.map((lesson) => [lesson.id, lesson]));

const moduleDefinitions = [
  { id: 1, title: 'Старт и основы Python', description: 'Знакомство с языком, установка среды и первые программы' },
  { id: 2, title: 'Данные, математика и строки', description: 'Числа, выражения, текст, индексы и методы строк' },
  { id: 3, title: 'Условия и логика', description: 'Ветвления, сравнения, логические операторы и проверки' },
  { id: 4, title: 'Циклы', description: 'while, for, range, break, continue и else в циклах' },
  { id: 5, title: 'Коллекции', description: 'Списки, кортежи, словари, множества и генераторы' },
  { id: 6, title: 'Функции и рекурсия', description: 'Функции, аргументы, lambda, рекурсия и справочник Python' },
  { id: 7, title: 'Файлы, модули и ошибки', description: 'Файлы, импорты и надёжная обработка исключений' },
  { id: 8, title: 'Объектно ориентированное программирование', description: 'Классы, объекты, наследование и магические методы' },
  { id: 9, title: 'Стандартная библиотека и проект', description: 'Готовые модули Python, ограничения языка и итоговая задача' },
];

const topics = [
  ['pythonOverview', 'Что такое Python?', 1, 'История языка, области применения и почему Python удобен для старта', { react: 1 }],
  ['setup', 'Установка и запуск среды', 1, 'Установка Python, выбор редактора и запуск первой программы', { react: 2 }],
  ['print', 'Первая программа и print()', 1, 'Вывод текста, аргументы print, разделители и комментарии', { aliases: ['m1l1'], react: 3 }],
  ['vars', 'Переменные', 1, 'Создание переменных, правила имён, присваивание и обмен значений', { aliases: ['m1l2'], react: 4 }],
  ['types', 'Типы данных и преобразования', 1, 'int, float, str, bool и явное преобразование типов', { aliases: ['m1l3'], react: 5 }],
  ['inputs', 'Ввод данных', 1, 'Функция input, преобразование введённых значений и безопасная работа', { aliases: ['inputs'] }],
  ['introspect', 'type(), None и проверка типов', 1, 'Определение типа, идентичность объектов и правильные проверки на None', { aliases: ['m1l4'] }],
  ['math', 'Арифметика и выражения', 2, 'Операторы, приоритет, целочисленное деление и остаток', { aliases: ['m1l5'] }],
  ['mathadv', 'Продвинутая математика', 2, 'divmod, abs, round, min, max и математические задачи', { aliases: ['mathadv'] }],
  ['strings', 'Строки: индексы и срезы', 2, 'Создание строк, индексация, отрицательные индексы и срезы', { aliases: ['m2l1'], react: 6 }],
  ['strmeth', 'Методы строк и f-строки', 2, 'Регистр, поиск, замена, разбиение и форматирование текста', { aliases: ['m2l2'] }],
  ['textwork', 'Обработка текста', 2, 'Разбор, очистка, переворот и анализ текстовых данных', { aliases: ['textwork'] }],
  ['cond', 'Ветвления if / elif / else', 3, 'Условия, отступы, цепочки ветвлений и тернарный оператор', { aliases: ['m3l1'], react: 7 }],
  ['logicops', 'Логические операторы и проверки', 3, 'and, or, not, in, not in, is и цепочки сравнений', { aliases: ['logicops', 'm2l3', 'm3l2'] }],
  ['whilel', 'Цикл while', 4, 'Повторение действий, условие выхода и накопление результата', { aliases: ['m4l1'], react: 8 }],
  ['whiletrue', 'Цикл while True', 4, 'Бесконечный цикл с явным выходом и обработка нескольких значений', { aliases: ['whiletrue'] }],
  ['forloop', 'Цикл for и range', 4, 'Перебор диапазонов, строк и последовательностей', { aliases: ['m4l2'], react: 9 }],
  ['loopelse', 'break, continue и else', 4, 'Полный контроль над циклом и блок else после for', { aliases: ['m4l3', 'loopelse'] }],
  ['lists', 'Списки и их методы', 5, 'Создание, индексы, срезы, sort, append, pop и перебор', { aliases: ['lists', 'm6l1', 'm6l2'], react: 13 }],
  ['tuples', 'Кортежи и распаковка', 5, 'Неизменяемые последовательности, распаковка и возврат нескольких значений', { aliases: ['tuples'], react: 15 }],
  ['dicts', 'Словари', 5, 'Ключи и значения, get, перебор, вложенные структуры и счётчики', { aliases: ['m6l3'], react: 14 }],
  ['sets', 'Множества set', 5, 'Уникальные значения, объединение, пересечение и разность', { aliases: ['m6l4'] }],
  ['listcomp', 'Генераторы списков', 5, 'Выражения списков, фильтрация и преобразование элементов', { aliases: ['listcomp'] }],
  ['funcs', 'Функции: def и return', 6, 'Создание функций, параметры, возврат значений и область видимости', { aliases: ['m5l1'], react: 10 }],
  ['funcsarg', 'Аргументы функций', 6, 'Позиционные и именованные аргументы, значения по умолчанию, *args и **kwargs', { aliases: ['m5l2'], react: 11 }],
  ['lambdarecur', 'Lambda и рекурсия', 6, 'Анонимные функции, сортировка по ключу и рекурсивные вызовы', { aliases: ['m5l3', 'm5l4'], react: 12 }],
  ['reference', 'Справочник встроенных функций', 6, 'Быстрый обзор встроенных возможностей Python', { aliases: ['reference'] }],
  ['files', 'Чтение и запись файлов', 7, 'open, режимы файлов, with, кодировки и обработка данных', { aliases: ['m7l1'], react: 16 }],
  ['imports', 'Модули и импорты', 7, 'Импорт стандартных модулей, pip и структура собственных модулей', { aliases: ['mathmod'], react: 17 }],
  ['tryexcept', 'Обработка исключений', 7, 'try, except, else, finally, наиболее частые ошибки и безопасный ввод', { aliases: ['m7l2'], react: 18 }],
  ['raise', 'Собственные исключения', 7, 'raise, свои классы ошибок, валидация и осмысленные сообщения', { aliases: ['m7l3'] }],
  ['classes', 'Классы и объекты', 8, 'Создание классов, __init__, self, атрибуты и методы', { aliases: ['m8l1'] }],
  ['inheritance', 'Наследование', 8, 'Дочерние классы, super, переопределение методов и полиморфизм', { aliases: ['m8l2'] }],
  ['dunder', 'Магические методы', 8, 'str, repr, len, add и моделирование поведения объектов', { aliases: ['m8l3'] }],
  ['mathlib', 'Библиотеки math и random', 9, 'sqrt, ceil, floor, генерация случайных чисел и практические задачи', { aliases: ['m9l1'] }],
  ['datetime', 'Библиотека datetime', 9, 'Текущая дата и время, timedelta и форматирование', { aliases: ['m9l2'] }],
  ['functools', 'Библиотека functools', 9, 'partial, reduce, cache и инструменты для функций', { aliases: ['m9l3'] }],
  ['limits', 'Точность чисел и лимиты Python', 9, 'Decimal, глубина рекурсии и ограничения преобразования чисел', { aliases: ['m9l4'] }],
  ['final', 'Итоговая задача: журнал оценок', 9, 'Итоговая работа с классами, файлами, функциями и форматированием', { aliases: ['m9q'] }],
];

function uniqueBy(items, key) {
  const seen = new Set();
  return items.filter((item) => {
    const value = key(item);
    if (seen.has(value)) return false;
    seen.add(value);
    return true;
  });
}

function aliasesFor(topic) {
  const [key, , , , options = {}] = topic;
  return uniqueBy([key, ...(options.aliases || [])], (value) => value);
}

function examplesFor(topic) {
  const { react } = topic[4] || {};
  const aliases = aliasesFor(topic);
  const examples = [];
  const reactLesson = react ? reactLessonById.get(react) : undefined;

  for (const example of reactLesson?.codeExamples || []) {
    examples.push({ title: example.title, code: example.code, explanation: example.explanation });
  }

  for (const alias of aliases) {
    const chapter = fullChapterById.get(alias);
    for (const [index, value] of (chapter?.ex || []).entries()) {
      const key = Array.isArray(value) ? value[0] : '';
      const sourceCode = key ? fullCodes[key] : undefined;
      const code = Array.isArray(value) ? sourceCode?.c || '' : typeof value === 'string' ? value : value.code;
      const title = Array.isArray(value)
        ? value[1] || sourceCode?.f || `Пример ${index + 1}`
        : value.title || `Пример ${index + 1}`;
      const output = sourceCode?.o || '';
      if (code) {
        examples.push({
          title,
          code: code.trim(),
          explanation: inlineText(chapter.note || `Разбор кода к теме «${topic[1]}».`),
          ...(output ? { output } : {}),
        });
      }
    }
    const practice = practiceById.get(alias);
    if (practice?.ex) {
      examples.push({ title: 'Пример из практического курса', code: practice.ex, explanation: 'Разберите код, измените значения и запустите пример в браузере.' });
    }
    const staticLesson = staticById.get(alias);
    if (staticLesson?.example) {
      examples.push({
        title: 'Пример из версии на 32 темы',
        code: staticLesson.example,
        explanation: 'Так эта тема объяснялась в статической версии курса. Запустите код и поэкспериментируйте.',
      });
    }
    const finalLesson = finalById.get(alias);
    if (finalLesson?.ex) {
      examples.push({
        title: 'Пример из неонового прототипа',
        code: finalLesson.ex,
        explanation: 'Короткий разбор из раннего прототипа курса.',
      });
    }
  }

  for (const alias of aliases) {
    const chapter = eighteenById.get(alias);
    for (const block of chapter?.blocks || []) {
      const item = block.c ? eighteenCodes[block.c] : null;
      if (!item?.c) continue;
      examples.push({
        title: block.h || 'Дополнительный пример',
        code: item.c.trim(),
        explanation: inlineText(block.p || chapter.note || ''),
        ...(item.o ? { output: item.o } : {}),
      });
    }
  }

  return uniqueBy(examples, (example) => example.code.replace(/\s+/g, ' ').trim()).slice(0, 12);
}

function guidedTaskFromPractice(alias, task, index, title) {
  const syntax = {
    'm9l1-1': [
      { need: 'import:random', msg: 'Импортируйте random: import random' },
      { need: 'call:random.randint', msg: 'Вызовите random.randint(1, 10)' },
      { need: 'call:print', msg: 'Выведите результат через print()' },
    ],
    'm9l1-2': [
      { need: 'import:random', msg: 'Импортируйте random: import random' },
      { need: 'call:random.choice', msg: 'Вызовите random.choice(...)' },
      { need: 'call:print', msg: 'Выведите результат через print()' },
    ],
    'm9l2-1': [
      { need: 'import:datetime', msg: 'Импортируйте datetime: from datetime import datetime, timedelta' },
      { need: 'call:timedelta', msg: 'Используйте timedelta, чтобы прибавить дни' },
      { need: 'call:print', msg: 'Выведите результат через print()' },
    ],
    'm9l2-2': [
      { need: 'import:datetime', msg: 'Импортируйте datetime: from datetime import datetime' },
      { need: 'call:datetime.now', msg: 'Получите текущую дату через datetime.now()' },
      { need: 'call:strftime', msg: 'Отформатируйте дату через strftime("%Y-%m")' },
      { need: 'call:print', msg: 'Выведите результат через print()' },
    ],
  }[`${alias}-${index}`] || [];

  return {
    id: `${alias}-guided-${index + 1}`,
    title: title || `Практика ${index + 1}`,
    instruction: plainText(task.g || ''),
    starter: task.s || '# Напиши код здесь\n',
    input: task.i || '',
    tests: [],
    syntax,
    solution: '',
    checks: { contains: task.c?.has || [], notContains: task.c?.no || [] },
  };
}

function tasksFor(topic) {
  const aliases = aliasesFor(topic);
  const tasks = [];

  for (const alias of aliases) {
    const chapter = fullChapterById.get(alias);
    for (const [index, task] of (chapter?.tasks || []).entries()) {
      const fixture = fullTests[task.id];
      if (!fixture) continue;
      tasks.push({
        id: task.id || `${alias}-task-${index + 1}`,
        title: task.title || `Задача ${index + 1}`,
        instruction: plainText(task.text || ''),
        starter: task.s || '# Напиши код здесь\n',
        input: fixture.tests?.find((test) => typeof test.stdin === 'string')?.stdin || '',
        tests: fixture.tests || [],
        syntax: fixture.ast || [],
        solution: fixture.sol || '',
        checks: undefined,
      });
    }
  }

  if (tasks.length === 0) {
    for (const alias of aliases) {
      const practice = practiceById.get(alias);
      for (const [index, task] of (practice?.tasks || []).entries()) {
        tasks.push(guidedTaskFromPractice(alias, task, index));
      }
    }
  }

  // В практическом курсе для темы «Lambda и рекурсия» есть пять
  // самостоятельных задач, которых нет среди фикстур: добавляем их,
  // чтобы упражнения из этой версии тоже остались в общем курсе.
  const extraPracticeAliases = new Set(['m5l3', 'm5l4']);
  const extraPracticeTitles = {
    'm5l3-0': 'Функция is_palindrome',
    'm5l3-1': 'Функция count_vowels',
    'm5l4-0': 'Рекурсия sum_to',
    'm5l4-1': 'Рекурсия countdown',
    'm5l4-2': 'Рекурсия digits',
  };
  for (const alias of aliases) {
    if (!extraPracticeAliases.has(alias)) continue;
    const practice = practiceById.get(alias);
    for (const [index, task] of (practice?.tasks || []).entries()) {
      const instruction = plainText(task.g || '');
      if (!instruction || tasks.some((existing) => existing.instruction === instruction)) continue;
      tasks.push(guidedTaskFromPractice(alias, task, index, extraPracticeTitles[`${alias}-${index}`]));
    }
  }

  // В ранней версии на 18 тем есть задача про for-else, которой нет
  // в финальном наборе фикстур. Добавляем её с полноценной проверкой.
  const coveredChapters = new Set();
  for (const alias of aliases) {
    const chapter = eighteenById.get(alias);
    if (!chapter || fullChapterById.has(alias) || coveredChapters.has(chapter)) continue;
    if (alias !== 'loopelse' || !chapter.task?.b) continue;
    coveredChapters.add(chapter);
    tasks.push({
      id: 'loopelse-guided-extra',
      title: 'Поиск буквы через for-else',
      instruction: plainText(chapter.task.b),
      starter: chapter.task.s || '# Напиши код здесь\n',
      input: '',
      tests: [{ stdin: '', expected: 'нашли' }],
      syntax: [
        { need: 'for', msg: 'Используйте цикл for для перебора букв.' },
        { need: 'for-else', msg: 'Добавьте блок else после цикла for — он сработает, если break не выполнился.' },
      ],
      solution: chapter.task.sol || '',
      checks: undefined,
    });
  }

  return uniqueBy(tasks, (task) => `${task.instruction}|${task.input}`).slice(0, 8);
}

function quizzesFor(topic) {
  const { react } = topic[4] || {};
  const aliases = aliasesFor(topic);
  const candidates = [];
  const reactLesson = react ? reactLessonById.get(react) : undefined;
  if (reactLesson?.quiz) candidates.push(quiz(reactLesson.quiz));

  for (const alias of aliases) {
    const chapter = fullChapterById.get(alias);
    for (const item of chapter?.quiz || []) candidates.push(quiz(item));
    const practice = practiceById.get(alias);
    for (const item of practice?.qs || []) candidates.push(quiz(item));
    const finalLesson = finalById.get(alias);
    for (const item of finalLesson?.qs || []) candidates.push(quiz(item));
    const staticLesson = staticById.get(alias);
    for (const item of staticLesson?.quiz || []) candidates.push(quiz(item));
    const eighteen = eighteenById.get(alias);
    for (const item of eighteen?.quiz || []) candidates.push(quiz(item));
  }

  return uniqueBy(candidates.filter(Boolean), (item) => (
    `${comparable(item.question)}|${(item.code || '').replace(/\s+/g, ' ').trim()}`
  )).slice(0, 16);
}

function comparable(value) {
  return String(value)
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function contentFor(topic) {
  const { react } = topic[4] || {};
  const aliases = aliasesFor(topic);
  const sections = [];
  const reactLesson = react ? reactLessonById.get(react) : undefined;

  if (reactLesson?.content) sections.push(reactLesson.content.trim());

  for (const alias of aliases) {
    const chapter = fullChapterById.get(alias);
    const chapterText = [chapter?.note, chapter?.theory].filter(Boolean).map(plainText).filter(Boolean).join('\n\n');
    if (chapterText) sections.push(chapterText);
  }

  for (const alias of aliases) {
    const practice = practiceById.get(alias);
    const practiceText = plainText(practice?.th || '');
    if (practiceText) sections.push(practiceText);
  }

  const base = uniqueBy(
    sections.flatMap((section) => section.split(/\n{3,}/)).map((section) => section.trim()).filter(Boolean),
    (section) => section.replace(/\s+/g, ' '),
  ).join('\n\n');

  // Добавляем только те абзацы из ранних версий, которых нет в основном тексте.
  const baseComparable = comparable(base);
  const seen = new Set();
  const extras = [];
  const addText = (html) => {
    const text = plainText(html || '');
    for (const paragraph of text.split(/\n{2,}/)) {
      const trimmed = paragraph.trim();
      if (trimmed.length < 24) continue;
      const key = comparable(trimmed);
      if (!key || seen.has(key) || baseComparable.includes(key)) continue;
      seen.add(key);
      extras.push(trimmed);
    }
  };

  for (const alias of aliases) {
    addText(staticById.get(alias)?.theory || '');
    addText(finalById.get(alias)?.th || '');
    const chapter = eighteenById.get(alias);
    for (const block of chapter?.blocks || []) {
      if (block.p) addText(block.p);
    }
  }

  return [base, ...extras].filter(Boolean).join('\n\n');
}

let id = 0;
const lessons = topics.map((topic) => {
  const [key, title, moduleId, description, options] = topic;
  const module = moduleDefinitions[moduleId - 1];
  const quizzes = quizzesFor(topic);
  id += 1;
  return {
    id,
    sourceId: key,
    sourceIds: aliasesFor(topic).slice(1),
    legacyId: options.react || 0,
    title,
    module: module.title,
    moduleId,
    description,
    content: contentFor(topic),
    codeExamples: examplesFor(topic),
    quiz: quizzes[0],
    quizzes,
    tasks: tasksFor(topic),
    reference: key === 'reference',
  };
});

const modules = moduleDefinitions.map((module) => ({
  ...module,
  lessons: lessons.filter((lesson) => lesson.moduleId === module.id).map((lesson) => lesson.id),
}));

const game = readLiteral(sources.practice, 'const GAME').map((item) => ({
  code: item.code,
  question: item.q,
  options: item.o,
  correctAnswer: item.c,
  explanation: item.w,
}));

const referenceEntries = readLiteral(sources.full, 'var FNS=').map((item) => ({
  name: item.n,
  description: item.d,
  signature: item.s,
  code: item.c,
  output: item.o,
}));

const output = [
  '// Generated by scripts/import-course.cjs from the source courses in this workspace.',
  '',
  'export interface LessonExample { title: string; code: string; explanation: string; output?: string; }',
  "export interface LessonQuiz { type: 'choice' | 'input'; question: string; code?: string; options: string[]; correctAnswer: number; answers?: string[]; explanation: string; }",
  'export interface TaskTest { stdin?: string; expected?: string | unknown[]; calls?: unknown[][]; }',
  'export interface LessonTask { id: string; title: string; instruction: string; starter: string; input: string; tests: TaskTest[]; syntax: { need: string; msg: string }[]; checks?: { contains: string[]; notContains: string[] }; solution: string; }',
  'export interface Lesson { id: number; sourceId: string; sourceIds: string[]; legacyId: number; title: string; module: string; moduleId: number; description: string; content: string; codeExamples: LessonExample[]; quiz?: LessonQuiz; quizzes: LessonQuiz[]; tasks: LessonTask[]; reference: boolean; }',
  'export interface CourseModule { id: number; title: string; description: string; lessons: number[]; }',
  'export interface GameQuestion { code: string; question: string; options: string[]; correctAnswer: number; explanation: string; }',
  'export interface ReferenceEntry { name: string; description: string; signature: string; code: string; output: string; }',
  '',
  `export const modules: CourseModule[] = ${JSON.stringify(modules, null, 2)};`,
  '',
  `export const lessons: Lesson[] = ${JSON.stringify(lessons, null, 2)};`,
  '',
  `export const gameQuestions: GameQuestion[] = ${JSON.stringify(game, null, 2)};`,
  '',
  `export const referenceEntries: ReferenceEntry[] = ${JSON.stringify(referenceEntries, null, 2)};`,
  '',
  `export const legacyPlan = ${JSON.stringify(lessons.map((lesson) => ({ id: lesson.id, legacyId: lesson.legacyId })).filter((item) => item.legacyId > 0), null, 2)} as const;`,
  '',
  `export const courseStats = ${JSON.stringify({ lessons: lessons.length, modules: modules.length, tasks: lessons.reduce((total, lesson) => total + lesson.tasks.length, 0), quizzes: lessons.reduce((total, lesson) => total + lesson.quizzes.length, 0), examples: lessons.reduce((total, lesson) => total + lesson.codeExamples.length, 0) }, null, 2)} as const;`,
  '',
  'export const getLessonById = (id: number): Lesson | undefined => lessons.find((lesson) => lesson.id === id);',
  '',
  'export const getModuleById = (id: number): CourseModule | undefined => modules.find((module) => module.id === id);',
  '',
].join('\n') + '\n';

fs.writeFileSync(path.join(root, 'src', 'data', 'lessons.ts'), output, 'utf8');
console.log(`Generated ${lessons.length} lessons, ${modules.length} modules, ${lessons.reduce((total, lesson) => total + lesson.tasks.length, 0)} tasks, ${lessons.reduce((total, lesson) => total + lesson.quizzes.length, 0)} quizzes.`);

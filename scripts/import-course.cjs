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
// Вычитанные и выверенные тексты уроков (основной источник контента).
const lessonContentPath = path.join(archive, 'lesson-content.md');
const lessonContent = {};
if (fs.existsSync(lessonContentPath)) {
  const raw = fs.readFileSync(lessonContentPath, 'utf8');
  const parts = raw.split(/<!--\s*lesson:([\w-]+)\s*-->/);
  for (let index = 1; index < parts.length; index += 2) {
    lessonContent[parts[index]] = parts[index + 1].trim();
  }
}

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

function tableCellText(html = '') {
  return String(html)
    .replace(/<code\b[^>]*>([\s\S]*?)<\/code>/gi, (_, code) => `\`${code.replace(/<[^>]+>/g, '')}\``)
    .replace(/<strong\b[^>]*>([\s\S]*?)<\/strong>|<b\b[^>]*>([\s\S]*?)<\/b>/gi, (_, strong, bold) => `**${strong || bold}**`)
    .replace(/<br\s*\/?\s*>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function tableToMarkdown(html) {
  const rows = [];
  const rowPattern = /<tr\b[^>]*>([\s\S]*?)<\/tr\s*>/gi;
  let rowMatch;
  while ((rowMatch = rowPattern.exec(html))) {
    const cells = [];
    const cellPattern = /<(th|td)\b[^>]*>([\s\S]*?)<\/\1\s*>/gi;
    let cellMatch;
    while ((cellMatch = cellPattern.exec(rowMatch[1]))) {
      cells.push(tableCellText(cellMatch[2]).replace(/\|/g, '\\|'));
    }
    if (cells.length > 0) rows.push(cells);
  }
  if (rows.length === 0) return '';
  const width = Math.max(...rows.map((row) => row.length));
  const padded = (row) => [...row, ...Array.from({ length: width - row.length }, () => '')];
  return [
    `| ${padded(rows[0]).join(' | ')} |`,
    `| ${Array.from({ length: width }, () => '---').join(' | ')} |`,
    ...rows.slice(1).map((row) => `| ${padded(row).join(' | ')} |`),
  ].join('\n');
}
function plainText(html = '') {
  return decodeEntities(String(html)
    .replace(/<table\b[^>]*>[\s\S]*?<\/table\s*>/gi, (table) => {
      const markdown = tableToMarkdown(table);
      return markdown ? `\n\n${markdown}\n\n` : '';
    })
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
  { id: 1, title: 'Старт и основы Python', description: 'Знакомство с языком и первые программы' },
  { id: 2, title: 'Данные, математика и строки', description: 'Числа, выражения, текст, индексы и методы строк' },
  { id: 3, title: 'Условия и логика', description: 'Ветвления, сравнения, логические операторы и проверки' },
  { id: 4, title: 'Циклы', description: 'while, for, range, break, continue и else в циклах' },
  { id: 5, title: 'Коллекции', description: 'Списки, кортежи, словари, множества и генераторы' },
  { id: 6, title: 'Функции и рекурсия', description: 'Функции, аргументы, lambda, рекурсия и справочник Python' },
  { id: 7, title: 'Файлы, модули и ошибки', description: 'Файлы, импорты и надёжная обработка исключений' },
  { id: 8, title: 'Объектно-ориентированное программирование', description: 'Классы, объекты, наследование и магические методы' },
  { id: 9, title: 'Стандартная библиотека и проект', description: 'Готовые модули Python, ограничения языка, итоговая задача и установка среды' },
];

const topics = [
  ['pythonOverview', 'Что такое Python?', 1, 'История языка, области применения и почему Python удобен для старта', { react: 1 }],
  // ID уроков фиксированы исходным порядком: на них завязан сохранённый прогресс.
  // «Установка и запуск среды» остаётся с id 2, но переносится в конец курса (модуль 9).
  ['setup', 'Установка и запуск среды', 9, 'Установка Python, выбор редактора и запуск первой программы', { react: 2 }],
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
  ['imports', 'Модули и импорты', 7, 'Импорт стандартных модулей, псевдонимы и from … import', { aliases: ['mathmod'], react: 17 }],
  ['tryexcept', 'Обработка исключений', 7, 'try, except, else, finally, наиболее частые ошибки и безопасный ввод', { aliases: ['m7l2'], react: 18 }],
  ['raise', 'Собственные исключения', 7, 'raise, свои классы ошибок, валидация и осмысленные сообщения', { aliases: ['m7l3'] }],
  ['classes', 'Классы и объекты', 8, 'Создание классов, __init__, self, атрибуты и методы', { aliases: ['m8l1'] }],
  ['inheritance', 'Наследование', 8, 'Дочерние классы, super, переопределение методов и полиморфизм', { aliases: ['m8l2'] }],
  ['dunder', 'Магические методы', 8, '__str__, __repr__, __len__, __add__ и моделирование поведения объектов', { aliases: ['m8l3'] }],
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

// Названия и пояснения примеров подобраны по коду: без ссылок на источник
// и без одинаковых подписей у разных примеров.
const practiceExampleMeta = {
  m1l2: { title: 'Знакомство с переменными', explanation: 'Переменные name и age хранят строку и число; print() выводит оба значения через пробел.' },
  m1l3: { title: 'Строка, число и type()', code: 'a = "10"\nb = int(a) + 5\nprint(b, type(a).__name__)', output: '15 str', explanation: 'int(a) превращает строку «10» в число, b получает 15, а type(a).__name__ показывает, что сама строка осталась str.' },
  m1l4: { title: 'Типы None, float и bool', code: 'x = None\nprint(type(x).__name__, type(3.14).__name__, type(True).__name__)', output: 'NoneType float bool', explanation: 'type(...).__name__ возвращает название типа строкой: None даёт NoneType, 3.14 — float, True — bool.' },
  m1l5: { title: 'Деление, остаток и скобки', explanation: 'Операторы /, // и % дают разные результаты для 7 и 2, а скобки меняют порядок возведения в степень и сложения.' },
  m2l1: { title: 'Индексы и срез строки Python', explanation: 's[0] и s[-1] дают первый и последний символ, len(s) — длину, а s[1:4] вырезает символы с индексами 1, 2 и 3.' },
  m2l2: { title: 'Методы строк и f-строка', explanation: 'upper() переводит имя в верхний регистр, strip() убирает пробелы, а replace() заменяет «pad» на «core».' },
  m3l1: { title: 'Оценка: отлично, зачёт или провал', explanation: 'При mark = 4 срабатывает ветка elif mark >= 3 и печатается «зачёт»; если поставить 5 или 2, результат изменится.' },
  m3l2: { title: 'Температура в комфортном диапазоне', explanation: 'Запись 18 <= t <= 25 проверяет диапазон одним сравнением, а and требует, чтобы обе части условия были истинны.' },
  m4l1: { title: 'Обратный отсчёт топлива', explanation: 'Цикл печатает топливо 3, 2 и 1, а на каждом витке уменьшает счётчик на единицу — когда он станет 0, цикл остановится.' },
  m4l2: { title: 'Три витка цикла for', explanation: 'range(1, 4) выдаёт 1, 2 и 3, поэтому цикл печатает номер витка и слово «виток» три раза.' },
  m4l3: { title: 'continue и break в одном цикле', explanation: 'На i = 2 срабатывает continue, на i = 4 — break; печатаются только 0, 1 и 3.' },
  m5l1: { title: 'Одна функция — несколько вызовов', explanation: 'Функция greet() возвращает приветствие с переданным именем; её вызывают дважды с разными аргументами.' },
  m5l2: { title: 'Степень с параметром по умолчанию', explanation: 'power(3) использует n = 2 и возвращает 9, а power(3, 3) возводит тройку в куб.' },
  m5l3: { title: 'Разворот строки через срез', explanation: 'Функция rev() возвращает строку задом наперёд с помощью среза s[::-1].' },
  m5l4: { title: 'Рекурсивный факториал', explanation: 'Функция factorial() вызывает саму себя, пока n не дойдёт до 1; условие n <= 1 — база рекурсии.' },
  m6l1: { title: 'Индексы, длина и append()', explanation: 'nums[0] и nums[-1] дают первый и последний элементы, len() — длину, а append(50) дописывает число в конец.' },
  m6l2: { title: 'Сортировка и подсчёт единиц', explanation: 'sort() упорядочивает список по возрастанию, а count(1) показывает, сколько раз в нём встречается единица.' },
  m6l3: { title: 'Словарь агента: чтение и изменение', explanation: 'agent["name"] читает значение по ключу, присваивание меняет rank, а get() возвращает «неизвестно», если ключа city нет.' },
  m6l4: { title: 'Пересечение, объединение и разность множеств', explanation: 'Для двух множеств & даёт общие элементы, | — все уникальные, а - — элементы только первого множества.' },
  m7l1: { title: 'Запись и чтение hello.txt', explanation: 'Первый блок with записывает фразу в hello.txt, второй открывает файл на чтение и печатает его содержимое.' },
  m7l2: { title: 'ValueError на int("abc") и finally', explanation: 'int("abc") вызывает ValueError, except печатает понятное сообщение, а finally выполняется всегда.' },
  m7l3: { title: 'Проверка возраста: raise и перехват', explanation: 'check_age() выбрасывает ValueError при отрицательном возрасте, а try/except перехватывает его и печатает текст ошибки.' },
  m8l1: { title: 'Класс Agent: __init__ и метод greet()', explanation: '__init__ сохраняет имя объекта, а метод greet() возвращает приветствие с этим именем.' },
  m8l2: { title: 'Наследование и переопределение speak()', explanation: 'Dog наследует name от Animal, но переопределяет speak() и возвращает звук собаки.' },
  m8l3: { title: 'Магические методы __str__ и __add__', explanation: '__str__ задаёт строковое представление вектора, а __add__ складывает два вектора покоординатно.' },
  m9l1: { title: 'math и random в одном примере', explanation: 'math.sqrt(16) возвращает 4.0, math.pi — число π, а random.randint(1, 6) имитирует бросок кубика.' },
  m9l2: { title: 'Текущая дата и прибавление недели', explanation: 'datetime.now() даёт текущую дату, timedelta(days=7) прибавляет неделю, а strftime() форматирует результат.' },
  m9l3: { title: 'partial и reduce', explanation: 'partial(add, 10) создаёт функцию, которая всегда прибавляет 10, а reduce() сворачивает список [1, 2, 3, 4] до суммы 10.' },
  m9l4: { title: 'Точность float и Decimal', explanation: 'Обычные 0.1 + 0.2 не равны 0.3 из-за погрешности float, а Decimal считает десятичные дроби точно.' },
};

const fullExampleMeta = {
  p1: { explanation: 'print() выводит значения через пробел; sep задаёт разделитель, end — окончание строки, а комментарии после # не выполняются.' },
  p2: { explanation: 'Внутри строк можно использовать другие кавычки или экранировать их обратной косой чертой; \\n переносит строку, \\t добавляет табуляцию.' },
  var1: { explanation: '= присваивает значение, += увеличивает его на число, а кортеж справа позволяет обменять значения двух переменных без третьей.' },
  var2: { explanation: 'Имена констант пишут заглавными буквами по договорённости, а del удаляет переменную — после этого обращение к x вызовет NameError.' },
  t1: { explanation: 'int, float, str и bool — четыре базовых типа; в комментариях указано, к какому типу относится каждое значение, а print() выводит сами значения.' },
  t2: { title: 'Короткие преобразования типов', explanation: 'int(), float() и str() явно меняют тип значения; при этом int(3.9) просто отбрасывает дробную часть.' },
  in1: { explanation: 'input() возвращает строку, поэтому возраст сразу оборачивают в int(), чтобы прибавить к нему 1.' },
  i1: { code: 'x = 42\nprint(type(x).__name__)  # int\nprint(id(x))       # номер объекта в памяти — у вас будет другой!\nhelp(print)        # справка по print', output: "int\n140712834948408   ← у вас будет другое число\nHelp on built-in function print in module builtins:\nprint(...)   ← справка на английском", explanation: 'type(x).__name__ возвращает название типа строкой, id() — идентификатор объекта, а help() выводит встроенную справку.' },
  i2: { explanation: 'None означает отсутствие значения. Его проверяют через is None; None не равен ни нулю, ни пустой строке.' },
  m1: { explanation: 'Сначала выполняются **, затем * / // %, потом + и -; скобки меняют порядок, а / всегда возвращает float.' },
  ma1: { explanation: 'divmod() сразу возвращает частное и остаток, abs() берёт модуль, round() округляет (2.5 и 3.5 — к чётному), а min() и max() выбирают меньшее и большее.' },
  ma2: { explanation: 'Дробные числа хранятся приближённо: 0.1 + 0.2 не равно 0.3, поэтому такие значения сравнивают с маленьким допуском.' },
  s1: { explanation: 'Индексы начинаются с нуля, отрицательные считают с конца; срез s[0:7] берёт символы с 0 по 6, s[::-1] разворачивает строку, а f-строка подставляет значения.' },
  ln: { explanation: 'len() возвращает количество символов в строке; у пустой строки длина равна 0.' },
  in2: { explanation: 'split() делит введённую строку по пробелам на две части, а int() превращает их в числа перед сложением.' },
  sm: { explanation: 'strip(), upper(), split(), join(), zfill(), isdigit(), endswith() и center() возвращают новую строку; часть из них вызывается цепочкой, например strip().upper().' },
  tx1: { explanation: 'Функция is_pal() сравнивает строку с её разворотом, split() считает слова, а цикл — гласные.' },
  tx2: { explanation: 'split("_") и title() собирают camelCase, а цикл добавляет «_» перед каждой заглавной буквой и переводит её в нижний регистр — поэтому первая буква тоже получает подчёркивание.' },
  c1: { explanation: 'if / elif / else выполняет только первую истинную ветку: при temp = 15 срабатывает elif temp > 10 и печатается «Нормально».' },
  c2: { explanation: 'Вложенный if проверяет возраст и балл по очереди, а запись 0 <= score <= 100 проверяет диапазон одним условием.' },
  l1: { explanation: 'Оператор in проверяет, встречается ли подстрока в строке; not in возвращает True, когда её нет.' },
  l2: { explanation: 'is сравнивает, один ли это объект; для None принято писать x is None, а не x == None.' },
  w1: { explanation: 'Переменная n увеличивается на каждом витке, а total накапливает сумму чисел от 1 до 5.' },
  w2: { explanation: 'Цикл читает числа и складывает их, пока не встретит 0 — он служит сигналом остановки.' },
  wt1: { explanation: 'while True повторяет ввод, пока не появится слово «стоп»; break немедленно завершает цикл.' },
  wt2: { explanation: 'Чётные числа пропускаются через continue, поэтому печатаются только нечётные 1, 3 и 5.' },
  f1: { title: 'range: границы и шаг', explanation: 'range(1, 6) идёт от 1 до 5, а range(10, 0, -3) — с шагом -3 в обратную сторону.' },
  f3: { explanation: 'Первый цикл задаёт строки таблицы, второй — столбцы; отдельный цикл перебирает символы строки «ОК!».' },
  tu1: { explanation: 'Кортеж point нельзя изменить, но можно распаковать в x и y; len() возвращает число элементов.' },
  tu2: { explanation: 'Кортеж из двух значений распаковывается в name и mark, а divmod(29, 4) сразу возвращает частное и остаток.' },
  dd1: { explanation: 'Словарь можно дополнять и менять по ключу, get() безопасно возвращает значение по умолчанию, а items() даёт пары для перебора.' },
  dd2: { explanation: 'Цикл увеличивает счётчик буквы через counts.get(ch, 0) + 1, а max() с key=counts.get находит самую частую букву.' },
  lc1: { explanation: 'Генератор списка создаёт квадраты чисел, а условие if n % 2 == 0 оставляет только чётные.' },
  lc2: { explanation: 'split() разбивает строку на слова, а генератор [len(w) for w in words] собирает список их длин.' },
  d1: { explanation: 'square() возвращает квадрат числа, greet() — приветствие с именем; параметр g имеет значение по умолчанию.' },
  d2: { explanation: '*args собирает лишние позиционные аргументы в кортеж, **kwargs — именованные в словарь, а sum(nums) складывает переданные числа.' },
  d3: { explanation: 'sorted(words, key=len) сортирует слова по длине, а max(students, key=lambda p: p[1]) выбирает ученика с лучшей оценкой.' },
  d4: { explanation: 'Функция factorial() вызывает саму себя, пока n не дойдёт до 1; условие n <= 1 — база рекурсии.' },
  mm1: { explanation: 'После import math функции вызываются через math., например math.sqrt(16); floor() и ceil() округляют вниз и вверх.' },
  mm2: { explanation: 'Конструкция from math import sqrt подключает только sqrt(), поэтому имя math в коде не используется.' },
  te2: { title: 'Деление на ноль и блок finally', explanation: 'Деление на ноль перехватывается в except, а блок finally выполняется при любом исходе.' },
  te3: { title: 'Без try программа падает', explanation: 'Без try вызов int(\'abc\') выбрасывает ValueError и останавливает программу — try/except из соседних примеров как раз перехватывает эту ошибку.' },
};

const eighteenExampleMeta = {
  f2: { title: 'Чётные пропускаем, после семи выходим', explanation: 'continue пропускает чётные числа, а break завершает цикл, как только i становится больше 7 — печатаются 1, 3, 5 и 7.' },
  le: { title: 'Поиск буквы «ь» с for-else', explanation: 'Цикл ищет «ь» в слове «компьютер»; else после for выполнился бы, только если бы break не сработал.' },
  ls1: { title: 'Изменение списка фруктов', explanation: 'fruits[1] заменяет второй элемент на «грушу»; len() и in проверяют длину и наличие «вишни».' },
  ls2: { title: 'Методы списка и статистика', explanation: 'append(), insert(), remove() и pop() меняют список, sort() сортирует его, а sum(), min() и max() считают итоги.' },
  ls3: { title: 'Нумерованный список дел', explanation: 'enumerate(tasks, start=1) возвращает номер и элемент, поэтому список выводится с нумерацией с единицы.' },
};

// Повторы, которые не нужны в уроке: тот же код уже показан в другом примере
// или относится к соседней теме.
const omittedExamples = {
  print: ['practice:m1l1', 'static:m1l1', 'final:m1l1', 'eighteen:p1', 'eighteen:p2'],
  strings: ['final:m2l1'],
  cond: ['final:m3l1'],
  logicops: ['practice:m2l3', 'static:m2l3'],
  forloop: ['full:le'],
  funcs: ['eighteen:d2', 'eighteen:d3', 'eighteen:d4'],
  tryexcept: ['full:te1'],
  introspect: ['eighteen:i1'],
};

function stripCodeComment(line) {
  let quote = '';
  for (let index = 0; index < line.length; index += 1) {
    const character = line[index];
    if (quote) {
      if (character === '\\') index += 1;
      else if (character === quote) quote = '';
    } else if (character === '"' || character === "'") {
      quote = character;
    } else if (character === '#') {
      return line.slice(0, index);
    }
  }
  return line;
}

function exampleKey(code) {
  return code
    .split('\n')
    .map((line) => stripCodeComment(line).replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .join('\n');
}

function mergeDuplicateExamples(examples) {
  const merged = [];
  const byKey = new Map();
  for (const example of examples) {
    const key = exampleKey(example.code);
    const existing = byKey.get(key);
    if (!existing) {
      const copy = { ...example };
      byKey.set(key, copy);
      merged.push(copy);
      continue;
    }
    const incomingCode = example.code.trim();
    if (incomingCode.length > existing.code.trim().length) existing.code = incomingCode;
    if (!existing.output && example.output) existing.output = example.output;
  }
  return merged;
}

function validateExamples(topic, examples) {
  const badTitle = /^(Пример из |Дополнительный пример$|Пример \d+$|Пример по теме$)/;
  const provenance = /прототип|статической версии|раннего прототипа|версии на 32|практического курса|дополнительный пример|пример из /i;
  for (const example of examples) {
    if (!example.title || badTitle.test(example.title)) {
      throw new Error(`Неподходящее название примера в уроке ${topic[0]}: «${example.title}»`);
    }
    if (!example.explanation || provenance.test(example.explanation)) {
      throw new Error(`Неподходящее пояснение примера в уроке ${topic[0]}: «${example.title}»`);
    }
  }
}

function examplesFor(topic) {
  const { react } = topic[4] || {};
  const aliases = aliasesFor(topic);
  const examples = [];
  const omitted = new Set(omittedExamples[topic[0]] || []);
  const reactLesson = react ? reactLessonById.get(react) : undefined;

  for (const example of reactLesson?.codeExamples || []) {
    examples.push({ title: example.title, code: example.code.trim(), explanation: example.explanation });
  }

  for (const alias of aliases) {
    const chapter = fullChapterById.get(alias);
    for (const [index, value] of (chapter?.ex || []).entries()) {
      const key = Array.isArray(value) ? value[0] : '';
      const originId = `full:${key || index + 1}`;
      if (omitted.has(originId)) continue;
      const sourceCode = key ? fullCodes[key] : undefined;
      const meta = key ? fullExampleMeta[key] : undefined;
      const rawCode = Array.isArray(value) ? sourceCode?.c || '' : typeof value === 'string' ? value : value.code;
      const code = meta?.code || rawCode;
      const title = meta?.title || (Array.isArray(value)
        ? value[1] || sourceCode?.f || `Пример ${index + 1}`
        : value.title || `Пример ${index + 1}`);
      const output = meta?.output ?? (sourceCode?.o || '');
      if (code) {
        examples.push({
          title,
          code: code.trim(),
          explanation: meta?.explanation || inlineText(chapter.note || `Разбор кода к теме «${topic[1]}».`),
          ...(output ? { output } : {}),
        });
      }
    }
    const practice = practiceById.get(alias);
    if (practice?.ex && !omitted.has(`practice:${alias}`)) {
      const meta = practiceExampleMeta[alias];
      if (!meta) throw new Error(`Не задано название и пояснение для практического примера ${alias}`);
      const output = meta.output || '';
      examples.push({ title: meta.title, code: meta.code || practice.ex, explanation: meta.explanation, ...(output ? { output } : {}) });
    }
    const staticLesson = staticById.get(alias);
    if (staticLesson?.example && !omitted.has(`static:${alias}`)) {
      const meta = practiceExampleMeta[alias];
      if (!meta) throw new Error(`Не задано название и пояснение для статического примера ${alias}`);
      const output = meta.output || '';
      examples.push({ title: meta.title, code: meta.code || staticLesson.example, explanation: meta.explanation, ...(output ? { output } : {}) });
    }
    const finalLesson = finalById.get(alias);
    if (finalLesson?.ex && !omitted.has(`final:${alias}`)) {
      const meta = practiceExampleMeta[alias];
      if (!meta) throw new Error(`Не задано название и пояснение для примера ${alias}`);
      const output = meta.output || '';
      examples.push({ title: meta.title, code: meta.code || finalLesson.ex, explanation: meta.explanation, ...(output ? { output } : {}) });
    }
  }

  for (const alias of aliases) {
    const chapter = eighteenById.get(alias);
    for (const block of chapter?.blocks || []) {
      const item = block.c ? eighteenCodes[block.c] : null;
      if (!item?.c) continue;
      const originId = `eighteen:${block.c}`;
      if (omitted.has(originId)) continue;
      const meta = eighteenExampleMeta[block.c];
      examples.push({
        title: meta?.title || block.h || 'Пример по теме',
        code: item.c.trim(),
        explanation: meta?.explanation || inlineText(block.p || chapter.note || ''),
        ...(item.o ? { output: item.o } : {}),
      });
    }
  }

  const result = mergeDuplicateExamples(examples).slice(0, 12);
  validateExamples(topic, result);
  return result;
}

const guidedMeta = {
  'm4l3-0': {
    hint: 'for i in range(1, 11): если i == 5 — continue, иначе print(i)',
    solution: `for i in range(1, 11):
    if i == 5:
        continue
    print(i)`,
    tests: [{ stdin: '', expected: '1\n2\n3\n4\n6\n7\n8\n9\n10' }],
  },
  'm4l3-1': {
    instruction: 'Считывай числа по одному до нуля (break). Печатай только положительные (отрицательные пропускай через continue), каждое с новой строки.',
    hint: 'while True, break при n == 0 и continue при n < 0',
    solution: `while True:
    n = int(input())
    if n == 0:
        break
    if n < 0:
        continue
    print(n)`,
    tests: [
      { stdin: '5\n-3\n2\n0\n', expected: '5\n2' },
      { stdin: '-1\n4\n0\n', expected: '4' },
      { stdin: '0\n', expected: '' },
    ],
  },
  'm4l3-2': {
    instruction: 'Выведи числа от 1 до 10 включительно, но после вывода 7 прерви цикл (break).',
    hint: 'for i in range(1, 11): print(i); if i == 7: break',
    solution: `for i in range(1, 11):
    print(i)
    if i == 7:
        break`,
    tests: [{ stdin: '', expected: '1\n2\n3\n4\n5\n6\n7' }],
  },
  'm6l4-0': {
    hint: 'len(set(nums))',
    solution: `nums = [1, 2, 2, 3, 3, 3]
print(len(set(nums)))`,
    tests: [{ stdin: '', expected: '3' }],
  },
  'm6l4-1': {
    hint: 'Пересечение множеств — оператор &',
    solution: `a = {1, 2, 3, 4}
b = {3, 4, 5, 6}
print(a & b)`,
    tests: [{ stdin: '', expected: '{3, 4}' }],
  },
  'm6l4-2': {
    hint: 'Множество хранит только уникальные элементы',
    solution: `s = set()
s.add(5)
s.add(5)
s.add(5)
print(len(s))`,
    tests: [{ stdin: '', expected: '1' }],
  },
  'm5l3-0': {
    hint: 's == s[::-1]',
    solution: `def is_palindrome(s):
    return s == s[::-1]

print(is_palindrome("казак"))
print(is_palindrome("неон"))`,
    tests: [
      { calls: [['is_palindrome', ['казак']], ['is_palindrome', ['шалаш']], ['is_palindrome', ['неон']], ['is_palindrome', ['']]], expected: [true, true, false, true] },
      { stdin: '', expected: 'True\nFalse' },
    ],
  },
  'm5l3-1': {
    hint: 'sum(1 for ch in s if ch in "аео")',
    solution: `def count_vowels(s):
    return sum(1 for ch in s if ch in "аео")

print(count_vowels("мама"))`,
    tests: [
      { calls: [['count_vowels', ['мама']], ['count_vowels', ['молоко']], ['count_vowels', ['аео']], ['count_vowels', ['']]], expected: [2, 3, 3, 0] },
      { stdin: '', expected: '2' },
    ],
  },
  'm5l4-0': {
    hint: 'База: if n == 0: return 0; шаг: n + sum_to(n - 1)',
    solution: `def sum_to(n):
    if n == 0:
        return 0
    return n + sum_to(n - 1)

print(sum_to(5))`,
    syntax: [
      { need: 'def', msg: 'Опишите функцию sum_to через def.' },
      { need: 'recursion:sum_to', msg: 'Функция sum_to должна вызывать саму себя.' },
    ],
    tests: [
      { calls: [['sum_to', [0]], ['sum_to', [1]], ['sum_to', [5]], ['sum_to', [10]]], expected: [0, 1, 15, 55] },
      { stdin: '', expected: '15' },
    ],
  },
  'm5l4-1': {
    hint: 'В базовом случае n == 0 печатаем «Старт!», иначе n и вызываем countdown(n - 1)',
    solution: `def countdown(n):
    if n == 0:
        print("Старт!")
    else:
        print(n)
        countdown(n - 1)

countdown(3)`,
    syntax: [
      { need: 'def', msg: 'Опишите функцию countdown через def.' },
      { need: 'recursion:countdown', msg: 'Функция countdown должна вызывать саму себя.' },
    ],
    tests: [{ stdin: '', expected: '3\n2\n1\nСтарт!' }],
  },
  'm5l4-2': {
    hint: 'Если n < 10 — вернуть 1, иначе 1 + digits(n // 10)',
    solution: `def digits(n):
    if n < 10:
        return 1
    return 1 + digits(n // 10)

print(digits(2026))`,
    syntax: [
      { need: 'def', msg: 'Опишите функцию digits через def.' },
      { need: 'recursion:digits', msg: 'Функция digits должна вызывать саму себя.' },
    ],
    tests: [
      { calls: [['digits', [0]], ['digits', [7]], ['digits', [42]], ['digits', [2026]]], expected: [1, 1, 2, 4] },
      { stdin: '', expected: '4' },
    ],
  },
  'm7l1-0': {
    hint: 'with open("test.txt", "w", encoding="utf-8") as f: f.write("python")',
    solution: `with open("test.txt", "w", encoding="utf-8") as f:
    f.write("python")

with open("test.txt", "r", encoding="utf-8") as f:
    print(f.read())`,
    tests: [{ stdin: '', expected: 'python' }],
  },
  'm7l1-1': {
    hint: 'Запишите числа циклом: f.write(f"{i}\\n"), затем print(f.readline().strip())',
    solution: `with open("nums.txt", "w", encoding="utf-8") as f:
    for i in range(1, 6):
        f.write(f"{i}\\n")

with open("nums.txt", "r", encoding="utf-8") as f:
    print(f.readline().strip())`,
    tests: [{ stdin: '', expected: '1' }],
  },
  'm7l1-2': {
    hint: 'Режим "a" дописывает текст в конец файла',
    solution: `with open("log.txt", "w", encoding="utf-8") as f:
    f.write("start")

with open("log.txt", "a", encoding="utf-8") as f:
    f.write(" end")

with open("log.txt", "r", encoding="utf-8") as f:
    print(f.read())`,
    tests: [{ stdin: '', expected: 'start end' }],
  },
  'm7l3-0': {
    hint: 'raise ValueError("отрицательное"), затем try/except ValueError и print(e)',
    solution: `def check_pos(n):
    if n < 0:
        raise ValueError("отрицательное")
    return n

try:
    check_pos(-3)
except ValueError as e:
    print(e)`,
    syntax: [{ need: 'try', msg: 'Оберните вызов check_pos(-3) в try/except.' }],
    tests: [
      { calls: [['check_pos', [5]], ['check_pos', [0]]], expected: [5, 0] },
      { stdin: '', expected: 'отрицательное' },
    ],
  },
  'm7l3-1': {
    hint: 'class NotPositiveError(Exception): pass; в функции — raise NotPositiveError()',
    solution: `class NotPositiveError(Exception):
    pass

def validate(n):
    if n <= 0:
        raise NotPositiveError("число должно быть положительным")

try:
    validate(-1)
except NotPositiveError:
    print("поймано")`,
    syntax: [{ need: 'try', msg: 'Оберните вызов функции в try/except.' }],
    tests: [{ stdin: '', expected: 'поймано' }],
  },
  'm8l1-0': {
    hint: 'В bark() верните f"{self.name} говорит гав!"',
    solution: `class Dog:
    def __init__(self, name):
        self.name = name

    def bark(self):
        return f"{self.name} говорит гав!"

dog = Dog("Рекс")
print(dog.bark())`,
    tests: [{ stdin: '', expected: 'Рекс говорит гав!' }],
  },
  'm8l1-1': {
    hint: 'Метод sum() возвращает self.x + self.y',
    solution: `class Point:
    def __init__(self, x, y):
        self.x = x
        self.y = y

    def sum(self):
        return self.x + self.y

point = Point(3, 4)
print(point.sum())`,
    tests: [{ stdin: '', expected: '7' }],
  },
  'm8l1-2': {
    hint: 'В inc() увеличьте self.count на 1, в value() верните self.count',
    solution: `class Counter:
    def __init__(self):
        self.count = 0

    def inc(self):
        self.count += 1

    def value(self):
        return self.count

counter = Counter()
counter.inc()
counter.inc()
counter.inc()
print(counter.value())`,
    tests: [{ stdin: '', expected: '3' }],
  },
  'm8l2-0': {
    hint: 'class Circle(Shape): area() возвращает 3 * self.r * self.r',
    solution: `class Shape:
    def area(self):
        return 0

class Circle(Shape):
    def __init__(self, r):
        self.r = r

    def area(self):
        return 3 * self.r * self.r

circle = Circle(2)
print(circle.area())`,
    tests: [{ stdin: '', expected: '12' }],
  },
  'm8l2-1': {
    hint: 'Student вызывает super().__init__(name) и переопределяет info()',
    solution: `class Person:
    def __init__(self, name):
        self.name = name

    def info(self):
        return f"имя: {self.name}"

class Student(Person):
    def __init__(self, name, grade):
        super().__init__(name)
        self.grade = grade

    def info(self):
        return f"имя: {self.name}, класс: {self.grade}"

print(Student("Аня", 9).info())`,
    tests: [{ stdin: '', expected: 'имя: Аня, класс: 9' }],
  },
  'm8l2-2': {
    instruction: 'Создай родительский класс Vehicle(name), дочерний Car(name, doors), вызывающий super().__init__(name). Добавь метод info() у Car, возвращающий строку вида «tesla — 4 двери» (f"{name} — {doors} двери"). Создай Car("tesla", 4) и выведи info().',
    hint: 'super().__init__(name) сохранит name, а в info() верните f"{self.name} — {self.doors} двери"',
    solution: `class Vehicle:
    def __init__(self, name):
        self.name = name

class Car(Vehicle):
    def __init__(self, name, doors):
        super().__init__(name)
        self.doors = doors

    def info(self):
        return f"{self.name} — {self.doors} двери"

print(Car("tesla", 4).info())`,
    tests: [{ stdin: '', expected: 'tesla — 4 двери' }],
  },
  'm8l3-0': {
    hint: 'def __str__(self): return f"Box {self.name}: {self.size}"',
    solution: `class Box:
    def __init__(self, name, size):
        self.name = name
        self.size = size

    def __str__(self):
        return f"Box {self.name}: {self.size}"

print(Box("A", 5))`,
    tests: [{ stdin: '', expected: 'Box A: 5' }],
  },
  'm8l3-1': {
    hint: 'def __len__(self): return len(self.members)',
    solution: `class Team:
    def __init__(self, members):
        self.members = members

    def __len__(self):
        return len(self.members)

team = Team(["Аня", "Борис", "Вика"])
print(len(team))`,
    tests: [{ stdin: '', expected: '3' }],
  },
  'm8l3-2': {
    hint: '__add__ возвращает новый Money(self.amount + other.amount), __str__ — str(self.amount)',
    solution: `class Money:
    def __init__(self, amount):
        self.amount = amount

    def __add__(self, other):
        return Money(self.amount + other.amount)

    def __str__(self):
        return str(self.amount)

total = Money(100) + Money(200)
print(total)`,
    tests: [{ stdin: '', expected: '300' }],
  },
  'm9l1-0': {
    hint: 'import math; print(math.sqrt(81))',
    solution: `import math

print(math.sqrt(81))`,
    syntax: [
      { need: 'import:math', msg: 'Импортируйте модуль math.' },
      { need: 'call:sqrt', msg: 'Используйте math.sqrt(81).' },
      { need: 'call:print', msg: 'Выведите результат через print().' },
    ],
    tests: [{ stdin: '', expected: '9.0' }],
  },
  'm9l1-1': {
    hint: 'print(random.randint(1, 10))',
    solution: `import random

print(random.randint(1, 10))`,
    tests: [],
  },
  'm9l1-2': {
    hint: 'print(random.choice(["a", "b", "c", "d"]))',
    solution: `import random

items = ["a", "b", "c", "d"]
print(random.choice(items))`,
    tests: [],
  },
  'm9l2-0': {
    hint: 'from datetime import datetime; print(datetime.now().year)',
    solution: `from datetime import datetime

print(datetime.now().year)`,
    tests: [],
  },
  'm9l2-1': {
    hint: 'datetime.now() + timedelta(days=10), затем напечатайте .day',
    solution: `from datetime import datetime, timedelta

future = datetime.now() + timedelta(days=10)
print(future.day)`,
    tests: [],
  },
  'm9l2-2': {
    hint: 'datetime.now().strftime("%Y-%m")',
    solution: `from datetime import datetime

print(datetime.now().strftime("%Y-%m"))`,
    tests: [],
  },
  'm9l3-0': {
    hint: 'functools.reduce(lambda a, b: a * b, [1, 2, 3, 4, 5])',
    solution: `import functools

print(functools.reduce(lambda a, b: a * b, [1, 2, 3, 4, 5]))`,
    syntax: [
      { need: 'import:functools', msg: 'Импортируйте functools.' },
      { need: 'call:reduce', msg: 'Используйте functools.reduce(...).' },
      { need: 'lambda', msg: 'Передайте lambda в reduce(...).' },
    ],
    tests: [{ stdin: '', expected: '120' }],
  },
  'm9l3-1': {
    hint: 'double = functools.partial(mul, 2)',
    solution: `import functools

def mul(a, b):
    return a * b

double = functools.partial(mul, 2)
print(double(21))`,
    syntax: [
      { need: 'import:functools', msg: 'Импортируйте functools.' },
      { need: 'call:partial', msg: 'Создайте функцию через functools.partial(...).' },
    ],
    tests: [
      { calls: [['mul', [3, 4]]], expected: [12] },
      { calls: [['double', [21]]], expected: [42] },
      { stdin: '', expected: '42' },
    ],
  },
  'm9l3-2': {
    hint: 'Поставьте @functools.cache над fib(n) и выведите fib(50)',
    solution: `import functools

@functools.cache
def fib(n):
    if n < 2:
        return n
    return fib(n - 1) + fib(n - 2)

print(fib(50))`,
    syntax: [
      { need: 'import:functools', msg: 'Импортируйте functools.' },
      { need: 'def', msg: 'Опишите функцию fib через def.' },
    ],
    tests: [
      { calls: [['fib', [0]], ['fib', [1]], ['fib', [10]], ['fib', [50]]], expected: [0, 1, 55, 12586269025] },
      { stdin: '', expected: '12586269025' },
    ],
  },
  'm9l4-0': {
    hint: 'print(Decimal("0.1") + Decimal("0.2"))',
    solution: `from decimal import Decimal

print(Decimal("0.1") + Decimal("0.2"))`,
    syntax: [
      { need: 'import:decimal', msg: 'Импортируйте Decimal из модуля decimal.' },
      { need: 'call:Decimal', msg: 'Используйте Decimal("0.1") и Decimal("0.2").' },
      { need: 'call:print', msg: 'Выведите сумму через print().' },
    ],
    tests: [{ stdin: '', expected: '0.3' }],
  },
  'm9l4-1': {
    hint: 'except RecursionError: print("лимит"), затем sys.setrecursionlimit(10000)',
    solution: `import sys

def depth(n):
    if n == 0:
        return 1
    return 1 + depth(n - 1)

try:
    depth(2000)
except RecursionError:
    print("лимит")

sys.setrecursionlimit(10000)
print(depth(2000))`,
    syntax: [
      { need: 'def', msg: 'Опишите функцию depth через def.' },
      { need: 'recursion:depth', msg: 'Функция depth должна вызывать саму себя.' },
      { need: 'try', msg: 'Поймайте RecursionError в try/except.' },
      { need: 'import:sys', msg: 'Импортируйте модуль sys.' },
      { need: 'call:setrecursionlimit', msg: 'Увеличьте лимит через sys.setrecursionlimit(10000).' },
      { need: 'call:print', msg: 'Выведите результаты через print().' },
    ],
    tests: [{ stdin: '', expected: 'лимит\n2001' }],
  },
  'm9l4-2': {
    hint: 'sys.set_int_max_str_digits(100000), затем print(len(str(2 ** 20000)))',
    solution: `import sys

sys.set_int_max_str_digits(100000)
print(len(str(2 ** 20000)))`,
    syntax: [
      { need: 'import:sys', msg: 'Импортируйте модуль sys.' },
      { need: 'call:set_int_max_str_digits', msg: 'Примените sys.set_int_max_str_digits(100000).' },
      { need: 'call:print', msg: 'Выведите количество цифр через print().' },
    ],
    tests: [{ stdin: '', expected: '6021' }],
  },
  'm9q-0': {
    hint: 'avg(): sum(self.marks) / len(self.marks), вывод f"{student.name}: {avg:.2f}"',
    solution: `class Student:
    def __init__(self, name):
        self.name = name
        self.marks = []

    def add_mark(self, n):
        self.marks.append(n)

    def avg(self):
        return sum(self.marks) / len(self.marks)

students = [Student("Аня"), Student("Борис"), Student("Вика")]
for student, marks in zip(students, [[5, 5, 4, 4], [3, 4, 5], [5, 5, 5, 5, 5]]):
    for mark in marks:
        student.add_mark(mark)

lines = [f"{student.name}: {student.avg():.2f}" for student in students]
for line in lines:
    print(line)

with open("report.txt", "w", encoding="utf-8") as file:
    file.write("\\n".join(lines) + "\\n")

print("записано")`,
    tests: [{ stdin: '', expected: 'Аня: 4.50\nБорис: 4.00\nВика: 5.00\nзаписано' }],
  },
};

function guidedTaskFromPractice(alias, task, index, title) {
  const key = `${alias}-${index}`;
  const syntax = {
    'm9l1-1': [
      { need: 'import:random', msg: 'Импортируйте random: import random' },
      { need: 'call:randint', msg: 'Вызовите random.randint(1, 10)' },
      { need: 'call:print', msg: 'Выведите результат через print()' },
    ],
    'm9l1-2': [
      { need: 'import:random', msg: 'Импортируйте random: import random' },
      { need: 'call:choice', msg: 'Вызовите random.choice(...)' },
      { need: 'call:print', msg: 'Выведите результат через print()' },
    ],
    'm9l2-0': [
      { need: 'import:datetime', msg: 'Импортируйте datetime: from datetime import datetime' },
      { need: 'call:now', msg: 'Получите текущую дату через datetime.now()' },
      { need: 'call:print', msg: 'Выведите год через print()' },
    ],
    'm9l2-1': [
      { need: 'import:datetime', msg: 'Импортируйте datetime: from datetime import datetime, timedelta' },
      { need: 'call:timedelta', msg: 'Используйте timedelta, чтобы прибавить дни' },
      { need: 'call:print', msg: 'Выведите результат через print()' },
    ],
    'm9l2-2': [
      { need: 'import:datetime', msg: 'Импортируйте datetime: from datetime import datetime' },
      { need: 'call:now', msg: 'Получите текущую дату через datetime.now()' },
      { need: 'call:strftime', msg: 'Отформатируйте дату через strftime("%Y-%m")' },
      { need: 'call:print', msg: 'Выведите результат через print()' },
    ],
  }[key] || [];
  const meta = guidedMeta[key] || {};

  return {
    id: `${alias}-guided-${index + 1}`,
    title: title || `Практика ${index + 1}`,
    instruction: meta.instruction || plainText(task.g || ''),
    starter: task.s || '# Напиши код здесь\n',
    input: task.i || '',
    tests: meta.tests || [],
    syntax: meta.syntax ?? syntax,
    solution: meta.solution || '',
    ...(meta.hint ? { hint: meta.hint } : {}),
    checks: { contains: task.c?.has || [], notContains: task.c?.no || [] },
  };
}

function extractStarterHint(starter) {
  const hints = [];
  const kept = [];
  for (const line of String(starter || '').split('\n')) {
    const match = line.match(/^\s*#\s*(?:слабая\s+)?подсказка:\s*(.+?)\s*$/i);
    if (match) {
      hints.push(match[1]);
    } else {
      kept.push(line);
    }
  }
  let cleaned = kept.join('\n').replace(/\n{3,}/g, '\n\n');
  if (!cleaned.trim()) cleaned = '# Напиши код здесь\n';
  else if (!cleaned.endsWith('\n')) cleaned += '\n';
  return { starter: cleaned, hint: hints.join(' ') };
}

const taskOverrides = {
  'print-t3': {
    title: 'Оценка через выражение',
  },
  'introspect-t2': {
    instruction: 'Создайте x = 5 и выведите название его типа. Точный вывод: одна строка «int».',
    starter: 'x = 5\n# слабая подсказка: type(x).__name__\n',
    tests: [{ stdin: '', expected: 'int' }],
    solution: 'x = 5\nprint(type(x).__name__)',
  },
};

// Подсказки к заданиям, у которых в исходниках не было ни подсказки в стартере,
// ни пометки «Без подсказок.». Короткие, наводящие на шаг, а не на готовый ответ.
const taskHints = {
  'print-t1': 'Каждая строка — отдельный print(). Во втором передайте через запятую строку "2 + 2 =" и выражение 2 + 2.',
  'print-t3': 'Передайте в print() два аргумента через запятую: строку "Оценка:" и выражение 2 + 3.',
  'vars-t1': 'Обмен в Python делается без третьей переменной: a, b = b, a.',
  'vars-t3': 'Сдвиг тоже работает через кортеж: x, y, z = y, z, x. Справа значения вычисляются до присваивания.',
  'types-t3': 'Считайте n = int(input()). Восклицательный знак добавит f-строка f"{n}!", а удвоить число можно через n * 2.',
  'inputs-t1': 'Сложите два числа и выведите результат так: print("сумма:", a + b).',
  'inputs-t2': 'Подставьте имя в f-строку: print(f"Привет, {name}!").',
  'inputs-t3': 'Считайте возраст через int(input()), прибавьте 1 и напечатайте f-строку «Через год: …».',
  'introspect-t1': 'Сравнение x is None само возвращает True или False — осталось напечатать результат.',
  'introspect-t3': 'Напечатайте оба сравнения через print(a is None, b is None) — пробел print поставит сам. Пустая строка — это не None.',
  'math-t3': 'Цифры трёхзначного числа: сотни n // 100, десятки n // 10 % 10, единицы n % 10.',
  'mathadv-t3': 'Сначала возьмите модуль через abs(x), затем округлите результат до двух знаков: round(..., 2).',
  'strings-t3': 'Первые три символа — срез s[:3], последние три — s[-3:].',
  'strmeth-t3': 'Разделите строку методом split("=") и распакуйте результат в две переменные.',
  'textwork-t1': 'Слово — палиндром, если оно равно своему развороту: s == s[::-1].',
  'textwork-t3': 'Заведите best = words[0] и в цикле заменяйте его при len(w) > len(best) — строго больше, чтобы при равенстве осталось первое слово.',
  'cond-t1': 'Начните с if age >= 18, затем elif age >= 12, а все остальные случаи обработайте в else.',
  'cond-t3': 'Проверьте оба неравенства сразу: a < b and b < c.',
  'logicops-t1': 'Оператор in проверяет подстроку: "о" in "кот".',
  'logicops-t3': 'Пробел — это строка " ". Проверьте " " in s и выведите «да» или «нет».',
  'whilel-t3': 'На каждом шаге берите последнюю цифру n % 10, накапливайте ответ r = r * 10 + цифра и уменьшайте n через n // 10.',
  'whiletrue-t3': 'Сначала проверьте n == 0 и сделайте break; отрицательные пропускайте через continue до прибавления к сумме.',
  'forloop-t3': 'Идите по буквам в цикле for и склеивайте результат через "-", не ставя дефис перед первой буквой.',
  'loopelse-guided-extra': 'Внутри цикла при ch == "о" напечатайте «нашли» и сделайте break; else после цикла сработает, только если break не было.',
  'lists-t3': 'Соберите nums = [a, b, c] и напечатайте три строки: print(nums), print(max(nums)), print(sum(nums)).',
  'tuples-t3': 'Получите q, r = divmod(a, b), затем напечатайте f-строку f"{a}/{b} = {q}, остаток {r}".',
  'dicts-t3': 'Разберите первую строку через split(), сохраните book = {name: phone} и проверьте if q in book.',
  'listcomp-t3': 'Добавьте в генератор условие: [n for n in nums if n % 2 == 0].',
  'funcs-t3': 'Верните строку из первых символов: first[0] + "." + last[0] + ".".',
  'funcsarg-t3': 'props — это словарь. Если он пуст, верните name + ":". Иначе соберите пары f"{k}={v}" и соедините через ", ".',
  'lambdarecur-t3': 'База рекурсии: при exp == 0 вернуть 1. Шаг: base * power_r(base, exp - 1).',
  'mathmod-t3': 'После import math примените math.floor(x) и math.ceil(x).',
  'tryexcept-t3': 'Оберните разбор строки и сложение в try, а в except ValueError выведите «ошибка ввода».',
};

function cleanTaskText(text) {
  return plainText(text || '').replace(/\s*Без подсказок\.?\s*$/i, '').trim();
}

function tasksFor(topic) {
  const aliases = aliasesFor(topic);
  const tasks = [];

  for (const alias of aliases) {
    const chapter = fullChapterById.get(alias);
    for (const [index, task] of (chapter?.tasks || []).entries()) {
      const fixture = fullTests[task.id];
      if (!fixture) continue;
      const override = taskOverrides[task.id] || {};
      const created = {
        id: task.id || `${alias}-task-${index + 1}`,
        title: task.title || `Задача ${index + 1}`,
        instruction: cleanTaskText(task.text),
        starter: task.s || '# Напиши код здесь\n',
        input: fixture.tests?.find((test) => typeof test.stdin === 'string')?.stdin || '',
        tests: fixture.tests || [],
        syntax: fixture.ast || [],
        solution: fixture.sol || '',
        checks: undefined,
        ...override,
      };
      const extracted = extractStarterHint(created.starter);
      const hint = created.hint || extracted.hint || taskHints[created.id];
      tasks.push({
        ...created,
        starter: extracted.starter,
        ...(hint ? { hint } : {}),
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
      hint: 'Внутри цикла при ch == "о" напечатайте «нашли» и сделайте break; else после цикла сработает, только если break не было.',
      checks: undefined,
    });
  }

  return uniqueBy(tasks, (task) => `${task.instruction}|${task.input}`).slice(0, 8);
}

function normalizeQuizForTopic(topic, item) {
  if (topic[0] !== 'introspect') return item;
  if (item.code === 'print(type("привет"))') {
    return { ...item, code: 'print(type("привет").__name__)', answers: ['str'] };
  }
  if (item.question === 'Что выведет type(3.14)?') {
    return { ...item, question: 'Что вернёт type(3.14).__name__?', options: ['int', 'float', 'str'], correctAnswer: 1 };
  }
  if (item.question === 'Что выведет type(True)?') {
    return { ...item, question: 'Что вернёт type(True).__name__?', options: ['int', 'bool', 'str'], correctAnswer: 1 };
  }
  return item;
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

  const normalized = uniqueBy(candidates.filter(Boolean), (item) => (
    `${comparable(item.question)}|${(item.code || '').replace(/\s+/g, ' ').trim()}`
  )).slice(0, 16).map((item) => normalizeQuizForTopic(topic, item));
  return normalized;
}

function comparable(value) {
  return String(value)
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function baseFor(topic) {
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

  return uniqueBy(
    sections.flatMap((section) => section.split(/\n{3,}/)).map((section) => section.trim()).filter(Boolean),
    (section) => section.replace(/\s+/g, ' '),
  ).join('\n\n');
}

function extrasFor(topic, base) {
  const aliases = aliasesFor(topic);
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
  return extras;
}

function contentFor(topic) {
  const curated = lessonContent[topic[0]];
  if (curated) return curated;
  const base = baseFor(topic);
  return [base, ...extrasFor(topic, base)].filter(Boolean).join('\n\n');
}

let id = 0;
const unorderedLessons = topics.map((topic) => {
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

// Показ и навигация идут по порядку уроков: установка среды — последний урок курса.
const lessons = balanceQuizChoices([
  ...unorderedLessons.filter((lesson) => lesson.sourceId !== 'setup'),
  ...unorderedLessons.filter((lesson) => lesson.sourceId === 'setup'),
]);

const modules = moduleDefinitions.map((module) => ({
  ...module,
  lessons: lessons.filter((lesson) => lesson.moduleId === module.id).map((lesson) => lesson.id),
}));

function hashString(value) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state += 0x6D2B79F5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleWithSeed(items, seed) {
  const result = [...items];
  const random = seededRandom(seed);
  for (let index = result.length - 1; index > 0; index -= 1) {
    const other = Math.floor(random() * (index + 1));
    [result[index], result[other]] = [result[other], result[index]];
  }
  return result;
}

function placeCorrectChoice(item, target, seedKey) {
  if (!item || item.type !== 'choice' || target < 0 || target >= item.options.length) return item;
  const correct = item.correctAnswer;
  const distractors = item.options
    .map((_, index) => index)
    .filter((index) => index !== correct)
    .map((index) => item.options[index]);
  const order = shuffleWithSeed(distractors.map((_, index) => index), hashString(seedKey));
  const shuffledDistractors = order.map((index) => distractors[index]);
  const options = [];
  let cursor = 0;
  for (let position = 0; position < item.options.length; position += 1) {
    options.push(position === target ? item.options[correct] : shuffledDistractors[cursor++]);
  }
  return { ...item, options, correctAnswer: target };
}

// Расставляет правильные ответы по позициям так, чтобы внутри каждого модуля
// и каждого урока они были распределены равномерно, а не копились на первом варианте.
function balanceQuizChoices(lessonList) {
  const moduleUsageBySize = new Map();
  const moduleUsageTotal = new Map();
  return lessonList.map((lesson) => {
    if (!lesson.quizzes || lesson.quizzes.length === 0) return lesson;
    if (!moduleUsageTotal.has(lesson.moduleId)) moduleUsageTotal.set(lesson.moduleId, [0, 0, 0, 0]);
    const totalUsage = moduleUsageTotal.get(lesson.moduleId);
    const lessonUsage = new Map();
    let previousTarget = -1;
    const quizzes = lesson.quizzes.map((item, index) => {
      if (!item || item.type !== 'choice' || !Array.isArray(item.options) || item.options.length < 2) return item;
      const optionCount = item.options.length;
      const usageKey = `${lesson.moduleId}|${optionCount}`;
      if (!moduleUsageBySize.has(usageKey)) moduleUsageBySize.set(usageKey, Array(optionCount).fill(0));
      if (!lessonUsage.has(optionCount)) lessonUsage.set(optionCount, Array(optionCount).fill(0));
      const modUsage = moduleUsageBySize.get(usageKey);
      const lesUsage = lessonUsage.get(optionCount);
      const seed = hashString(`${lesson.moduleId}|${lesson.id}|${index}|${item.question}|${item.code || ''}`);
      const random = seededRandom(seed);
      const tieBreaks = Array.from({ length: optionCount }, () => random());
      let target = 0;
      let bestScore = Number.POSITIVE_INFINITY;
      for (let position = 0; position < optionCount; position += 1) {
        const score =
          (modUsage[position] || 0) * 1_000_000 +
          (totalUsage[position] || 0) * 1_000 +
          (lesUsage[position] || 0) * 100 +
          (position === previousTarget ? 10 : 0) +
          tieBreaks[position] * 5;
        if (score < bestScore) {
          bestScore = score;
          target = position;
        }
      }
      modUsage[target] += 1;
      totalUsage[target] += 1;
      lesUsage[target] += 1;
      previousTarget = target;
      return placeCorrectChoice(item, target, `${seed}|${target}`);
    });
    return { ...lesson, quiz: quizzes[0], quizzes };
  });
}

const game = readLiteral(sources.practice, 'const GAME').map((item, index) => {
  const target = index % item.o.length;
  const otherIndexes = shuffleWithSeed(
    item.o.map((_, optionIndex) => optionIndex).filter((optionIndex) => optionIndex !== item.c),
    hashString(`game|${index}|${item.code}|${item.q}`),
  );
  let cursor = 0;
  const options = item.o.map((_, position) => (
    position === target ? item.o[item.c] : item.o[otherIndexes[cursor++]]
  ));
  return {
    code: item.code,
    question: item.q,
    options,
    correctAnswer: target,
    explanation: item.w,
  };
});

const referenceEntries = readLiteral(sources.full, 'var FNS=').map((item) => ({
  name: item.n,
  description: item.d,
  signature: item.s,
  code: item.n === 'type()' ? 'print(type(42).__name__)' : item.c,
  output: item.n === 'type()' ? 'int' : item.o,
}));

const output = [
  '// Generated by scripts/import-course.cjs from the source courses in this workspace.',
  '',
  'export interface LessonExample { title: string; code: string; explanation: string; output?: string; }',
  "export interface LessonQuiz { type: 'choice' | 'input'; question: string; code?: string; options: string[]; correctAnswer: number; answers?: string[]; explanation: string; }",
  'export interface TaskTest { stdin?: string; expected?: string | unknown[]; calls?: unknown[][]; }',
  'export interface LessonTask { id: string; title: string; instruction: string; starter: string; input: string; tests: TaskTest[]; syntax: { need: string; msg: string }[]; checks?: { contains: string[]; notContains: string[] }; solution: string; hint?: string; }',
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

  'export const getLessonNumber = (id: number): number => lessons.findIndex((lesson) => lesson.id === id) + 1;',
  '',
  'export const getModuleById = (id: number): CourseModule | undefined => modules.find((module) => module.id === id);',
  '',
].join('\n') + '\n';

fs.writeFileSync(path.join(root, 'src', 'data', 'lessons.ts'), output, 'utf8');
console.log(`Generated ${lessons.length} lessons, ${modules.length} modules, ${lessons.reduce((total, lesson) => total + lesson.tasks.length, 0)} tasks, ${lessons.reduce((total, lesson) => total + lesson.quizzes.length, 0)} quizzes.`);

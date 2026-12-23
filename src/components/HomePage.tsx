import { useMemo, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Gamepad2,
  HelpCircle,
  Layers,
  Play,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import { courseStats, gameQuestions, getLessonNumber, lessons, modules } from '../data/lessons';
import { faqItems } from '../data/faq';
import { plural } from '../lib/plural';
import { pad2 } from '../lib/format';
import { usePageTitle } from '../lib/usePageTitle';
import { CountUp, Reveal, WindowDots } from './ui';

interface HomePageProps {
  completedLessons: number[];
}

const filterBase =
  'inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors';
const filterActive = 'border-line-strong bg-panel-2 text-ink';
const filterIdle = 'border-transparent text-muted hover:bg-panel-2 hover:text-ink';

function enterDelay(ms: number): CSSProperties {
  return { '--enter-delay': `${ms}ms` } as CSSProperties;
}

export default function HomePage({ completedLessons }: HomePageProps) {
  usePageTitle();
  const [query, setQuery] = useState('');
  const [activeModule, setActiveModule] = useState<number | null>(null);
  const totalLessons = lessons.length;
  const completedCount = completedLessons.length;
  const progress = Math.round((completedCount / totalLessons) * 100);
  const nextLesson = getNextLesson(completedLessons);

  const visibleLessons = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return lessons.filter((lesson) => {
      if (activeModule !== null && lesson.moduleId !== activeModule) return false;
      if (!normalized) return true;
      const haystack = `${lesson.title} ${lesson.description} ${lesson.module} ${lesson.content}`.toLowerCase();
      return haystack.includes(normalized);
    });
  }, [activeModule, query]);

  const isSearching = query.trim().length > 0 || activeModule !== null;
  const resetFilters = () => {
    setQuery('');
    setActiveModule(null);
  };

  return (
    <div className="relative isolate pb-4">
      <div
        aria-hidden="true"
        className="hero-backdrop pointer-events-none absolute inset-x-0 top-0 -z-10 h-[720px]"
      />

      <section className="mx-auto max-w-7xl px-4 pb-8 pt-7 sm:px-6 sm:pb-16 sm:pt-16 lg:px-8 lg:pt-20">
        <div className="grid items-center gap-7 sm:gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.92fr)] lg:gap-16">
          <div className="min-w-0">
            <p className="enter-up font-mono text-xs text-faint" style={enterDelay(0)}>
              <span className="mr-2 inline-block h-px w-5 -translate-y-1 bg-accent align-middle" aria-hidden="true" />
              Курс Python · {courseStats.modules} модулей · {courseStats.lessons} уроков
            </p>

            <h1
              className="enter-up mt-4 font-display text-[clamp(2rem,8.8vw,2.5rem)] font-medium leading-[1.08] tracking-[-0.03em] text-ink sm:mt-5 sm:text-5xl lg:text-[3.5rem]"
              style={enterDelay(60)}
            >
              Python с нуля
              <br />
              до уверенных <span className="hero-accent text-accent">проектов</span>
            </h1>

            <p className="enter-up mt-4 max-w-xl text-base leading-relaxed text-muted sm:mt-5" style={enterDelay(120)}>
              Запускайте Python в браузере без установки. В курсе {courseStats.tasks} заданий с автопроверкой и {courseStats.quizzes} вопросов для самопроверки.
            </p>

            <p
              className="enter-up mt-4 flex items-start gap-2 rounded-xl border border-line bg-panel/70 px-3.5 py-2 text-xs leading-relaxed text-muted sm:inline-flex sm:rounded-full sm:py-1.5"
              style={enterDelay(140)}
            >
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-accent sm:mt-0" aria-hidden="true" />
              <span>
                <span className="block font-medium text-ink sm:inline">Бесплатно, без регистрации</span>
                <span aria-hidden="true" className="mx-2 hidden text-faint sm:inline">·</span>
                прогресс хранится только в вашем браузере
              </span>
            </p>

            <div className="enter-up mt-6 flex flex-col gap-2.5 sm:mt-8 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3" style={enterDelay(180)}>
              <Link to={`/lesson/${nextLesson}`} className="btn btn-primary group min-h-11 px-5">
                <Play className="h-4 w-4 fill-current" />
                {completedCount > 0 ? 'Продолжить обучение' : 'Начать обучение'}
              </Link>
              <button
                type="button"
                onClick={() => document.getElementById('modules')?.scrollIntoView()}
                className="btn btn-secondary min-h-11 px-5"
              >
                <Layers className="h-4 w-4 text-muted" />
                Программа курса
              </button>
            </div>

            <ul className="enter-up mt-7 hidden flex-wrap gap-x-5 gap-y-2 text-[13px] text-muted sm:flex" style={enterDelay(240)}>
              {['Python в браузере', 'Автопроверка кода', 'Работа над ошибками', 'Сертификат после курса'].map((item) => (
                <li key={item} className="inline-flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-accent" />
                  {item}
                </li>
              ))}
            </ul>

            {completedCount > 0 && (
              <div className="enter-up mt-8 max-w-sm" style={enterDelay(300)}>
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-xs text-muted">Пройдено</span>
                  <span className="font-mono text-xs tabular-nums text-faint">
                    {completedCount} из {totalLessons} уроков · {progress}%
                  </span>
                </div>
                <div className="mt-2 h-1 overflow-hidden rounded-full bg-panel-3">
                  <div className="progress-fill" style={{ '--value': progress } as CSSProperties} />
                </div>
              </div>
            )}
          </div>

          <div className="enter-terminal min-w-0" style={enterDelay(160)}>
            <TerminalPreview />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="course-stats grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line lg:grid-cols-4">
            <Stat value={courseStats.lessons} label="уроков" hint="от основ до итоговой задачи" />
            <Stat value={courseStats.modules} label="модулей" hint="единая программа" />
            <Stat value={courseStats.tasks} label="заданий с проверкой" hint="AST и тесты" />
            <Stat value={courseStats.quizzes} label="тестовых вопросов" hint="закрепление теории" />
          </div>
        </Reveal>
      </section>

      <section id="modules" className="mx-auto max-w-7xl scroll-mt-24 px-4 pt-10 sm:px-6 sm:pt-20 lg:px-8">
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <h2 className="font-display text-2xl font-medium tracking-[-0.02em] text-ink sm:text-3xl">
            Программа обучения
          </h2>
          <p className="max-w-md text-sm leading-relaxed text-muted sm:text-right">
            Девять модулей — от первой программы и синтаксиса до классов, стандартной библиотеки, итоговой задачи и финального урока об установке среды.
          </p>
        </div>

        <div className="z-30 mb-6 lg:sticky lg:top-[76px]">
          <div className="rounded-2xl border border-line bg-panel p-3">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Поиск по урокам"
                aria-label="Поиск по урокам"
                className="h-11 w-full rounded-lg border border-line bg-panel-2 pl-10 pr-12 text-base text-ink transition-colors placeholder:text-faint focus:border-line-strong sm:h-10 sm:pr-24 sm:text-sm"
              />
              {query ? (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="absolute right-0 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-md text-faint transition-colors hover:bg-panel-3 hover:text-ink sm:right-2 sm:h-7 sm:w-7"
                  aria-label="Очистить поиск"
                >
                  <X className="h-4 w-4" />
                </button>
              ) : (
                <span className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 font-mono text-[11px] tabular-nums text-faint sm:block">
                  {lessons.length} уроков
                </span>
              )}
            </div>

            <label className="mt-3 block sm:hidden">
              <span className="mb-1.5 block text-xs font-medium text-muted">Модуль курса</span>
              <span className="relative block">
                <select
                  value={activeModule ?? ''}
                  onChange={(event) => setActiveModule(event.target.value ? Number(event.target.value) : null)}
                  className="h-11 w-full appearance-none truncate rounded-lg border border-line bg-panel-2 pl-3 pr-10 text-base text-ink"
                >
                  <option value="">Все модули</option>
                  {modules.map((module) => <option key={module.id} value={module.id}>{pad2(module.id)} · {module.title}</option>)}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
              </span>
            </label>
            <div className="no-scrollbar mt-3 hidden gap-1 overflow-x-auto sm:flex">
              <button
                type="button"
                onClick={() => setActiveModule(null)}
                aria-pressed={activeModule === null}
                className={`${filterBase} ${activeModule === null ? filterActive : filterIdle}`}
              >
                Все модули
                <span className="font-mono text-[11px] tabular-nums text-faint">{modules.length}</span>
              </button>
              {modules.map((module) => (
                <button
                  key={module.id}
                  type="button"
                  onClick={() => setActiveModule(module.id === activeModule ? null : module.id)}
                  aria-pressed={activeModule === module.id}
                  className={`${filterBase} ${activeModule === module.id ? filterActive : filterIdle}`}
                >
                  <span className="font-mono text-[11px] tabular-nums text-faint">{pad2(module.id)}</span>
                  {module.title}
                </button>
              ))}
            </div>
          </div>
        </div>

        {isSearching && (
          <div className="feedback-in mb-4 flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-muted">
              Найдено уроков:{' '}
              <span className="font-mono font-medium tabular-nums text-ink">{visibleLessons.length}</span>
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="min-h-11 text-xs font-medium text-muted transition-colors hover:text-ink sm:min-h-0"
            >
              Сбросить фильтры
            </button>
          </div>
        )}

        {visibleLessons.length === 0 && (
          <div className="feedback-in rounded-2xl border border-dashed border-line-strong bg-panel/60 px-6 py-12 text-center">
            <div className="mx-auto grid h-12 w-12 place-items-center rounded-xl border border-line bg-panel-2 text-faint">
              <Search className="h-5 w-5" />
            </div>
            <p className="mt-4 font-display text-lg font-medium text-ink">Ничего не найдено</p>
            <p className="mt-1 text-sm text-muted">Попробуйте другое слово или выберите другой модуль.</p>
            <button type="button" onClick={resetFilters} className="btn btn-secondary btn-sm mt-5">
              Сбросить фильтры
            </button>
          </div>
        )}

        <div className="space-y-3">
          {modules.map((module, moduleIndex) => {
            const moduleLessons = visibleLessons.filter((lesson) => lesson.moduleId === module.id);
            if (moduleLessons.length === 0) return null;
            const allModuleLessons = lessons.filter((lesson) => lesson.moduleId === module.id);
            const moduleCompleted = allModuleLessons.filter((lesson) => completedLessons.includes(lesson.id)).length;
            const moduleProgress = Math.round((moduleCompleted / allModuleLessons.length) * 100);
            const moduleDone = moduleProgress === 100;

            return (
              <Reveal key={module.id} delay={Math.min(moduleIndex * 45, 180)}>
                <article data-hue={((module.id - 1) % 4) + 1} className="module-card overflow-hidden rounded-2xl border border-line bg-panel">
                  <div className="module-heading flex flex-col gap-3 border-b border-line bg-panel-2/40 p-4 sm:flex-row sm:items-start sm:justify-between sm:gap-6 sm:p-6">
                    <div className="flex min-w-0 items-start gap-4">
                      <div
                        data-hue={((module.id - 1) % 4) + 1}
                        className="hue-tile grid h-10 w-10 shrink-0 place-items-center rounded-xl border font-mono text-xs font-medium tabular-nums"
                      >
                        {pad2(module.id)}
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[11px] text-faint">
                          <span>Модуль {module.id}</span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {allModuleLessons.length} {plural(allModuleLessons.length, 'урок', 'урока', 'уроков')}
                          </span>
                          {moduleDone && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="inline-flex items-center gap-1 text-success">
                                <Check className="h-3 w-3" aria-hidden="true" />
                                завершён
                              </span>
                            </>
                          )}
                        </div>
                        <h3 className="mt-1.5 font-display text-xl font-medium leading-tight text-ink sm:text-2xl">
                          {module.title}
                        </h3>
                        <p className="mt-2 hidden text-sm leading-relaxed text-muted sm:block">{module.description}</p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 sm:shrink-0 sm:flex-col sm:items-end sm:gap-2">
                      <span className="font-mono text-[11px] tabular-nums text-faint">
                        {moduleCompleted}/{allModuleLessons.length} {moduleDone ? 'готово' : 'пройдено'}
                      </span>
                      <div className="flex items-center gap-2">
                        <div className="h-1 w-24 overflow-hidden rounded-full bg-panel-3 sm:w-28">
                          <div className="progress-fill" style={{ '--value': moduleProgress } as CSSProperties} />
                        </div>
                        <span className="w-8 text-right font-mono text-[11px] tabular-nums text-muted">
                          {moduleProgress}%
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="p-2 sm:p-3">
                    <div className="grid gap-0.5">
                      {moduleLessons.map((lesson) => {
                        const isCompleted = completedLessons.includes(lesson.id);
                        return (
                          <Link
                            key={lesson.id}
                            to={`/lesson/${lesson.id}`}
                            className="lesson-link group flex items-center gap-2.5 rounded-xl px-2.5 py-3 transition-colors hover:bg-panel-2 sm:gap-4 sm:px-4"
                          >
                            <span
                              className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg border font-mono text-[11px] font-medium tabular-nums transition-colors ${
                                isCompleted
                                  ? 'border-success/40 bg-success/10 text-success'
                                  : 'border-line bg-panel-2 text-faint'
                              }`}
                            >
                              {isCompleted ? <Check className="h-4 w-4" /> : pad2(getLessonNumber(lesson.id))}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 sm:flex-nowrap">
                                <span
                                  className={`text-sm font-medium leading-snug sm:truncate sm:text-[15px] ${
                                    isCompleted ? 'text-muted' : 'text-ink'
                                  }`}
                                >
                                  {lesson.title}
                                </span>
                                {lesson.reference && (
                                  <span className="shrink-0 rounded-md border border-line bg-panel-2 px-1.5 py-0.5 font-mono text-[10px] leading-none text-muted">
                                    справочник
                                  </span>
                                )}
                              </span>
                              <span className="mt-1 block text-xs leading-relaxed text-faint sm:mt-0.5 sm:truncate">{lesson.description}</span>
                            </span>
                            <span className="hidden shrink-0 items-center gap-2 font-mono text-[11px] tabular-nums text-faint md:flex">
                              {lesson.tasks.length > 0 && (
                                <span>
                                  {lesson.tasks.length} {plural(lesson.tasks.length, 'задача', 'задачи', 'задач')}
                                </span>
                              )}
                              {lesson.tasks.length > 0 && lesson.quizzes.length > 0 && (
                                <span aria-hidden="true">·</span>
                              )}
                              {lesson.quizzes.length > 0 && (
                                <span>
                                  {lesson.quizzes.length} {plural(lesson.quizzes.length, 'тест', 'теста', 'тестов')}
                                </span>
                              )}
                            </span>
                            <ChevronRight
                              className="h-4 w-4 shrink-0 text-faint transition-colors duration-200 group-hover:text-accent"
                              aria-hidden="true"
                            />
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                </article>
              </Reveal>
            );
          })}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 sm:pt-20 lg:px-8">
        <Reveal>
          <div className="game-preview overflow-hidden rounded-2xl border border-line bg-panel">
            <div className="grid grid-cols-[minmax(0,1fr)] items-center gap-6 p-4 sm:gap-8 sm:p-9 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] lg:gap-10 lg:p-10">
              <div>
                <h2 className="font-display text-2xl font-medium tracking-[-0.02em] text-ink sm:text-3xl">
                  Хотите проверить интуицию?
                </h2>
                <p className="mt-3 max-w-lg text-sm leading-relaxed text-muted sm:text-[15px]">
                  В режиме игры нужно найти ошибку в коротком фрагменте кода. {gameQuestions.length} вопросов уже внутри
                  — быстрый способ размяться между теорией и практикой.
                </p>
                <div className="mt-6 flex flex-wrap items-center gap-4">
                  <Link to="/game" className="btn btn-primary">
                    <Gamepad2 className="h-4 w-4" />
                    Открыть игру
                  </Link>
                  <span className="text-xs text-faint">объяснение после каждого ответа</span>
                </div>
              </div>

              <div className="game-preview-code overflow-hidden rounded-2xl border border-code-line bg-code">
                <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 border-b border-code-line bg-code-2 px-4 py-2.5">
                  <WindowDots />
                  <span className="font-mono text-xs text-[#8fa398]">bug_hunt.py</span>
                  <span className="inline-flex items-center justify-self-end gap-1.5 font-mono text-xs text-[#f08a8a]">
                    <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
                    1 баг
                  </span>
                </div>
                <div className="overflow-x-auto p-4 font-mono text-[12.5px] leading-6 text-[#e7f0ea] sm:p-5 sm:text-[13px]">
                  <div className="flex">
                    <span className="w-6 shrink-0 select-none tabular-nums text-[#4e6258]">1</span>
                    <span>
                      scores = [<span className="tok-number">10</span>, <span className="tok-number">20</span>,{' '}
                      <span className="tok-number">30</span>]
                    </span>
                  </div>
                  <div className="flex">
                    <span className="w-6 shrink-0 select-none tabular-nums text-[#4e6258]">2</span>
                    <span>
                      total = <span className="tok-number">0</span>
                    </span>
                  </div>
                  <div className="relative isolate -mx-2 flex rounded-lg border-l-2 border-[#f08a8a] px-2">
                    <span
                      aria-hidden="true"
                      className="bug-pulse pointer-events-none absolute inset-0 -z-10 rounded-lg bg-[#f08a8a]/10"
                    />
                    <span className="w-6 shrink-0 select-none tabular-nums text-[#f08a8a]">3</span>
                    <span>
                      <span className="tok-kw">for</span> score <span className="tok-kw">in</span> scores
                    </span>
                    <span className="ml-auto hidden items-center font-mono text-[11px] text-[#f08a8a] sm:inline-flex">
                      missing :
                    </span>
                  </div>
                  <div className="flex">
                    <span className="w-6 shrink-0 select-none tabular-nums text-[#4e6258]">4</span>
                    <span>
                      {'    '}total += score
                    </span>
                  </div>
                  <div className="flex">
                    <span className="w-6 shrink-0 select-none tabular-nums text-[#4e6258]">5</span>
                    <span>
                      <span className="tok-builtin">print</span>(total)
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      <section id="faq" className="mx-auto max-w-7xl scroll-mt-24 px-4 pt-16 sm:px-6 sm:pt-20 lg:px-8">
        <Reveal>
          <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="font-mono text-[11px] text-faint">FAQ</p>
              <h2 className="mt-1 font-display text-2xl font-medium tracking-[-0.02em] text-ink sm:text-3xl">
                Частые вопросы
              </h2>
            </div>
            <Link
              to="/faq"
              className="inline-flex min-h-11 items-center gap-1.5 self-start text-sm font-medium text-muted transition-colors hover:text-ink sm:min-h-0 sm:self-auto"
            >
              <HelpCircle className="h-4 w-4 text-faint" aria-hidden="true" />
              Все вопросы и ответы
            </Link>
          </div>
          <div className="grid gap-3 lg:grid-cols-2">
            {faqItems.slice(0, 6).map((item) => (
              <details key={item.question} className="group h-fit rounded-2xl border border-line bg-panel px-5 py-4 open:bg-panel-2/40">
                <summary className="flex cursor-pointer list-none items-start justify-between gap-4 text-left text-sm font-medium text-ink sm:text-[15px]">
                  {item.question}
                  <span
                    aria-hidden="true"
                    className="mt-1 inline-block h-2.5 w-2.5 shrink-0 rotate-45 rounded-[2px] border-b-2 border-r-2 border-faint transition-transform group-open:rotate-[225deg]"
                  />
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-muted">{item.answer}</p>
              </details>
            ))}
          </div>
        </Reveal>
      </section>
    </div>
  );
}

function TerminalPreview() {
  return (
    <div className="hero-terminal overflow-hidden rounded-2xl border border-code-line bg-code">
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 border-b border-code-line bg-code-2 px-4 py-2.5">
        <WindowDots />
        <span className="font-mono text-xs text-[#8fa398]">hello.py</span>
        <span aria-hidden="true" />
      </div>

      <div className="overflow-x-auto p-4 font-mono text-[12.5px] leading-6 text-[#e7f0ea] sm:p-5 sm:text-[13px]">
        <pre className="font-mono">
          <code>
            <span className="term-line flex" style={{ '--line-delay': '0ms' } as CSSProperties}>
              <span className="w-7 shrink-0 select-none tabular-nums text-[#4e6258]">1</span>
              <span>
                <span className="tok-kw">def</span> <span className="text-[#77d8f0]">greet</span>(name:{' '}
                <span className="text-[#77d8f0]">str</span>) -&gt; <span className="text-[#77d8f0]">str</span>:
              </span>
            </span>
            <span className="term-line flex" style={{ '--line-delay': '70ms' } as CSSProperties}>
              <span className="w-7 shrink-0 select-none tabular-nums text-[#4e6258]">2</span>
              <span>
                {'    '}
                <span className="tok-kw">return</span> <span className="tok-string">f"Привет, &#123;name&#125;!"</span>
              </span>
            </span>
            <span className="term-line flex" style={{ '--line-delay': '140ms' } as CSSProperties}>
              <span className="w-7 shrink-0 select-none tabular-nums text-[#4e6258]">3</span>
              <span>&nbsp;</span>
            </span>
            <span className="term-line flex" style={{ '--line-delay': '210ms' } as CSSProperties}>
              <span className="w-7 shrink-0 select-none tabular-nums text-[#4e6258]">4</span>
              <span>
                student = <span className="tok-string">"future developer"</span>
              </span>
            </span>
            <span className="term-line flex" style={{ '--line-delay': '280ms' } as CSSProperties}>
              <span className="w-7 shrink-0 select-none tabular-nums text-[#4e6258]">5</span>
              <span>
                <span className="tok-builtin">print</span>(greet(student))
              </span>
            </span>
          </code>
        </pre>
      </div>

      <div className="border-t border-code-line bg-code-2 px-4 py-3.5 font-mono text-xs sm:px-5 sm:text-[13px]">
        <div className="flex items-center gap-2 text-[#8fa398]">
          <span className="live-dot" aria-hidden="true" />
          <span>Результат запуска</span>
        </div>
        <div className="mt-2 flex items-center text-[#e7f0ea]">
          <span
            className="term-type"
            style={{ '--chars': '25ch', '--type-delay': '750ms' } as CSSProperties}
          >
            <span className="term-type-clip">Привет, future developer!</span>
            <span className="term-type-caret" aria-hidden="true" />
          </span>
        </div>
      </div>
    </div>
  );
}

function Stat({
  value,
  label,
  hint,
}: {
  value: number;
  label: string;
  hint: string;
}) {
  return (
    <div className="course-stat bg-panel px-3.5 py-4 sm:px-6 sm:py-6">
      <div className="font-display text-3xl font-medium leading-none tracking-[-0.02em] tabular-nums text-ink sm:text-4xl">
        <CountUp value={value} />
      </div>
      <div className="mt-3 text-sm font-medium text-ink">{label}</div>
      <div className="mt-1 text-xs text-faint">{hint}</div>
    </div>
  );
}

function getNextLesson(completedLessons: number[]): number {
  if (completedLessons.length === 0) return lessons[0].id;
  const next = lessons.find((lesson) => !completedLessons.includes(lesson.id));
  return (next || lessons[0]).id;
}

import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, ChevronRight, Lock, RotateCcw } from 'lucide-react';
import { getLessonNumber, lessons, modules } from '../data/lessons';
import { plural } from '../lib/plural';
import { pad2 } from '../lib/format';
import { CountUp, ProgressRing, Reveal } from './ui';

interface ProgressPageProps {
  completedLessons: number[];
  completedTasks: string[];
  onReset: () => void;
}

export default function ProgressPage({ completedLessons, completedTasks, onReset }: ProgressPageProps) {
  const totalLessons = lessons.length;
  const completedCount = completedLessons.length;
  const progress = Math.round((completedCount / totalLessons) * 100);
  const totalTasks = lessons.reduce((total, lesson) => total + lesson.tasks.length, 0);
  const solvedTasks = completedTasks.length;
  const taskProgress = totalTasks > 0 ? Math.round((solvedTasks / totalTasks) * 100) : 0;
  const nextLesson = getNextLesson(completedLessons);

  const getMotivation = () => {
    if (progress === 0) return 'Начните свой путь в программировании';
    if (progress < 25) return 'Отличное начало. Продолжайте учиться';
    if (progress < 50) return 'Вы набираете обороты. Так держать';
    if (progress < 75) return 'Вы уже знаете очень много. Не останавливайтесь';
    if (progress < 100) return 'Почти у цели. Вы молодец';
    return 'Поздравляем, вы прошли весь курс';
  };

  const motivation = getMotivation();

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <div className="enter-up mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-medium tracking-[-0.02em] text-ink sm:text-4xl">
            Ваш прогресс
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Данные хранятся локально в браузере — ничего не отправляется на сервер.
          </p>
        </div>
        <span className="inline-flex items-center gap-2 self-start text-xs text-faint sm:self-auto">
          <Lock className="h-4 w-4" />
          Хранится в браузере
        </span>
      </div>

      <Reveal className="mb-6">
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line lg:grid-cols-4">
          <Stat
            value={completedCount}
            label={plural(completedCount, 'урок пройден', 'урока пройдено', 'уроков пройдено')}
          />
          <Stat
            value={solvedTasks}
            label={plural(solvedTasks, 'задача решена', 'задачи решено', 'задач решено')}
          />
          <Stat value={taskProgress} suffix="%" label="практики" />
          <Stat value={progress} suffix="%" label="курса" />
        </div>
      </Reveal>

      <div
        className="enter-up panel-wash mb-8 overflow-hidden rounded-2xl border border-line bg-panel p-5 sm:p-8"
        style={{ '--enter-delay': '80ms' } as CSSProperties}
      >
        <div className="grid items-center gap-8 lg:grid-cols-[auto_minmax(0,1fr)] lg:gap-10">
          <div className="mx-auto">
            <ProgressRing percent={progress} size={184} strokeWidth={8} ariaLabel={`Пройдено ${progress}% курса`}>
              <span className="font-display text-4xl font-medium tabular-nums tracking-[-0.02em] text-ink sm:text-5xl">
                <CountUp value={progress} suffix="%" />
              </span>
              <span className="mt-1 font-mono text-[11px] text-faint">курс пройден</span>
            </ProgressRing>
          </div>

          <div className="min-w-0">
            <h2 className="font-display text-2xl font-medium tracking-[-0.02em] text-ink sm:text-[1.75rem]">
              {motivation}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Пройдено {completedCount} из {totalLessons} уроков и {solvedTasks} из {totalTasks} практических заданий.
            </p>

            {completedCount < totalLessons && (
              <Link to={`/lesson/${nextLesson}`} className="btn btn-primary mt-5">
                Продолжить обучение
                <ArrowRight className="h-4 w-4" />
              </Link>
            )}

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-line bg-panel-2/60 p-4">
                <div className="flex items-baseline justify-between gap-3 text-xs">
                  <span className="font-medium text-muted">Уроки</span>
                  <span className="font-mono font-medium tabular-nums text-ink">
                    {completedCount} / {totalLessons}
                  </span>
                </div>
                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-panel-3">
                  <div className="progress-fill" style={{ '--value': progress } as CSSProperties} />
                </div>
                <p className="mt-2 font-mono text-[11px] tabular-nums text-faint">{progress}% курса</p>
              </div>

              <div className="rounded-xl border border-line bg-panel-2/60 p-4">
                <div className="flex items-baseline justify-between gap-3 text-xs">
                  <span className="font-medium text-muted">Практические задания</span>
                  <span className="font-mono font-medium tabular-nums text-ink">
                    {solvedTasks} / {totalTasks}
                  </span>
                </div>
                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-panel-3">
                  <div className="progress-fill" style={{ '--value': taskProgress } as CSSProperties} />
                </div>
                <p className="mt-2 font-mono text-[11px] tabular-nums text-faint">{taskProgress}% практики</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mb-8">
        <div className="mb-4 flex items-end justify-between gap-3">
          <h2 className="font-display text-xl font-medium tracking-[-0.01em] text-ink sm:text-2xl">
            Прогресс по модулям
          </h2>
          <span className="hidden font-mono text-[11px] tabular-nums text-faint sm:inline">
            {modules.length} модулей
          </span>
        </div>

        <Reveal>
          <div className="grid gap-3 md:grid-cols-2">
            {modules.map((module) => {
            const moduleLessons = lessons.filter((lesson) => module.lessons.includes(lesson.id));
            const moduleCompleted = moduleLessons.filter((lesson) => completedLessons.includes(lesson.id)).length;
            const moduleProgress =
              moduleLessons.length > 0 ? Math.round((moduleCompleted / moduleLessons.length) * 100) : 0;
            const done = moduleProgress === 100;

            return (
              <div key={module.id} className="rounded-2xl border border-line bg-panel p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <span
                      data-hue={done ? undefined : ((module.id - 1) % 4) + 1}
                      className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg border font-mono text-[11px] font-medium tabular-nums ${
                        done ? 'border-success/40 bg-success/10 text-success' : 'hue-tile'
                      }`}
                    >
                      {done ? <Check className="h-4 w-4" /> : pad2(module.id)}
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-sm font-medium leading-snug text-ink">{module.title}</h3>
                      <p className="mt-1 font-mono text-[11px] tabular-nums text-faint">
                        {moduleCompleted} из {moduleLessons.length}{' '}
                        {plural(moduleLessons.length, 'урок', 'урока', 'уроков')}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 font-mono text-xs tabular-nums text-muted">
                    {moduleProgress}%
                  </span>
                </div>
                <div className="mt-4 h-1 overflow-hidden rounded-full bg-panel-3">
                  <div className="progress-fill" style={{ '--value': moduleProgress } as CSSProperties} />
                </div>
              </div>
            );
          })}
          </div>
        </Reveal>
      </div>

      <div className="mb-8">
        <div className="mb-4 flex items-end justify-between gap-3">
          <h2 className="font-display text-xl font-medium tracking-[-0.01em] text-ink sm:text-2xl">
            Все уроки
          </h2>
          <span className="font-mono text-[11px] tabular-nums text-faint">
            <span className="text-ink">{completedCount}</span> / {totalLessons} пройдено
          </span>
        </div>

        <Reveal>
        <div className="overflow-hidden rounded-2xl border border-line bg-panel">
          {lessons.map((lesson, lessonIndex) => {
            const isCompleted = completedLessons.includes(lesson.id);
            const solved = lesson.tasks.filter((task) => completedTasks.includes(task.id)).length;

            return (
              <Link
                key={lesson.id}
                to={`/lesson/${lesson.id}`}
                className={`group flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-panel-2 sm:gap-4 sm:px-5 ${
                  lessonIndex > 0 ? 'border-t border-line' : ''
                }`}
              >
                <span
                  className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg border font-mono text-[11px] font-medium tabular-nums ${
                    isCompleted
                      ? 'border-success/40 bg-success/10 text-success'
                      : 'border-line bg-panel-2 text-faint'
                  }`}
                >
                  {isCompleted ? <Check className="h-4 w-4" /> : pad2(getLessonNumber(lesson.id))}
                </span>
                <span className="min-w-0 flex-1">
                  <span className={`block truncate text-sm font-medium ${isCompleted ? 'text-muted' : 'text-ink'}`}>
                    {lesson.title}
                  </span>
                  <span className="mt-0.5 block truncate font-mono text-[11px] tabular-nums text-faint">
                    {lesson.module}
                    {lesson.tasks.length > 0 ? ` · практика ${solved}/${lesson.tasks.length}` : ''}
                  </span>
                </span>
                <span className="hidden shrink-0 text-[11px] text-faint sm:inline">
                  {isCompleted ? 'пройден' : 'в процессе'}
                </span>
                <ChevronRight
                  className="h-4 w-4 shrink-0 text-faint transition-colors duration-200 group-hover:text-accent"
                  aria-hidden="true"
                />
              </Link>
            );
          })}
        </div>
        </Reveal>
      </div>

      {(completedCount > 0 || solvedTasks > 0) && (
        <Reveal>
        <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-line px-4 py-4 sm:flex-row sm:items-center sm:px-5">
          <div>
            <p className="text-sm font-medium text-ink">Начать курс заново?</p>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              Сброс удалит отметки о пройденных уроках и решённых заданиях на этом устройстве.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              if (confirm('Вы уверены, что хотите сбросить весь прогресс?')) onReset();
            }}
            className="btn btn-sm shrink-0 border border-danger/35 bg-transparent text-danger hover:border-danger/60"
          >
            <RotateCcw className="h-4 w-4" />
            Сбросить прогресс
          </button>
        </div>
        </Reveal>
      )}
    </div>
  );
}

function Stat({ value, suffix = '', label }: { value: number; suffix?: string; label: string }) {
  return (
    <div className="bg-panel px-5 py-6 sm:px-6">
      <div className="font-display text-3xl font-medium leading-none tracking-[-0.02em] tabular-nums text-ink sm:text-4xl">
        <CountUp value={value} suffix={suffix} />
      </div>
      <div className="mt-3 text-xs font-medium leading-snug text-muted sm:text-sm">{label}</div>
    </div>
  );
}

function getNextLesson(completedLessons: number[]): number {
  if (completedLessons.length === 0) return lessons[0].id;
  const next = lessons.find((lesson) => !completedLessons.includes(lesson.id));
  return (next || lessons[0]).id;
}

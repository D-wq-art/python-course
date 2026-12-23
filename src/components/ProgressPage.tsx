import { useRef, useState, type ChangeEvent, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  Check,
  ChevronRight,
  Download,
  ListChecks,
  Lock,
  Printer,
  RotateCcw,
  Upload,
} from 'lucide-react';
import { getLessonNumber, lessons, modules } from '../data/lessons';
import { plural } from '../lib/plural';
import { pad2 } from '../lib/format';
import {
  exportProgress,
  parseProgressImport,
  quizId,
  type MistakeEntry,
  type ProgressSnapshot,
} from '../lib/progress';
import { usePageTitle } from '../lib/usePageTitle';
import { CountUp, ProgressRing, Reveal } from './ui';

interface ProgressPageProps {
  completedLessons: number[];
  completedTasks: string[];
  completedQuizzes: string[];
  mistakes: MistakeEntry[];
  certificateName: string;
  onReset: () => void;
  onImport: (snapshot: ProgressSnapshot) => void;
  onCertificateNameChange: (name: string) => void;
}

type TransferStatus = { type: 'ok' | 'error'; message: string } | null;

export default function ProgressPage({
  completedLessons,
  completedTasks,
  completedQuizzes,
  mistakes,
  certificateName,
  onReset,
  onImport,
  onCertificateNameChange,
}: ProgressPageProps) {
  usePageTitle('Мой прогресс');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [transferStatus, setTransferStatus] = useState<TransferStatus>(null);

  const totalLessons = lessons.length;
  const completedCount = completedLessons.length;
  const progress = Math.round((completedCount / totalLessons) * 100);
  const totalTasks = lessons.reduce((total, lesson) => total + lesson.tasks.length, 0);
  const solvedTasks = completedTasks.length;
  const taskProgress = totalTasks > 0 ? Math.round((solvedTasks / totalTasks) * 100) : 0;
  const totalQuizzes = lessons.reduce((total, lesson) => total + lesson.quizzes.length, 0);
  const quizProgress = Math.round((completedQuizzes.length / totalQuizzes) * 100);
  const nextLesson = getNextLesson(completedLessons);
  const hasCertificate = completedCount >= totalLessons;
  const remainingLessons = Math.max(0, totalLessons - completedCount);
  const displayName = certificateName.trim() || 'Ваше имя';
  const certificateDate = new Date().toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });

  const getMotivation = () => {
    if (progress === 0) return 'Начните свой путь в программировании';
    if (progress < 25) return 'Отличное начало. Продолжайте учиться';
    if (progress < 50) return 'Вы набираете обороты. Так держать';
    if (progress < 75) return 'Вы уже знаете очень много. Не останавливайтесь';
    if (progress < 100) return 'Почти у цели. Вы молодец';
    return 'Поздравляем, вы прошли весь курс';
  };

  const motivation = getMotivation();

  const downloadBackup = () => {
    const text = exportProgress({
      lessons: completedLessons,
      tasks: completedTasks,
      quizzes: completedQuizzes,
      mistakes,
      certificateName,
    });
    const blob = new Blob([text], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'py-genesis-progress.json';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setTransferStatus({ type: 'ok', message: 'Резервная копия сохранена в файл py-genesis-progress.json.' });
  };

  const importBackup = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const snapshot = parseProgressImport(text);
      const hasExisting = completedLessons.length || completedTasks.length || completedQuizzes.length || mistakes.length || certificateName;
      if (
        hasExisting &&
        !confirm('Заменить текущие результаты уроков, заданий и тестов, ошибки и имя для сертификата данными из файла?')
      ) {
        return;
      }
      onImport(snapshot);
      setTransferStatus({
        type: 'ok',
        message: `Прогресс загружен: ${snapshot.lessons.length} ${plural(
          snapshot.lessons.length,
          'урок',
          'урока',
          'уроков',
        )}, ${snapshot.tasks.length} ${plural(snapshot.tasks.length, 'задание', 'задания', 'заданий')}, верных ответов: ${snapshot.quizzes.length}, ${
          snapshot.mistakes.length
        } ${plural(snapshot.mistakes.length, 'ошибка', 'ошибки', 'ошибок')}.`,
      });
    } catch (error) {
      setTransferStatus({
        type: 'error',
        message: error instanceof Error ? error.message : 'Не удалось прочитать файл.',
      });
    } finally {
      event.target.value = '';
    }
  };

  const printCertificate = () => {
    const root = document.body;
    root.classList.add('printing-certificate');
    const cleanup = () => {
      root.classList.remove('printing-certificate');
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    window.print();
    window.setTimeout(cleanup, 1000);
  };
  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <div className="enter-up mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-medium tracking-[-0.02em] text-ink sm:text-4xl">
            Ваш прогресс
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Данные хранятся локально в браузере (localStorage) — ничего не отправляется на сервер.
          </p>
        </div>
        <span className="hidden shrink-0 items-center gap-2 text-xs text-faint sm:inline-flex">
          <Lock className="h-4 w-4" />
          Хранится в браузере
        </span>
      </div>

      <Reveal className="mb-6">
        <div className="course-stats grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line lg:grid-cols-4">
          <Stat
            value={completedCount}
            label={plural(completedCount, 'урок пройден', 'урока пройдено', 'уроков пройдено')}
          />
          <Stat
            value={solvedTasks}
            label={plural(solvedTasks, 'задача решена', 'задачи решено', 'задач решено')}
          />
          <Stat value={completedQuizzes.length} label="верных ответов" />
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

            <div className="mt-6 grid gap-3 sm:grid-cols-3">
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
                  <span className="font-medium text-muted">Задания</span>
                  <span className="font-mono font-medium tabular-nums text-ink">
                    {solvedTasks} / {totalTasks}
                  </span>
                </div>
                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-panel-3">
                  <div className="progress-fill" style={{ '--value': taskProgress } as CSSProperties} />
                </div>
                <p className="mt-2 font-mono text-[11px] tabular-nums text-faint">{taskProgress}% практики</p>
              </div>
              <div className="rounded-xl border border-line bg-panel-2/60 p-4">
                <div className="flex items-baseline justify-between gap-3 text-xs">
                  <span className="font-medium text-muted">Тесты</span>
                  <span className="font-mono font-medium tabular-nums text-ink">{completedQuizzes.length} / {totalQuizzes}</span>
                </div>
                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-panel-3">
                  <div className="progress-fill" style={{ '--value': quizProgress } as CSSProperties} />
                </div>
                <p className="mt-2 font-mono text-[11px] tabular-nums text-faint">{quizProgress}% вопросов</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <section id="certificate" className="mb-8 scroll-mt-24">
        <div className="certificate-print-hide mb-4 flex items-end justify-between gap-3">
          <h2 className="font-display text-xl font-medium tracking-[-0.01em] text-ink sm:text-2xl">Сертификат</h2>
          <span className="font-mono text-[11px] tabular-nums text-faint">
            {hasCertificate ? 'доступен' : `осталось ${remainingLessons} ${plural(remainingLessons, 'урок', 'урока', 'уроков')}`}
          </span>
        </div>

        {hasCertificate ? (
          <Reveal>
            <div className="rounded-2xl border border-line bg-panel p-5 sm:p-6">
              <div className="certificate-print-hide flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                <div className="min-w-0 flex-1">
                  <label htmlFor="certificate-name" className="text-sm font-medium text-ink">
                    Имя на сертификате
                  </label>
                  <p className="mt-1 text-xs leading-relaxed text-muted">
                    Введите имя и фамилию — они появятся в сертификате. Данные никуда не отправляются.
                  </p>
                  <input
                    id="certificate-name"
                    type="text"
                    value={certificateName}
                    onChange={(event) => onCertificateNameChange(event.target.value)}
                    maxLength={80}
                    placeholder="Например, Анна Петрова"
                    className="mt-3 h-10 w-full max-w-md rounded-lg border border-line bg-panel-2 px-3 text-sm text-ink transition-colors placeholder:text-faint focus:border-line-strong"
                  />
                </div>
                <button type="button" onClick={printCertificate} className="btn btn-primary shrink-0 self-start lg:self-auto">
                  <Printer className="h-4 w-4" />
                  Печать / Сохранить PDF
                </button>
              </div>

              <div className="certificate-card relative mt-6 overflow-hidden rounded-2xl border-2 border-accent/60 bg-panel px-4 py-6 text-center sm:p-10">
                <div aria-hidden="true" className="certificate-deco pointer-events-none absolute inset-3 rounded-xl border border-dashed border-line-strong" />
                <div className="relative">
                  <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-accent">PY//GENESIS · Сертификат</p>
                  <h3 className="mt-4 font-display text-2xl font-medium tracking-[-0.02em] text-ink sm:text-3xl">
                    Сертификат о прохождении курса
                  </h3>
                  <p className="mt-3 text-sm text-muted">Настоящим подтверждается, что</p>
                  <p className="mt-2 break-words font-display text-3xl font-semibold tracking-[-0.02em] text-ink sm:text-4xl">
                    {displayName}
                  </p>
                  <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-muted">
                    прошёл(ла) курс «Python с нуля до проектов»: {modules.length} модулей, {totalLessons} уроков, {totalTasks}{' '}
                    практических заданий с автопроверкой и {totalQuizzes} тестовых вопросов.
                  </p>
                  <div className="mt-6 flex flex-wrap justify-center gap-x-8 gap-y-2 font-mono text-[11px] text-faint">
                    <span>Дата: {certificateDate}</span>
                    <span>Уроков: {completedCount} / {totalLessons}</span>
                    <span>Заданий: {solvedTasks} / {totalTasks}</span>
                  </div>
                  <p className="mt-6 font-mono text-[11px] text-faint">PY//GENESIS · бесплатный интерактивный курс Python</p>
                </div>
              </div>
              <p className="certificate-print-hide mt-3 text-xs leading-relaxed text-faint">
                В диалоге печати выберите «Сохранить как PDF» (альбомная ориентация), чтобы получить файл сертификата.
              </p>
            </div>
          </Reveal>
        ) : (
          <Reveal>
            <div className="flex flex-col items-start gap-4 rounded-2xl border border-dashed border-line-strong bg-panel/60 p-5 sm:flex-row sm:items-center sm:p-6">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-line bg-panel-2 text-faint">
                <Award className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-ink">Сертификат о прохождении курса</p>
                <p className="mt-1 text-xs leading-relaxed text-muted">
                  Пройдите все {totalLessons} уроков — и здесь появится именной сертификат, который можно распечатать или
                  сохранить в PDF. Осталось {remainingLessons} {plural(remainingLessons, 'урок', 'урока', 'уроков')}.
                </p>
                <div className="mt-3 h-1.5 max-w-md overflow-hidden rounded-full bg-panel-3">
                  <div className="progress-fill" style={{ '--value': progress } as CSSProperties} />
                </div>
              </div>
              {completedCount < totalLessons && (
                <Link to={`/lesson/${nextLesson}`} className="btn btn-secondary btn-sm shrink-0 self-start sm:self-auto">
                  Продолжить
                  <ArrowRight className="h-4 w-4" />
                </Link>
              )}
            </div>
          </Reveal>
        )}
      </section>

      <section className="mb-8">
        <Reveal>
          <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-line bg-panel px-5 py-5 sm:flex-row sm:items-center sm:px-6">
            <div className="flex min-w-0 items-start gap-3.5">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-line bg-panel-2 text-accent">
                <ListChecks className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-medium text-ink">Работа над ошибками</p>
                <p className="mt-1 text-xs leading-relaxed text-muted">
                  {mistakes.length === 0
                    ? 'Список пуст: неверные ответы из тестов и игры будут собираться здесь.'
                    : `В списке ${mistakes.length} ${plural(mistakes.length, 'вопрос', 'вопроса', 'вопросов')} из тестов и игры. Перерешайте их или уберите, когда тема станет понятной.`}
                </p>
              </div>
            </div>
            <Link to="/mistakes" className="btn btn-secondary btn-sm shrink-0 self-start sm:self-auto">
              {mistakes.length > 0 ? 'Открыть тренажёр' : 'Открыть раздел'}
              <ChevronRight className="h-4 w-4" />
            </Link>
          </div>
        </Reveal>
      </section>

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
              const answered = lesson.quizzes.filter((quiz) => completedQuizzes.includes(quizId(lesson.id, quiz))).length;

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
                    <span className={`block text-sm font-medium sm:truncate ${isCompleted ? 'text-muted' : 'text-ink'}`}>
                      {lesson.title}
                    </span>
                    <span className="mt-1 flex flex-wrap gap-x-3 gap-y-1 font-mono text-xs tabular-nums text-faint">
                      <span className="hidden sm:inline">{lesson.module}</span>
                      {lesson.reference && <span>Справочник</span>}
                      {lesson.tasks.length > 0 && <span>Задания {solved}/{lesson.tasks.length}</span>}
                      {lesson.quizzes.length > 0 && <span>Тест {answered}/{lesson.quizzes.length}</span>}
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

      <section className="mb-8">
        <h2 className="mb-4 font-display text-xl font-medium tracking-[-0.01em] text-ink sm:text-2xl">
          Резервная копия прогресса
        </h2>
        <Reveal>
          <div className="rounded-2xl border border-line bg-panel p-5 sm:p-6">
            <div className="flex items-start gap-3 rounded-xl border border-warn/30 bg-warn/5 px-4 py-3 text-xs leading-relaxed text-muted sm:text-[13px]">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warn" aria-hidden="true" />
              <p>
                Прогресс хранится в localStorage этого браузера. Очистка данных сайта, режим инкогнито, смена браузера или
                устройства приведут к потере отметок. Скачайте резервную копию в JSON, чтобы перенести прогресс или
                восстановить его позже.
              </p>
            </div>

            <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
              <button type="button" onClick={downloadBackup} className="btn btn-secondary btn-sm">
                <Download className="h-4 w-4" />
                Скачать прогресс (JSON)
              </button>
              <button type="button" onClick={() => fileInputRef.current?.click()} className="btn btn-secondary btn-sm">
                <Upload className="h-4 w-4" />
                Загрузить из файла
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={importBackup}
                className="sr-only"
                aria-label="Файл резервной копии прогресса"
                tabIndex={-1}
              />
              <span className="text-xs text-faint">
                В копию входят результаты уроков, заданий и тестов, ошибки и имя для сертификата.
              </span>
            </div>

            {transferStatus && (
              <p
                role={transferStatus.type === 'error' ? 'alert' : 'status'}
                aria-live="polite"
                className={`feedback-in mt-4 rounded-xl border px-4 py-3 text-sm ${
                  transferStatus.type === 'ok'
                    ? 'border-success/35 text-success'
                    : 'border-danger/35 text-danger'
                }`}
              >
                {transferStatus.message}
              </p>
            )}
          </div>
        </Reveal>
      </section>

      {(completedCount > 0 || solvedTasks > 0 || completedQuizzes.length > 0 || mistakes.length > 0 || certificateName.length > 0) && (
        <Reveal>
          <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-line px-4 py-4 sm:flex-row sm:items-center sm:px-5">
            <div>
              <p className="text-sm font-medium text-ink">Начать курс заново?</p>
              <p className="mt-1 text-xs leading-relaxed text-muted">
                Сброс удалит результаты уроков, заданий и тестов, ошибки и имя для сертификата из этого браузера.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                if (confirm('Вы уверены, что хотите сбросить весь прогресс, ошибки и имя для сертификата?')) {
                  onReset();
                  setTransferStatus(null);
                }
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
    <div className="course-stat bg-panel p-4 sm:p-6">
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

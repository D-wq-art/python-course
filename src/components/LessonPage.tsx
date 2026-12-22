import { useEffect, type CSSProperties, type ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Code2,
  ListChecks,
  Terminal,
} from 'lucide-react';
import { getLessonById, lessons, referenceEntries } from '../data/lessons';
import { pad2 } from '../lib/format';
import { plural } from '../lib/plural';
import type { MistakeEntry } from '../lib/progress';
import { usePageTitle } from '../lib/usePageTitle';
import CodeBlock from './CodeBlock';
import FormattedContent from './FormattedContent';
import PracticePanel from './PracticePanel';
import QuizSection from './QuizSection';
import { Reveal } from './ui';

interface LessonPageProps {
  completedLessons: number[];
  completedTasks: string[];
  markLessonComplete: (id: number) => void;
  markTaskSolved: (taskId: string) => void;
  onMistake: (mistake: MistakeEntry) => void;
  onResolved: (mistakeId: string) => void;
}

export default function LessonPage({
  completedLessons,
  completedTasks,
  markLessonComplete,
  markTaskSolved,
  onMistake,
  onResolved,
}: LessonPageProps) {
  const { id } = useParams<{ id: string }>();
  const lessonId = parseInt(id || '1', 10);
  const lesson = getLessonById(lessonId);
  usePageTitle(lesson ? lesson.title : 'Урок не найден');

  useEffect(() => {
    if (!lesson) return;
    if (lesson.tasks.length === 0) return;
    if (lesson.tasks.every((task) => completedTasks.includes(task.id))) {
      markLessonComplete(lesson.id);
    }
  }, [lesson, completedTasks, markLessonComplete]);

  if (!lesson) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center sm:px-6">
        <div className="rounded-2xl border border-line bg-panel p-8 sm:p-10">
          <p className="font-mono text-xs text-faint">Ошибка 404</p>
          <h2 className="mt-3 font-display text-3xl font-medium tracking-[-0.02em] text-ink">Урок не найден</h2>
          <p className="mt-2 text-sm text-muted">Возможно, ссылка устарела или в номере урока опечатка.</p>
          <Link to="/" className="btn btn-primary mt-6">
            <ArrowLeft className="h-4 w-4" />
            Вернуться на главную
          </Link>
        </div>
      </div>
    );
  }

  const currentLessonIndex = lessons.findIndex((item) => item.id === lessonId);
  const prevLesson = currentLessonIndex > 0 ? lessons[currentLessonIndex - 1] : null;
  const nextLesson = currentLessonIndex < lessons.length - 1 ? lessons[currentLessonIndex + 1] : null;
  const isCompleted = completedLessons.includes(lessonId);
  const solvedCount = lesson.tasks.filter((task) => completedTasks.includes(task.id)).length;
  const module = lesson.module;

  const sections: { id: string; label: string }[] = [];
  if (lesson.content) sections.push({ id: 'theory', label: 'Теория' });
  if (lesson.reference) sections.push({ id: 'reference', label: 'Справочник' });
  if (lesson.codeExamples.length > 0) sections.push({ id: 'examples', label: 'Примеры кода' });
  if (lesson.tasks.length > 0) sections.push({ id: 'practice', label: 'Практика' });
  if (lesson.quizzes.length > 0) sections.push({ id: 'quiz', label: 'Проверь себя' });

  const sectionNo = (sectionId: string) => pad2(sections.findIndex((section) => section.id === sectionId) + 1);
  const tasksPercent = lesson.tasks.length > 0 ? Math.round((solvedCount / lesson.tasks.length) * 100) : 0;

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <div className="reading-progress" aria-hidden="true">
        <span />
      </div>
      <div className="enter-up mb-4 flex items-center justify-between gap-3">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm font-medium text-muted transition-colors hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" />
          К программе курса
        </Link>
        <span className="font-mono text-[11px] tabular-nums text-faint">
          Урок {pad2(currentLessonIndex + 1)} / {lessons.length}
        </span>
      </div>

      <header
        className="enter-up panel-wash mb-6 overflow-hidden rounded-2xl border border-line bg-panel"
        style={{ '--enter-delay': '60ms' } as CSSProperties}
      >
        <div className="p-5 sm:p-8">
          <nav aria-label="Хлебные крошки" className="mb-6 flex items-center gap-2 overflow-hidden font-mono text-[11px] text-faint">
            <Link to="/" className="shrink-0 transition-colors hover:text-ink">
              Главная
            </Link>
            <span aria-hidden="true">/</span>
            <span className="truncate">Модуль {pad2(lesson.moduleId)}</span>
            <span aria-hidden="true">/</span>
            <span className="shrink-0 text-muted">Урок {pad2(currentLessonIndex + 1)}</span>
          </nav>

          <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="font-mono text-[11px] text-faint">
              Модуль {lesson.moduleId} · {module}
            </span>
            {lesson.reference && (
              <span className="inline-flex items-center rounded-md border border-line bg-panel-2 px-2 py-0.5 font-mono text-[10px] text-muted">
                справочник
              </span>
            )}
            {isCompleted && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-success">
                <CheckCircle2 className="h-4 w-4" />
                Пройден
              </span>
            )}
          </div>
          <h1 className="font-display text-3xl font-medium leading-[1.08] tracking-[-0.025em] text-ink sm:text-4xl lg:text-[2.5rem]">
            {lesson.title}
          </h1>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-muted sm:text-lg">{lesson.description}</p>

          {(lesson.tasks.length > 0 || lesson.quizzes.length > 0 || lesson.codeExamples.length > 0) && (
            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2.5 border-t border-line pt-5 text-xs text-muted">
              {lesson.tasks.length > 0 && (
                <span className="inline-flex items-center gap-2">
                  <Terminal className="h-4 w-4 text-faint" />
                  Практика:{' '}
                  <span className="font-mono font-medium tabular-nums text-ink">
                    {solvedCount} / {lesson.tasks.length}
                  </span>
                </span>
              )}
              {lesson.quizzes.length > 0 && (
                <span className="inline-flex items-center gap-2">
                  <ListChecks className="h-4 w-4 text-faint" />
                  Тестов:{' '}
                  <span className="font-mono font-medium tabular-nums text-ink">{lesson.quizzes.length}</span>
                </span>
              )}
              {lesson.codeExamples.length > 0 && (
                <span className="inline-flex items-center gap-2">
                  <Code2 className="h-4 w-4 text-faint" />
                  Примеров:{' '}
                  <span className="font-mono font-medium tabular-nums text-ink">{lesson.codeExamples.length}</span>
                </span>
              )}
            </div>
          )}
        </div>
      </header>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_240px] xl:items-start">
        <div className="min-w-0 space-y-8">
          {lesson.content && (
            <Reveal>
              <section id="theory" className="scroll-mt-24">
                <SectionHeader number={sectionNo('theory')} title="Теория" hint="конспект урока" />
                <div className="rounded-2xl border border-line bg-panel p-5 sm:p-7 lg:p-8">
                  <FormattedContent content={lesson.content} />
                </div>
              </section>
            </Reveal>
          )}

          {lesson.reference && (
            <Reveal>
            <section id="reference" className="scroll-mt-24">
              <SectionHeader
                number={sectionNo('reference')}
                title="Справочник"
                right={
                  <span className="font-mono text-[11px] tabular-nums text-faint">
                    {referenceEntries.length}{' '}
                    {plural(referenceEntries.length, 'запись', 'записи', 'записей')}
                  </span>
                }
              />
              <div className="space-y-2">
                {referenceEntries.map((entry, index) => (
                  <details
                    key={entry.name}
                    className="group overflow-hidden rounded-xl border border-line bg-panel transition-colors open:border-line-strong"
                  >
                    <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3.5 transition-colors hover:bg-panel-2/60 sm:px-5">
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-line bg-panel-2 font-mono text-[11px] font-medium tabular-nums text-muted">
                        {pad2(index + 1)}
                      </span>
                      <span className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-3 gap-y-1">
                        <code className="font-mono text-sm font-medium text-ink">{entry.name}</code>
                        <span className="text-sm text-muted">{entry.description}</span>
                      </span>
                      <span className="hidden shrink-0 font-mono text-[11px] text-faint lg:inline">
                        {entry.signature}
                      </span>
                      <ChevronDown
                        className="h-4 w-4 shrink-0 text-faint transition-transform duration-200 group-open:rotate-180"
                        aria-hidden="true"
                      />
                    </summary>
                    <div className="border-t border-line bg-panel-2/40 px-4 pb-4 pt-3.5 sm:px-5">
                      <pre className="overflow-x-auto rounded-xl border border-code-line bg-code p-4 font-mono text-[13px] leading-6 text-[#e2ece6]">
                        <code>{entry.code}</code>
                      </pre>
                      <p className="mt-2.5 text-xs text-muted">
                        Результат:{' '}
                        <span className="whitespace-pre-wrap font-mono text-ink">{entry.output}</span>
                      </p>
                    </div>
                  </details>
                ))}
              </div>
            </section>
            </Reveal>
          )}

          {lesson.codeExamples.length > 0 && (
            <Reveal>
              <section id="examples" className="scroll-mt-24">
                <SectionHeader
                  number={sectionNo('examples')}
                  title="Примеры кода"
                  hint="нажмите «Запустить», чтобы выполнить"
                />
                <div className="space-y-4">
                  {lesson.codeExamples.map((example, index) => (
                    <CodeBlock
                      key={`${lesson.id}-${index}`}
                      code={example.code}
                      title={example.title}
                      explanation={example.explanation}
                      output={example.output}
                    />
                  ))}
                </div>
              </section>
            </Reveal>
          )}

          {lesson.tasks.length > 0 && (
            <Reveal>
              <section id="practice" className="scroll-mt-24">
                <SectionHeader
                  number={sectionNo('practice')}
                  title="Практика в браузере"
                  right={
                    <span className="font-mono text-[11px] tabular-nums text-faint">
                      {solvedCount} из {lesson.tasks.length} решено
                    </span>
                  }
                />
                <PracticePanel lesson={lesson} completedTasks={completedTasks} onTaskSolved={markTaskSolved} />
              </section>
            </Reveal>
          )}

          {lesson.quizzes.length > 0 && (
            <Reveal>
              <section id="quiz" className="scroll-mt-24">
                <SectionHeader
                  number={sectionNo('quiz')}
                  title="Проверь себя"
                  hint={`${lesson.quizzes.length} ${plural(lesson.quizzes.length, 'вопрос', 'вопроса', 'вопросов')}`}
                />
                <QuizSection quizzes={lesson.quizzes} lessonId={lesson.id} onMistake={onMistake} onResolved={onResolved} />
              </section>
            </Reveal>
          )}

          <Reveal>
          <section className="rounded-2xl border border-line bg-panel p-5 sm:p-6">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                {!isCompleted ? (
                  <button
                    type="button"
                    onClick={() => markLessonComplete(lessonId)}
                    className="btn btn-primary w-full sm:w-auto"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Отметить урок пройденным
                  </button>
                ) : (
                  <div className="pop-in inline-flex items-center gap-2 text-sm font-medium text-success">
                    <CheckCircle2 className="h-4 w-4" />
                    Урок пройден
                  </div>
                )}
              </div>
              <p className="text-xs leading-relaxed text-faint lg:max-w-xs lg:text-right">
                Пройденные уроки и решённые задания сохраняются локально в вашем браузере.
              </p>
            </div>

            {(prevLesson || nextLesson) && (
              <div className="mt-5 grid gap-3 border-t border-line pt-5 sm:grid-cols-2">
                {prevLesson ? (
                  <Link
                    to={`/lesson/${prevLesson.id}`}
                    className="group flex items-center gap-3 rounded-xl border border-line bg-panel-2/50 p-3.5 transition-colors hover:border-line-strong hover:bg-panel-2"
                  >
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-line bg-panel text-muted transition-colors group-hover:text-ink">
                      <ArrowLeft className="h-4 w-4 transition-colors duration-200 group-hover:text-accent" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[11px] text-faint">Предыдущий урок</span>
                      <span className="mt-0.5 block truncate text-sm font-medium text-ink" title={prevLesson.title}>
                        {prevLesson.title}
                      </span>
                    </span>
                  </Link>
                ) : (
                  <div className="hidden sm:block" />
                )}

                {nextLesson && (
                  <Link
                    to={`/lesson/${nextLesson.id}`}
                    className={`group flex items-center gap-3 rounded-xl border border-line bg-panel-2/50 p-3.5 text-right transition-colors hover:border-line-strong hover:bg-panel-2 sm:justify-end ${
                      !prevLesson ? 'sm:col-start-2' : ''
                    }`}
                  >
                    <span className="min-w-0 sm:order-1">
                      <span className="block text-[11px] text-faint">Следующий урок</span>
                      <span className="mt-0.5 block truncate text-sm font-medium text-ink" title={nextLesson.title}>
                        {nextLesson.title}
                      </span>
                    </span>
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-line bg-panel text-muted transition-colors group-hover:text-ink sm:order-2">
                      <ArrowRight className="h-4 w-4 transition-colors duration-200 group-hover:text-accent" />
                    </span>
                  </Link>
                )}
              </div>
            )}
          </section>
          </Reveal>
        </div>

        <aside className="hidden xl:block">
          <div className="sticky top-24 space-y-4">
            <nav
              aria-label="Разделы урока"
              className="rounded-xl border border-line bg-panel p-4"
            >
              <p className="text-xs font-medium text-muted">На этом уроке</p>
              <div className="mt-3 space-y-1">
                {sections.map((section, index) => (
                  <a
                    key={section.id}
                    href={`#${section.id}`}
                    onClick={(event) => {
                      event.preventDefault();
                      document.getElementById(section.id)?.scrollIntoView();
                    }}
                    className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-muted transition-colors hover:bg-panel-2 hover:text-ink"
                  >
                    <span className="font-mono text-[11px] tabular-nums text-faint">
                      {pad2(index + 1)}
                    </span>
                    {section.label}
                  </a>
                ))}
              </div>
            </nav>

            <div className="rounded-xl border border-line bg-panel p-4">
              <p className="text-xs font-medium text-muted">Статус урока</p>
              {isCompleted ? (
                <p className="pop-in mt-3 inline-flex items-center gap-2 text-sm font-medium text-success">
                  <CheckCircle2 className="h-4 w-4" />
                  Урок пройден
                </p>
              ) : (
                <p className="mt-3 text-sm font-medium text-ink">В процессе</p>
              )}
              {lesson.tasks.length > 0 && (
                <>
                  <div className="mt-3 flex items-center justify-between text-[11px] text-muted">
                    <span>Практика</span>
                    <span className="font-mono tabular-nums text-ink">
                      {solvedCount}/{lesson.tasks.length}
                    </span>
                  </div>
                  <div className="mt-2 h-1 overflow-hidden rounded-full bg-panel-3">
                    <div className="progress-fill" style={{ '--value': tasksPercent } as CSSProperties} />
                  </div>
                </>
              )}
              <p className="mt-3 text-xs leading-relaxed text-faint">
                Урок засчитывается автоматически, когда решены все задания, или отметьте его вручную внизу страницы.
              </p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

function SectionHeader({
  number,
  title,
  hint,
  right,
}: {
  number: string;
  title: string;
  hint?: string;
  right?: ReactNode;
}) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
      <div className="flex items-baseline gap-3">
        <span className="font-mono text-[11px] tabular-nums text-accent">{number}</span>
        <h2 className="font-display text-xl font-medium tracking-[-0.01em] text-ink sm:text-2xl">{title}</h2>
      </div>
      {right ??
        (hint ? (
          <span className="font-mono text-[11px] text-faint">{hint}</span>
        ) : null)}
    </div>
  );
}

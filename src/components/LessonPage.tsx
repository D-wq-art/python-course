import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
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
import { quizId, type MistakeEntry } from '../lib/progress';
import { usePageTitle } from '../lib/usePageTitle';
import CodeBlock from './CodeBlock';
import FormattedContent from './FormattedContent';
import PracticePanel from './PracticePanel';
import QuizSection from './QuizSection';
import { Reveal } from './ui';

interface LessonPageProps {
  completedLessons: number[];
  completedTasks: string[];
  completedQuizzes: string[];
  onReferenceRead: (id: number) => void;
  markTaskSolved: (taskId: string) => void;
  onMistake: (mistake: MistakeEntry) => void;
  onQuizSolved: (id: string) => void;
}

export default function LessonPage({
  completedLessons,
  completedTasks,
  completedQuizzes,
  onReferenceRead,
  markTaskSolved,
  onMistake,
  onQuizSolved,
}: LessonPageProps) {
  const { id } = useParams<{ id: string }>();
  const lessonId = parseInt(id || '1', 10);
  const lesson = getLessonById(lessonId);
  const referenceEnd = useRef<HTMLDivElement>(null);
  const isCompleted = completedLessons.includes(lessonId);
  usePageTitle(lesson ? lesson.title : 'Урок не найден');

  useEffect(() => {
    if (!lesson?.reference || lesson.tasks.length || lesson.quizzes.length || isCompleted) return;
    const end = referenceEnd.current;
    if (!end) return;
    const checkEnd = () => {
      if (end.getBoundingClientRect().bottom <= window.innerHeight - 72) onReferenceRead(lesson.id);
    };
    const frame = requestAnimationFrame(checkEnd);
    window.addEventListener('scroll', checkEnd, { passive: true });
    window.addEventListener('resize', checkEnd);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', checkEnd);
      window.removeEventListener('resize', checkEnd);
    };
  }, [lesson, isCompleted, onReferenceRead]);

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
  const solvedCount = lesson.tasks.filter((task) => completedTasks.includes(task.id)).length;
  const answeredCount = lesson.quizzes.filter((quiz) => completedQuizzes.includes(quizId(lesson.id, quiz))).length;
  const tasksLeft = lesson.tasks.length - solvedCount;
  const questionsLeft = lesson.quizzes.length - answeredCount;
  const remaining = [
    tasksLeft && `${tasksLeft} ${plural(tasksLeft, 'задание', 'задания', 'заданий')}`,
    questionsLeft && `${questionsLeft} ${plural(questionsLeft, 'вопрос', 'вопроса', 'вопросов')}`,
  ].filter(Boolean).join(' и ');
  const status = isCompleted ? 'Урок пройден' : remaining ? `До зачёта: ${remaining}` : 'Просмотрите справочник до конца';
  const module = lesson.module;

  const sections: { id: string; label: string }[] = [];
  if (lesson.content) sections.push({ id: 'theory', label: 'Теория' });
  if (lesson.reference) sections.push({ id: 'reference', label: 'Справочник' });
  if (lesson.codeExamples.length > 0) sections.push({ id: 'examples', label: 'Примеры' });
  if (lesson.tasks.length > 0) sections.push({ id: 'practice', label: 'Практика' });
  if (lesson.quizzes.length > 0) sections.push({ id: 'quiz', label: 'Тест' });

  const sectionNo = (sectionId: string) => pad2(sections.findIndex((section) => section.id === sectionId) + 1);
  const total = lesson.tasks.length + lesson.quizzes.length;
  const percent = isCompleted ? 100 : total ? Math.round(((solvedCount + answeredCount) / total) * 100) : 0;

  return (
    <div className="mx-auto max-w-6xl px-4 pb-6 pt-3 sm:px-6 sm:py-8 lg:px-8">
      <div className="reading-progress" aria-hidden="true">
        <span />
      </div>
      <div className="enter-up mb-4 flex items-center justify-between gap-3">
        <Link
          to="/#modules"
          className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-muted transition-colors hover:text-ink sm:min-h-0"
        >
          <ArrowLeft className="h-4 w-4" />
          К программе курса
        </Link>
        <span className="font-mono text-[11px] tabular-nums text-faint">
          Урок {pad2(currentLessonIndex + 1)} / {lessons.length}
        </span>
      </div>

      <header
        className="enter-up panel-wash mb-4 overflow-hidden rounded-2xl border border-line bg-panel sm:mb-6"
        style={{ '--enter-delay': '60ms' } as CSSProperties}
      >
        <div className="p-4 sm:p-8">
          <nav aria-label="Хлебные крошки" className="mb-6 hidden items-center gap-2 overflow-hidden font-mono text-[11px] text-faint sm:flex">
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
          <h1 className="font-display text-[1.75rem] font-medium leading-[1.12] tracking-[-0.025em] text-ink sm:text-4xl lg:text-[2.5rem]">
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
                  Тест:{' '}
                  <span className="font-mono font-medium tabular-nums text-ink">{answeredCount} / {lesson.quizzes.length}</span>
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
        <aside className="min-w-0 xl:sticky xl:top-24 xl:col-start-2 xl:row-start-1 xl:space-y-4">
          <LessonNavigation sections={sections} />
          <div className="hidden rounded-xl border border-line bg-panel p-4 xl:block">
            <p className="text-xs font-medium text-muted">Статус урока</p>
            <p className={`mt-2 text-sm font-medium ${isCompleted ? 'text-success' : 'text-ink'}`}>{status}</p>
            <div className="mt-3 h-1 overflow-hidden rounded-full bg-panel-3">
              <div className="progress-fill" style={{ '--value': percent } as CSSProperties} />
            </div>
          </div>
        </aside>
        <div className="min-w-0 space-y-8">
          {lesson.content && (
            <Reveal>
              <section id="theory" className="scroll-mt-24">
                <SectionHeader number={sectionNo('theory')} title="Теория" hint="конспект урока" />
                <div className="rounded-2xl border border-line bg-panel p-4 sm:p-7 lg:p-8">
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
              <div ref={referenceEnd} />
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
                <PracticePanel key={lesson.id} lesson={lesson} completedTasks={completedTasks} onTaskSolved={markTaskSolved} />
                {!tasksLeft && (
                  <p role="status" className="mt-3 text-sm font-medium text-success">
                    {isCompleted ? 'Урок пройден' : 'Практика пройдена. Завершите тест ниже.'}
                  </p>
                )}
              </section>
            </Reveal>
          )}

          {lesson.quizzes.length > 0 && (
            <Reveal>
              <section id="quiz" className="scroll-mt-24">
                <SectionHeader
                  number={sectionNo('quiz')}
                  title="Проверь себя"
                  hint={`Верно: ${answeredCount} из ${lesson.quizzes.length}`}
                />
                <QuizSection
                  key={lesson.id}
                  quizzes={lesson.quizzes}
                  lessonId={lesson.id}
                  onMistake={onMistake}
                  completedQuizzes={completedQuizzes}
                  onQuizSolved={onQuizSolved}
                />
              </section>
            </Reveal>
          )}

          <Reveal>
          <section className="rounded-2xl border border-line bg-panel p-4 sm:p-6">
            <div className="flex flex-col gap-3 border-b border-line pb-5 sm:flex-row sm:items-center sm:justify-between">
              <div role="status" className={`inline-flex items-center gap-2 text-sm font-medium ${isCompleted ? 'pop-in text-success' : 'text-ink'}`}>
                {isCompleted && <CheckCircle2 className="h-4 w-4" />}
                {status}
              </div>
              {!isCompleted && tasksLeft > 0 ? (
                <button type="button" className="btn btn-secondary" onClick={() => goToSection('practice')}>
                  К заданиям
                </button>
              ) : (
                <p className="text-xs leading-relaxed text-faint sm:max-w-xs sm:text-right">
                  Прогресс сохраняется автоматически в браузере.
                </p>
              )}
            </div>

            {(prevLesson || nextLesson) && (
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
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
                      <span className="mt-0.5 block text-sm font-medium text-ink sm:truncate" title={prevLesson.title}>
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
                    className={`group flex items-center justify-between gap-3 rounded-xl border border-line bg-panel-2/50 p-3.5 transition-colors hover:border-line-strong hover:bg-panel-2 sm:justify-end sm:text-right ${
                      !prevLesson ? 'sm:col-start-2' : ''
                    }`}
                  >
                    <span className="min-w-0 sm:order-1">
                      <span className="block text-[11px] text-faint">Следующий урок</span>
                      <span className="mt-0.5 block text-sm font-medium text-ink sm:truncate" title={nextLesson.title}>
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

      </div>
    </div>
  );
}

function goToSection(id: string) {
  const target = document.getElementById(id);
  target?.querySelector('h2')?.focus({ preventScroll: true });
  target?.scrollIntoView();
}

function LessonNavigation({ sections }: { sections: { id: string; label: string }[] }) {
  return (
    <nav aria-label="Разделы урока" className="xl:rounded-xl xl:border xl:border-line xl:bg-panel xl:p-4">
      <p className="mb-3 hidden text-xs font-medium text-muted xl:block">На этом уроке</p>
      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap xl:flex-col xl:gap-1">
        {sections.map((section, index) => (
          <a
            key={section.id}
            href={`#${section.id}`}
            onClick={(event) => {
              event.preventDefault();
              goToSection(section.id);
            }}
            className="flex min-h-11 items-center gap-2 rounded-lg bg-panel-2 px-2.5 py-2 text-sm text-ink transition-colors hover:bg-panel-3 xl:min-h-0 xl:bg-transparent xl:text-muted xl:hover:text-ink"
          >
            <span className="font-mono text-[11px] tabular-nums text-accent" aria-hidden="true">{pad2(index + 1)}</span>
            {section.label}
          </a>
        ))}
      </div>
    </nav>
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
        <h2 tabIndex={-1} className="font-display text-xl font-medium tracking-[-0.01em] text-ink sm:text-2xl">{title}</h2>
      </div>
      {right ??
        (hint ? (
          <span className="font-mono text-[11px] text-faint">{hint}</span>
        ) : null)}
    </div>
  );
}

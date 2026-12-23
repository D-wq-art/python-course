import { useMemo, useState, type CSSProperties } from 'react';
import {
  Check,
  CheckCheck,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Eye,
  EyeOff,
  Lightbulb,
  ListChecks,
  Loader2,
  Play,
  RotateCcw,
  Target,
  Terminal,
  X,
  XCircle,
} from 'lucide-react';
import type { Lesson, LessonTask } from '../data/lessons';
import { checkPython, explainError, runPython, type CheckResult, type RunResult } from '../lib/pythonRunner';
import { pyodideStageLabel, usePyodideStage } from '../lib/usePyodideStage';
import CodeEditor from './CodeEditor';
import FormattedContent from './FormattedContent';
import { useFeedbackScroll } from './ui';

interface PracticePanelProps {
  lesson: Lesson;
  completedTasks: string[];
  onTaskSolved: (taskId: string) => void;
}

type PanelResult =
  | { type: 'run'; data: RunResult }
  | { type: 'check'; data: CheckResult }
  | { type: 'guided'; data: RunResult; failures: string[] }
  | { type: 'crash'; message: string };

export default function PracticePanel({ lesson, completedTasks, onTaskSolved }: PracticePanelProps) {
  const nextTask = lesson.tasks.find((task) => !completedTasks.includes(task.id));
  const [activeId, setActiveId] = useState<string>(() => nextTask?.id ?? lesson.tasks[0]?.id ?? '');
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [inputs, setInputs] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<PanelResult | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [showSolution, setShowSolution] = useState(false);
  const [solutionUnlocked, setSolutionUnlocked] = useState(false);
  const [showInput, setShowInput] = useState(false);
  const pythonStage = usePyodideStage();
  const feedbackRef = useFeedbackScroll(result !== null);

  const activeTask = useMemo(
    () => lesson.tasks.find((task) => task.id === activeId) || lesson.tasks[0],
    [activeId, lesson.tasks],
  );

  const code = activeTask ? drafts[activeTask.id] ?? activeTask.starter : '';
  const stdin = activeTask ? inputs[activeTask.id] ?? activeTask.input : '';
  const solved = activeTask ? completedTasks.includes(activeTask.id) : false;
  const hasTests = Boolean(activeTask && (activeTask.tests.length > 0 || activeTask.syntax.length > 0));
  const hasGuidedChecks = Boolean(
    activeTask && !hasTests && activeTask.checks && (activeTask.checks.contains.length > 0 || activeTask.checks.notContains.length > 0),
  );

  const setCode = (value: string) => {
    if (!activeTask) return;
    setDrafts((previous) => ({ ...previous, [activeTask.id]: value }));
  };

  const setInput = (value: string) => {
    if (!activeTask) return;
    setInputs((previous) => ({ ...previous, [activeTask.id]: value }));
  };

  const switchTask = (task: LessonTask) => {
    setActiveId(task.id);
    setResult(null);
    setShowHint(false);
    setShowSolution(false);
    setSolutionUnlocked(false);
    setShowInput(false);
  };

  const explain = (run: RunResult) => {
    const friendly = explainError(run.err);
    if (!friendly) return null;
    return (
      <div className="rounded-xl border border-danger/35 p-4 text-sm">
        <p className="flex items-center gap-2 font-medium text-danger">
          <XCircle className="h-4 w-4 shrink-0" />
          {friendly.type}
          {friendly.line ? ` · строка ${friendly.line}` : ''}
        </p>
        <p className="mt-1.5 leading-relaxed text-muted">{friendly.hint}</p>
        {friendly.message && (
          <p className="mt-2.5 break-words rounded-lg border border-code-line bg-code px-3 py-2 font-mono text-[11px] leading-relaxed text-[#f0c9c9]">
            Python: {friendly.message}
          </p>
        )}
      </div>
    );
  };

  const handleRun = async () => {
    if (!activeTask || busy) return;
    setBusy(true);
    setResult(null);
    try {
      const data = await runPython(code, stdin);
      setResult({ type: 'run', data });
      if (data.status !== 'ok') setSolutionUnlocked(true);
    } catch (error) {
      setResult({ type: 'crash', message: error instanceof Error ? error.message : 'Не удалось запустить Python' });
      setSolutionUnlocked(true);
    } finally {
      setBusy(false);
    }
  };

  const handleCheck = async () => {
    if (!activeTask || busy) return;
    if (!hasTests && !hasGuidedChecks) {
      await handleRun();
      return;
    }
    setBusy(true);
    setResult(null);
    try {
      if (hasTests) {
        const data = await checkPython(code, activeTask.tests, activeTask.syntax);
        setResult({ type: 'check', data });
        if (data.kind === 'check' && data.allOk) {
          onTaskSolved(activeTask.id);
        } else {
          setSolutionUnlocked(true);
        }
      } else {
        const data = await runPython(code, stdin);
        const failures: string[] = [];
        if (data.status === 'error') {
          failures.push('Программа завершилась с ошибкой.');
        } else if (data.status === 'timeout') {
          failures.push('Программа работала слишком долго — проверьте условие цикла.');
        } else {
          for (const fragment of activeTask.checks?.contains || []) {
            if (!data.out.includes(fragment)) failures.push(`В выводе нет: «${fragment}»`);
          }
          for (const fragment of activeTask.checks?.notContains || []) {
            if (data.out.includes(fragment)) failures.push(`В выводе не должно быть: «${fragment}»`);
          }
        }
        setResult({ type: 'guided', data, failures });
        if (failures.length === 0) onTaskSolved(activeTask.id);
        else setSolutionUnlocked(true);
      }
    } catch (error) {
      setResult({ type: 'crash', message: error instanceof Error ? error.message : 'Не удалось запустить Python' });
      setSolutionUnlocked(true);
    } finally {
      setBusy(false);
    }
  };

  if (!activeTask) {
    return (
      <div className="rounded-2xl border border-line bg-panel p-6 text-sm text-muted">
        В этом уроке нет практических заданий — закрепите материал тестом ниже.
      </div>
    );
  }

  const activeIndex = lesson.tasks.findIndex((task) => task.id === activeTask.id);

  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-panel">
      <div className="border-b border-line bg-panel-2/60 p-3 sm:px-4 sm:py-3">
        <label className="block sm:hidden">
          <span className="mb-1.5 block text-xs font-medium text-muted">Выбрать задание</span>
          <span className="relative block">
            <select
              value={activeTask.id}
              disabled={busy}
              onChange={(event) => {
                const task = lesson.tasks.find((item) => item.id === event.target.value);
                if (task) switchTask(task);
              }}
              className="h-11 w-full appearance-none truncate rounded-lg border border-line bg-panel pl-3 pr-10 text-base text-ink disabled:opacity-60"
            >
              {lesson.tasks.map((task, index) => (
                <option key={task.id} value={task.id}>{index + 1}. {task.title}{completedTasks.includes(task.id) ? ' ✓' : ''}</option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
          </span>
        </label>
        <div className="hidden items-center gap-2 sm:flex">
          <span className="hidden shrink-0 items-center gap-2 pr-2 text-xs font-medium text-muted md:inline-flex">
            <Terminal className="h-4 w-4 text-faint" />
            Задания
          </span>
          <div className="no-scrollbar flex min-w-0 flex-1 gap-2 overflow-x-auto sm:flex-wrap sm:overflow-visible">
            {lesson.tasks.map((task, index) => {
              const done = completedTasks.includes(task.id);
              const current = task.id === activeTask.id;
              return (
                <button
                  key={task.id}
                  type="button"
                  disabled={busy}
                  aria-pressed={current}
                  onClick={() => switchTask(task)}
                  className={`inline-flex h-9 shrink-0 items-center gap-2 rounded-lg border px-3 text-xs font-medium transition-colors ${
                    current
                      ? 'border-line-strong bg-panel-2 text-ink'
                      : 'border-line bg-panel text-muted hover:border-line-strong hover:text-ink'
                  }`}
                >
                  <span
                    className={`grid h-5 w-5 shrink-0 place-items-center rounded-md font-mono text-[11px] font-medium tabular-nums ${
                      done
                        ? 'bg-panel-3 text-ink'
                        : current
                          ? 'bg-panel-3 text-ink'
                          : 'bg-panel-2 text-faint'
                    }`}
                  >
                    {done ? <Check className="h-3 w-3" /> : index + 1}
                  </span>
                  <span className="max-w-[170px] truncate">{task.title}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div key={activeTask.id} className="question-enter p-3 sm:p-6">
        <div className="min-w-0">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <span className="font-mono text-[11px] tabular-nums text-faint">
              Задание {activeIndex + 1} / {lesson.tasks.length}
            </span>
            {solved && (
              <span className="pop-in inline-flex items-center gap-1.5 text-[11px] font-medium text-success">
                <CheckCircle2 className="h-4 w-4" />
                решено
              </span>
            )}
          </div>
          <h3 className="font-display text-xl font-medium tracking-[-0.01em] text-ink sm:text-2xl">
            {activeTask.title}
          </h3>
          <div className="mt-2 max-w-3xl text-sm text-muted">
            <FormattedContent content={activeTask.instruction} compact />
          </div>
        </div>

        {activeTask.checks?.contains && activeTask.checks.contains.length > 0 && activeTask.tests.length === 0 && (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-line bg-panel-2/70 px-3.5 py-2.5 text-xs leading-relaxed text-muted">
            <Target className="mt-0.5 h-4 w-4 shrink-0 text-faint" />
            <span>
              Проверка: в выводе должны быть фразы{' '}
              {activeTask.checks.contains.map((item) => `«${item}»`).join(', ')}.
            </span>
          </div>
        )}

        <div className="mt-4">
          <CodeEditor
            value={code}
            onChange={setCode}
            onRun={handleCheck}
            title={`${activeTask.id}.py`}
            ariaLabel={`Код для задания ${activeTask.title}`}
          />
        </div>

        {activeTask.input && (
          <div className="mt-3">
            <button
              type="button"
              onClick={() => setShowInput((value) => !value)}
              aria-expanded={showInput}
              className="inline-flex min-h-11 items-center gap-1.5 text-xs text-muted transition-colors hover:text-ink sm:min-h-0 sm:font-mono sm:text-[11px]"
            >
              <ChevronRight
                className={`h-4 w-4 transition-transform ${showInput ? 'rotate-90' : ''}`}
                aria-hidden="true"
              />
              {showInput ? 'Скрыть входные данные' : 'Показать входные данные (stdin)'}
            </button>
            {showInput && (
              <div className="feedback-in mt-2 overflow-hidden rounded-xl border border-code-line bg-code transition-colors focus-within:border-[#c8f25c]/50">
                <div className="border-b border-code-line bg-code-2 px-4 py-2 font-mono text-[11px] text-[#8fa398]">
                  stdin
                </div>
                <textarea
                  value={stdin}
                  onChange={(event) => setInput(event.target.value)}
                  spellCheck={false}
                  rows={3}
                  aria-label="Входные данные для программы"
                  className="code-area block w-full resize-y bg-transparent px-3 py-3 font-mono text-base leading-relaxed text-[#e7f0ea] caret-[#c8f25c] outline-none sm:px-4 sm:text-[13px]"
                />
              </div>
            )}
          </div>
        )}

        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="practice-actions grid grid-cols-2 items-stretch gap-2 sm:flex sm:flex-wrap sm:items-center">
            <button type="button" onClick={handleRun} disabled={busy} className="btn btn-secondary">
              <Play className="h-4 w-4" />
              Запустить
            </button>
            {(hasTests || hasGuidedChecks) && (
              <button type="button" onClick={handleCheck} disabled={busy} className="btn btn-primary max-sm:col-span-2 max-sm:row-start-1">
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCheck className="h-4 w-4" />}
                {busy ? 'Проверяем…' : 'Проверить решение'}
              </button>
            )}
            <button
              type="button"
              onClick={() => setDrafts((previous) => ({ ...previous, [activeTask.id]: activeTask.starter }))}
              className="btn btn-ghost btn-sm max-sm:col-span-2 max-sm:row-start-3"
            >
              <RotateCcw className="h-4 w-4" />
              Сбросить код
            </button>
            {activeTask.hint && (
              <button
                type="button"
                onClick={() => setShowHint((value) => !value)}
                aria-expanded={showHint}
                className="btn btn-ghost btn-sm"
              >
                <Lightbulb className="h-4 w-4" />
                {showHint ? 'Скрыть подсказку' : 'Подсказка'}
              </button>
            )}
          </div>
          <span className="hidden font-mono text-[11px] text-faint lg:ml-auto lg:inline">
            Ctrl + Enter — проверить
          </span>
        </div>

        {showHint && activeTask.hint && (
          <div className="feedback-in mt-4 flex items-start gap-2.5 rounded-xl border border-line bg-panel-2/70 px-4 py-3 text-sm leading-relaxed text-muted">
            <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
            <p>
              <span className="font-medium text-ink">Подсказка.</span> {activeTask.hint}
            </p>
          </div>
        )}

        {activeTask.solution && solutionUnlocked && (
          <div className="mt-4 border-t border-line pt-4">
            <button
              type="button"
              onClick={() => setShowSolution((value) => !value)}
              aria-expanded={showSolution}
              className="inline-flex min-h-11 items-center gap-2 text-xs font-medium text-muted transition-colors hover:text-ink sm:min-h-0"
            >
              {showSolution ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              {showSolution ? 'Скрыть решение' : 'Показать решение'}
            </button>
            {showSolution && (
              <div className="feedback-in mt-3 overflow-hidden rounded-xl border border-code-line bg-code">
                <div className="flex items-center justify-between gap-3 border-b border-code-line bg-code-2 px-4 py-2.5">
                  <span className="font-mono text-[11px] text-[#8fa398]">
                    решение · {activeTask.id}.py
                  </span>
                </div>
                <pre className="overflow-x-auto p-4 font-mono text-[13px] leading-6 text-[#dce8df]">
                  <code>{activeTask.solution}</code>
                </pre>
              </div>
            )}
          </div>
        )}

        {activeTask.solution && !solutionUnlocked && !solved && (
          <p className="mt-4 border-t border-line pt-4 text-xs leading-relaxed text-faint">
            Решение откроется после первой неудачной попытки. Сначала попробуйте сами — или откройте подсказку.
          </p>
        )}

        {solved && nextTask && (
          <button type="button" disabled={busy} className="btn btn-secondary mt-3 w-full sm:w-auto" onClick={() => {
            switchTask(nextTask);
            document.getElementById('practice')?.scrollIntoView();
          }}>
            Следующее задание <ChevronRight className="h-4 w-4" />
          </button>
        )}
        <div ref={feedbackRef} aria-live="polite">
        {busy && (
          <div className="feedback-in mt-4 space-y-2">
            <p className="flex items-start gap-2 text-xs leading-relaxed text-faint">
              <Loader2 className="mt-0.5 h-4 w-4 shrink-0 animate-spin" />
              {pyodideStageLabel(pythonStage, busy)}
            </p>
            {pythonStage !== 'ready' && (
              <div className="h-1 overflow-hidden rounded-full bg-panel-3" role="progressbar" aria-label="Загрузка интерпретатора Python">
                <div className="loading-bar h-full w-1/2 rounded-full bg-accent" />
              </div>
            )}
          </div>
        )}

        {result?.type === 'crash' && (
          <div className="feedback-in mt-4 rounded-xl border border-danger/35 px-4 py-3.5 text-sm text-danger">
            {result.message}
          </div>
        )}

        {result?.type === 'run' && (
          <div className="feedback-in mt-4 space-y-3">
            <ConsoleBlock run={result.data} />
            {explain(result.data)}
          </div>
        )}

        {result?.type === 'guided' && (
          <div className="feedback-in mt-4 space-y-3">
            <div
              className={`rounded-xl border p-4 text-sm ${
                result.failures.length === 0 ? 'border-success/35 text-success' : 'border-danger/35 text-danger'
              }`}
            >
              {result.failures.length === 0 ? (
                <p className="flex items-center gap-2 font-medium">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  Все проверки пройдены
                </p>
              ) : (
                <ul className="space-y-1.5">
                  {result.failures.map((failure) => (
                    <li key={failure} className="flex items-start gap-2">
                      <span aria-hidden="true">•</span>
                      <span>{failure}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <ConsoleBlock run={result.data} />
            {explain(result.data)}
          </div>
        )}

        {result?.type === 'check' && result.data.kind === 'ast' && (
          <div className="feedback-in mt-4 rounded-xl border border-warn/35 p-4 text-sm">
            <p className="flex items-center gap-2 font-medium text-warn">
              <ListChecks className="h-4 w-4 shrink-0" />
              Нужно изменить структуру решения:
            </p>
            <ul className="mt-2 space-y-1.5 text-muted">
              {result.data.missing.map((message) => (
                <li key={message} className="flex items-start gap-2">
                  <span aria-hidden="true">•</span>
                  <span>{message}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {result?.type === 'check' && result.data.kind === 'check' && (
          <div className="feedback-in mt-4 space-y-3">
            <div
              className={`rounded-xl border p-4 text-sm ${
                result.data.allOk ? 'border-success/35 text-success' : 'border-danger/35 text-danger'
              }`}
            >
              <p className="flex items-center gap-2 font-medium">
                {result.data.allOk ? (
                  <CheckCircle2 className="pop-in h-4 w-4 shrink-0 origin-center" />
                ) : (
                  <XCircle className="pop-in h-4 w-4 shrink-0 origin-center" />
                )}
                {result.data.allOk
                  ? result.data.rows.length > 0 && result.data.rows.every((row) => row.label === 'запуск программы')
                    ? 'Проверки пройдены — задание засчитано'
                    : 'Все тесты пройдены — задание засчитано'
                  : 'Пока не все тесты пройдены'}
              </p>
            </div>

            <div className="space-y-2.5">
              {result.data.rows.map((row, index) => (
                <div
                  key={index}
                  className={`feedback-in rounded-xl border p-3.5 sm:p-4 ${
                    row.ok ? 'border-success/30' : 'border-danger/30'
                  }`}
                  style={{ animationDelay: `${Math.min(index * 45, 225)}ms` }}
                >
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <span className={row.ok ? 'text-success' : 'text-danger'}>
                      {row.ok ? <Check className="h-4 w-4" /> : <X className="h-4 w-4" />}
                    </span>
                    <span className="font-medium text-ink">
                      Тест {index + 1}
                      {row.label ? ` · ${row.label}` : ''}
                    </span>
                  </div>
                  {row.stdin ? (
                    <p className="mt-2 whitespace-pre-wrap font-mono text-xs text-faint">
                      stdin: {row.stdin}
                    </p>
                  ) : null}
                  <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                    <div>
                      <p className="mb-1.5 font-mono text-[11px] text-faint">Ожидалось</p>
                      <pre className="overflow-x-auto whitespace-pre-wrap break-words rounded-lg border border-code-line bg-code p-3 font-mono text-xs leading-relaxed text-[#dce8df]">
                        {formatValue(row.expect)}
                      </pre>
                    </div>
                    <div>
                      <p className="mb-1.5 font-mono text-[11px] text-faint">Получено</p>
                      <pre className="overflow-x-auto whitespace-pre-wrap break-words rounded-lg border border-code-line bg-code p-3 font-mono text-xs leading-relaxed text-[#dce8df]">
                        {row.got || '(пусто)'}
                      </pre>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
        </div>
      </div>
    </div>
  );
}

function ConsoleBlock({ run }: { run: RunResult }) {
  const empty = !run.out && !run.err;
  const statusLabel = run.status === 'ok' ? 'выполнено' : run.status === 'timeout' ? 'остановлено' : 'ошибка';
  const tone =
    run.status === 'ok'
      ? 'text-[#86cf95]'
      : run.status === 'timeout'
        ? 'text-[#e0b56a]'
        : 'text-[#f08a8a]';

  return (
    <div className="overflow-hidden rounded-2xl border border-code-line bg-code">
      <div className="flex items-center justify-between gap-2 border-b border-code-line bg-code-2 px-4 py-2.5">
        <span className="inline-flex items-center gap-2 font-mono text-[11px] text-[#8fa398]">
          <Terminal className="h-4 w-4" />
          Вывод программы
        </span>
        <span className={`inline-flex items-center gap-1.5 font-mono text-[11px] ${tone}`}>
          <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
          {statusLabel}
        </span>
      </div>
      <pre className="max-h-80 overflow-auto whitespace-pre-wrap break-words p-4 font-mono text-[13px] leading-relaxed text-[#e7f0ea]">
        {empty ? (
          <span className="text-[#7f978a]">(программа ничего не вывела)</span>
        ) : (
          <>
            {run.out && <span>{run.out}</span>}
            {run.err && <span className="text-[#f08a8a]">{run.err}</span>}
          </>
        )}
      </pre>
    </div>
  );
}

function formatValue(value: string | unknown[]): string {
  if (typeof value === 'string') return value || '(пусто)';
  return JSON.stringify(value);
}

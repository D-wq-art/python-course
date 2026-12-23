import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Gamepad2,
  ListChecks,
  RotateCcw,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { getLessonNumber } from '../data/lessons';
import type { MistakeEntry } from '../lib/progress';
import { usePageTitle } from '../lib/usePageTitle';
import { WindowDots } from './ui';

interface MistakesPageProps {
  mistakes: MistakeEntry[];
  onResolved: (mistakeId: string) => void;
  onQuizSolved: (id: string) => void;
  onClear: () => void;
}

export default function MistakesPage({ mistakes, onResolved, onQuizSolved, onClear }: MistakesPageProps) {
  usePageTitle('Работа над ошибками');
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const total = mistakes.length;
  const safeIndex = total === 0 ? 0 : Math.min(index, total - 1);
  const mistake = total > 0 ? mistakes[safeIndex] : null;

  useEffect(() => {
    setSelected(null);
    setChecked(false);
  }, [mistake?.id]);

  useEffect(() => {
    if (total === 0) setIndex(0);
    else if (index > total - 1) setIndex(total - 1);
  }, [index, total]);

  const advance = () => {
    setSelected(null);
    setChecked(false);
    if (total > 0) setIndex((value) => (value >= total - 1 ? 0 : value));
  };

  const resolve = (message: string, correct = false) => {
    if (!mistake) return;
    setNotice(message);
    if (correct && mistake.source === 'quiz') onQuizSolved(mistake.id);
    else onResolved(mistake.id);
    setSelected(null);
    setChecked(false);
  };

  const checkChoice = () => {
    if (!mistake || selected === null || checked) return;
    if (selected === mistake.correctAnswer) {
      resolve('Верно! Вопрос убран из списка ошибок.', true);
    } else {
      setChecked(true);
    }
  };

  const hasChoice = Boolean(mistake?.options && mistake.options.length > 0 && typeof mistake.correctAnswer === 'number');

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <div className="enter-up mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-[11px] text-faint">Тренажёр</p>
          <h1 className="mt-1 font-display text-3xl font-medium tracking-[-0.02em] text-ink sm:text-4xl">
            Работа над ошибками
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
            Вопросы из тестов и игры, где вы ошиблись. Решите их снова или уберите из списка, когда тема станет понятной.
          </p>
        </div>
        {total > 0 && (
          <button
            type="button"
            onClick={() => {
              if (confirm('Очистить весь список ошибок?')) {
                onClear();
                setNotice(null);
              }
            }}
            className="btn btn-sm shrink-0 self-start border border-line bg-panel text-muted hover:border-danger/50 hover:text-danger sm:self-auto"
          >
            <Trash2 className="h-4 w-4" />
            Очистить всё
          </button>
        )}
      </div>

      {notice && (
        <div
          role="status"
          aria-live="polite"
          className="feedback-in mb-4 flex items-start gap-2.5 rounded-xl border border-success/35 bg-success/5 px-4 py-3 text-sm text-success"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {!mistake ? (
        <div className="enter-up rounded-2xl border border-dashed border-line-strong bg-panel/60 px-6 py-14 text-center">
          <div className="mx-auto grid h-12 w-12 place-items-center rounded-xl border border-line bg-panel-2 text-success">
            <CheckCircle2 className="h-5 w-5" />
          </div>
          <h2 className="mt-4 font-display text-xl font-medium text-ink">Ошибок нет</h2>
          <p className="mx-auto mt-1 max-w-md text-sm leading-relaxed text-muted">
            Неверные ответы из тестов и игры будут появляться здесь автоматически, чтобы к ним можно было вернуться.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Link to="/" className="btn btn-primary btn-sm">
              <ArrowLeft className="h-4 w-4" />
              К урокам
            </Link>
            <Link to="/game" className="btn btn-secondary btn-sm">
              <Gamepad2 className="h-4 w-4" />
              Открыть игру
            </Link>
          </div>
        </div>
      ) : (
        <div key={mistake.id} className="question-enter">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <span className="font-mono text-[11px] tabular-nums text-faint">
              Вопрос {safeIndex + 1} / {total}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIndex((value) => (value <= 0 ? total - 1 : value - 1))}
                className="btn btn-ghost btn-sm"
                aria-label="Предыдущий вопрос"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setIndex((value) => (value >= total - 1 ? 0 : value + 1))}
                className="btn btn-ghost btn-sm"
                aria-label="Следующий вопрос"
              >
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-line bg-panel">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-panel-2/60 px-5 py-3">
              {mistake.source === 'game' ? (
                <span className="inline-flex items-center gap-2 font-mono text-[11px] text-muted">
                  <Gamepad2 className="h-4 w-4 text-faint" />
                  Игра «Найди ошибку»
                </span>
              ) : (
                <span className="inline-flex items-center gap-2 font-mono text-[11px] text-muted">
                  <ListChecks className="h-4 w-4 text-faint" />
                  Тест
                  {mistake.lessonId && (
                    <>
                      <span aria-hidden="true">·</span>
                      <Link
                        to={`/lesson/${mistake.lessonId}`}
                        className="text-accent underline decoration-accent/40 underline-offset-4 transition-colors hover:decoration-accent"
                      >
                        урок {getLessonNumber(mistake.lessonId)}
                      </Link>
                    </>
                  )}
                </span>
              )}
              <button
                type="button"
                onClick={() => resolve('Вопрос убран из списка ошибок.')}
                className="min-h-11 text-xs font-medium text-faint transition-colors hover:text-ink sm:min-h-0"
              >
                Уже понятно — убрать
              </button>
            </div>

            <div className="p-3.5 sm:p-7">
              {mistake.code && (
                <div className="mb-5 overflow-hidden rounded-2xl border border-code-line bg-code">
                  <div className="flex items-center gap-3 border-b border-code-line bg-code-2 px-4 py-2.5">
                    <WindowDots />
                    <span className="font-mono text-xs text-[#8fa398]">repeat.py</span>
                  </div>
                  <pre className="overflow-x-auto p-4 font-mono text-[13px] leading-6 text-[#e7f0ea] sm:p-5">
                    <code>{mistake.code}</code>
                  </pre>
                </div>
              )}

              <p className="font-display text-lg font-medium leading-snug text-ink sm:text-xl">{mistake.question}</p>

              {hasChoice && mistake.options ? (
                <>
                  <div className="mt-4 space-y-2.5">
                    {mistake.options.map((option, optionIndex) => {
                      let style = 'border-line bg-panel-2/40 text-ink hover:border-line-strong hover:bg-panel-2';
                      let badge = 'border-line-strong bg-panel text-faint group-hover:text-muted';
                      if (checked) {
                        if (optionIndex === mistake.correctAnswer) {
                          style = 'border-success/60 text-ink';
                          badge = 'border-success text-success';
                        } else if (optionIndex === selected) {
                          style = 'border-danger/60 text-ink';
                          badge = 'border-danger text-danger';
                        } else {
                          style = 'border-line bg-panel-2/20 text-faint opacity-60';
                        }
                      } else if (selected === optionIndex) {
                        style = 'border-accent/60 bg-panel-2 text-ink';
                        badge = 'border-accent-fill bg-accent-fill text-accent-ink';
                      }
                      return (
                        <button
                          key={optionIndex}
                          type="button"
                          disabled={checked}
                          onClick={() => setSelected(optionIndex)}
                          className={`group flex w-full items-center gap-3.5 rounded-xl border p-3.5 text-left text-sm transition-colors disabled:cursor-default sm:p-4 ${style}`}
                        >
                          <span
                            className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg border font-mono text-[11px] font-medium ${badge}`}
                          >
                            {String.fromCharCode(65 + optionIndex)}
                          </span>
                          <span className="leading-relaxed">{option}</span>
                        </button>
                      );
                    })}
                  </div>

                  {!checked ? (
                    <button
                      type="button"
                      onClick={checkChoice}
                      disabled={selected === null}
                      className="btn btn-primary mt-5 w-full sm:w-auto"
                    >
                      <Check className="h-4 w-4" />
                      Проверить ответ
                    </button>
                  ) : (
                    <div className="feedback-in mt-5 space-y-3" aria-live="polite">
                      <div className="rounded-xl border border-danger/40 p-4 text-sm">
                        <p className="flex items-start gap-2 font-medium text-danger">
                          <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
                          Пока неверно. Правильный ответ: {mistake.correctLabel}
                        </p>
                        {mistake.userAnswer && (
                          <p className="mt-2 text-xs text-faint">В прошлый раз вы выбрали: {mistake.userAnswer}</p>
                        )}
                        {mistake.explanation && (
                          <p className="mt-2 leading-relaxed text-muted">{mistake.explanation}</p>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-2.5">
                        <button
                          type="button"
                          onClick={() => {
                            setSelected(null);
                            setChecked(false);
                          }}
                          className="btn btn-secondary btn-sm"
                        >
                          <RotateCcw className="h-4 w-4" />
                          Попробовать снова
                        </button>
                        <button type="button" onClick={advance} className="btn btn-ghost btn-sm">
                          Следующий вопрос
                          <ArrowRight className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="mt-5 space-y-3">
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <div className="rounded-xl border border-danger/35 p-4">
                      <p className="flex items-center gap-2 font-mono text-[11px] text-faint">
                        <X className="h-3.5 w-3.5 text-danger" />
                        Ваш ответ
                      </p>
                      <p className="mt-2 whitespace-pre-wrap break-words font-mono text-sm text-ink">
                        {mistake.userAnswer || '(пусто)'}
                      </p>
                    </div>
                    <div className="rounded-xl border border-success/35 p-4">
                      <p className="flex items-center gap-2 font-mono text-[11px] text-faint">
                        <Check className="h-3.5 w-3.5 text-success" />
                        Правильный ответ
                      </p>
                      <p className="mt-2 whitespace-pre-wrap break-words font-mono text-sm text-ink">
                        {mistake.correctLabel}
                      </p>
                    </div>
                  </div>
                  {mistake.explanation && (
                    <div className="rounded-xl border border-line bg-panel-2/60 p-4 text-sm leading-relaxed text-muted">
                      {mistake.explanation}
                    </div>
                  )}
                  <div className="flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      onClick={() => resolve('Вопрос убран из списка ошибок.')}
                      className="btn btn-primary btn-sm"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Разобрался, убрать
                    </button>
                    <button type="button" onClick={advance} className="btn btn-ghost btn-sm">
                      Следующий вопрос
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

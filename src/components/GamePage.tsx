import { useMemo, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Bug, CheckCircle2, Gamepad2, RotateCcw, XCircle } from 'lucide-react';
import { gameQuestions, type GameQuestion } from '../data/lessons';
import { gameMistakeId, type MistakeEntry } from '../lib/progress';
import { usePageTitle } from '../lib/usePageTitle';
import { CountUp, ProgressRing, useFeedbackScroll, WindowDots } from './ui';

function shuffle<T>(items: T[]): T[] {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const random = Math.floor(Math.random() * (index + 1));
    [result[index], result[random]] = [result[random], result[index]];
  }
  return result;
}

// Каждый раунд заново перемешивает вопросы и варианты так, чтобы правильные
// ответы равномерно разошлись по всем позициям, а не встали на первый вариант.
function prepareRound(items: GameQuestion[]): GameQuestion[] {
  const questions = shuffle(items);
  const positionBags = new Map<number, number[]>();
  return questions.map((question) => {
    const size = question.options.length;
    if (size < 2) return question;
    let bag = positionBags.get(size);
    if (!bag || bag.length === 0) {
      bag = shuffle(Array.from({ length: size }, (_, index) => index));
      positionBags.set(size, bag);
    }
    const target = bag.pop() as number;
    const correct = question.correctAnswer;
    const distractors = shuffle(question.options.filter((_, index) => index !== correct));
    const options: string[] = [];
    let cursor = 0;
    for (let position = 0; position < size; position += 1) {
      options.push(position === target ? question.options[correct] : distractors[cursor++]);
    }
    return { ...question, options, correctAnswer: target };
  });
}

interface GamePageProps {
  onMistake?: (mistake: MistakeEntry) => void;
  onResolved?: (mistakeId: string) => void;
}

export default function GamePage({ onMistake, onResolved }: GamePageProps = {}) {
  usePageTitle('Игра «Найди ошибку»');
  const [round, setRound] = useState(0);
  const questions = useMemo(() => prepareRound(gameQuestions), [round]);
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const feedbackRef = useFeedbackScroll(checked);

  const question = questions[index];

  const check = () => {
    if (answer === null || checked) return;
    setChecked(true);
    const mistakeId = gameMistakeId(question.question, question.code);
    if (answer === question.correctAnswer) {
      setScore((value) => value + 1);
      onResolved?.(mistakeId);
    } else {
      onMistake?.({
        id: mistakeId,
        source: 'game',
        question: question.question,
        code: question.code,
        options: question.options,
        correctAnswer: question.correctAnswer,
        correctLabel: question.options[question.correctAnswer],
        userAnswer: question.options[answer],
        explanation: question.explanation,
        createdAt: Date.now(),
      });
    }
  };

  const next = () => {
    if (index + 1 >= questions.length) {
      setFinished(true);
      window.scrollTo({ top: 0, behavior: 'instant' });
      return;
    }
    const round = document.getElementById('game-round');
    if (round && round.getBoundingClientRect().top < 64) round.scrollIntoView();
    setIndex(index + 1);
    setAnswer(null);
    setChecked(false);
  };

  const restart = () => {
    setRound((value) => value + 1);
    setIndex(0);
    setAnswer(null);
    setChecked(false);
    setScore(0);
    setFinished(false);
  };

  if (finished) {
    const percent = Math.round((score / questions.length) * 100);
    const message =
      percent === 100
        ? 'Идеальный раунд — ни один баг не ускользнул'
        : percent >= 70
          ? 'Отличный результат — вы уверенно читаете код'
          : 'Хорошая тренировка. Повторите раунд — и станет проще';

    return (
      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
        <div className="feedback-in overflow-hidden rounded-2xl border border-line bg-panel">
          <div className="flex flex-col items-center gap-7 p-6 text-center sm:p-10">
            <ProgressRing percent={percent} size={168} strokeWidth={8} ariaLabel={`Результат игры: ${percent}%`}>
              <span className="font-display text-4xl font-medium tabular-nums tracking-[-0.02em] text-ink sm:text-5xl">
                <CountUp value={percent} suffix="%" />
              </span>
              <span className="mt-1 font-mono text-[11px] text-faint">точность</span>
            </ProgressRing>
            <div>
              <h1 className="font-display text-3xl font-medium tracking-[-0.02em] text-ink sm:text-4xl">
                Игра завершена
              </h1>
              <p className="mt-2 text-sm text-muted sm:text-[15px]">
                Правильных ответов:{' '}
                <span className="font-medium tabular-nums text-ink">{score}</span> из {questions.length}
              </p>
              <p className="mt-1 text-sm text-muted">{message}</p>
            </div>
            <div className="flex w-full flex-col justify-center gap-3 sm:flex-row sm:flex-wrap">
              <button type="button" onClick={restart} className="btn btn-primary">
                <RotateCcw className="h-4 w-4" />
                Играть снова
              </button>
              {percent < 100 && (
                <Link to="/mistakes" className="btn btn-secondary">
                  Работа над ошибками
                </Link>
              )}
              <Link to="/" className="btn btn-secondary">
                <ArrowLeft className="h-4 w-4" />
                К урокам
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <div className="mb-4 flex flex-col gap-4 sm:mb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-medium tracking-[-0.02em] text-ink sm:text-4xl">
            Найди ошибку в коде
          </h1>
          <p className="mt-2 hidden max-w-xl text-[15px] leading-relaxed text-muted sm:block">
            Прочитайте код и выберите правильный ответ.
          </p>
        </div>
        <div className="hidden shrink-0 items-center gap-2 rounded-xl border border-line bg-panel px-4 py-3 text-sm sm:inline-flex">
          <Bug className="h-4 w-4 text-muted" />
          <span className="text-muted">Счёт</span>
          <span key={score} className="score-bump font-mono font-medium tabular-nums text-ink">{score}</span>
        </div>
      </div>

      <div id="game-round" className="scroll-mt-20 overflow-hidden rounded-2xl border border-line bg-panel">
        <div className="flex items-center justify-between gap-3 border-b border-line bg-panel-2/60 px-5 py-3">
          <span className="inline-flex items-center gap-2 font-mono text-[11px] tabular-nums text-muted">
            <Gamepad2 className="h-4 w-4 text-faint" />
            Вопрос {index + 1} <span className="text-faint">/ {questions.length}</span>
          </span>
          <span className="font-mono text-xs text-muted sm:hidden">Счёт: {score}</span>
          <span className="hidden font-mono text-[11px] text-faint md:inline">
            ошибки в коде — обычное дело
          </span>
        </div>
        <div className="h-1 overflow-hidden bg-panel-3">
          <div
            className="progress-fill"
            style={{ '--value': ((index + (checked ? 1 : 0)) / questions.length) * 100 } as CSSProperties}
          />
        </div>

        <div key={index} className="question-enter p-3.5 sm:p-7">
          <div className="mb-5 overflow-hidden rounded-2xl border border-code-line bg-code">
            <div className="flex items-center justify-between gap-3 border-b border-code-line bg-code-2 px-4 py-2.5">
              <div className="flex min-w-0 items-center gap-3">
                <span className="hidden sm:block"><WindowDots /></span>
                <span className="truncate font-mono text-xs text-[#b8cabf]">
                  bug_hunt_{index + 1}.py
                </span>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1.5 font-mono text-[11px] text-[#f08a8a]">
                <span className="bug-pulse h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
                найти баг
              </span>
            </div>
            <pre className="overflow-x-auto p-4 font-mono text-[13px] leading-6 text-[#e7f0ea] sm:p-5">
              <code>{question.code}</code>
            </pre>
          </div>

          <p className="mb-4 font-display text-lg font-medium leading-snug text-ink sm:text-xl">
            {question.question}
          </p>

          <div className="space-y-2.5">
            {question.options.map((option, optionIndex) => {
              let optionStyle = 'border-line bg-panel-2/40 text-ink hover:border-line-strong hover:bg-panel-2';
              let badgeStyle = 'border-line-strong bg-panel text-faint group-hover:text-muted';
              if (checked) {
                if (optionIndex === question.correctAnswer) {
                  optionStyle = 'border-success/60 text-ink';
                  badgeStyle = 'border-success text-success';
                } else if (optionIndex === answer) {
                  optionStyle = 'border-danger/60 text-ink';
                  badgeStyle = 'border-danger text-danger';
                } else {
                  optionStyle = 'border-line bg-panel-2/20 text-faint opacity-60';
                  badgeStyle = 'border-line bg-panel text-faint';
                }
              } else if (answer === optionIndex) {
                optionStyle = 'border-accent/60 bg-panel-2 text-ink';
                badgeStyle = 'border-accent-fill bg-accent-fill text-accent-ink';
              }

              return (
                <button
                  key={optionIndex}
                  type="button"
                    disabled={checked}
                    aria-pressed={answer === optionIndex}
                  onClick={() => setAnswer(optionIndex)}
                  className={`group flex w-full items-center gap-3.5 rounded-xl border p-3.5 text-left text-sm transition-colors disabled:cursor-default sm:p-4 ${optionStyle}`}
                >
                  <span
                    className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg border font-mono text-[11px] font-medium transition-colors ${badgeStyle}`}
                  >
                    {String.fromCharCode(65 + optionIndex)}
                  </span>
                  <span className="leading-relaxed">{option}</span>
                </button>
              );
            })}
          </div>

          {!checked ? (
            <button type="button" onClick={check} disabled={answer === null} className="btn btn-primary mt-5 w-full sm:w-auto">
              Ответить
            </button>
          ) : (
            <div ref={feedbackRef} className="mt-5 space-y-3" aria-live="polite">
              <div
                className={`feedback-in rounded-xl border p-4 text-sm ${
                  answer === question.correctAnswer ? 'border-success/40' : 'border-danger/40'
                }`}
              >
                <p
                  className={`flex items-start gap-2 font-medium ${
                    answer === question.correctAnswer ? 'text-success' : 'text-danger'
                  }`}
                >
                  {answer === question.correctAnswer ? (
                    <CheckCircle2 className="pop-in mt-0.5 h-4 w-4 shrink-0 origin-center" />
                  ) : (
                    <XCircle className="pop-in mt-0.5 h-4 w-4 shrink-0 origin-center" />
                  )}
                  <span>
                    {answer === question.correctAnswer
                      ? 'Верно'
                      : `Правильный ответ: ${question.options[question.correctAnswer]}`}
                  </span>
                </p>
                <p className="mt-2 leading-relaxed text-muted">{question.explanation}</p>
              </div>
              <button type="button" onClick={next} className="btn btn-secondary w-full sm:w-auto">
                {index + 1 >= questions.length ? 'Показать результат' : 'Следующий вопрос'}
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

import { useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, ListChecks, RotateCcw, XCircle } from 'lucide-react';
import type { LessonQuiz } from '../data/lessons';
import { quizId, type MistakeEntry } from '../lib/progress';
import { CountUp, ProgressRing, useFeedbackScroll } from './ui';

interface QuizSectionProps {
  quizzes: LessonQuiz[];
  lessonId: number;
  onMistake?: (mistake: MistakeEntry) => void;
  completedQuizzes: string[];
  onQuizSolved: (id: string) => void;
}

export default function QuizSection({ quizzes, lessonId, completedQuizzes, onMistake, onQuizSolved }: QuizSectionProps) {
  const pending = quizzes.filter((item) => !completedQuizzes.includes(quizId(lessonId, item)));
  // Состав попытки фиксирован: после проверки остаётся видно объяснение к текущему вопросу.
  const [round, setRound] = useState(pending);
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState<number | null>(null);
  const [textAnswer, setTextAnswer] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const feedbackRef = useFeedbackScroll(submitted);

  const startQuestion = (nextIndex: number) => {
    setIndex(nextIndex);
    setAnswer(null);
    setTextAnswer('');
    setSubmitted(false);
    const section = document.getElementById('quiz');
    if (section && section.getBoundingClientRect().top < 64) section.scrollIntoView();
  };

  if (index >= round.length) {
    const passed = pending.length === 0;
    const solved = quizzes.length - pending.length;
    const percent = Math.round((solved / quizzes.length) * 100);
    return (
      <div className="feedback-in flex flex-col items-center gap-5 rounded-2xl border border-line bg-panel p-4 text-center sm:flex-row sm:gap-8 sm:p-8 sm:text-left">
        <ProgressRing percent={percent} size={136} strokeWidth={8} ariaLabel={`Прогресс теста: ${percent}%`}>
          <span className="font-display text-3xl font-medium tabular-nums text-ink"><CountUp value={percent} suffix="%" /></span>
        </ProgressRing>
        <div className="min-w-0 flex-1">
          <h3 className="font-display text-2xl font-medium text-ink" role="status">
            {passed ? 'Тест пройден' : 'Остались ошибки'}
          </h3>
          <p className="mt-2 text-sm text-muted">Засчитано вопросов: {solved} из {quizzes.length}.</p>
          {round.length > 0 && (round.length !== quizzes.length || correctCount !== solved) && (
            <p className="mt-1 text-sm text-muted">За эту попытку: {correctCount} из {round.length}.</p>
          )}
          <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            <button type="button" onClick={() => {
              setRound(passed ? quizzes : pending);
              setCorrectCount(0);
              startQuestion(0);
            }} className={`btn ${passed ? 'btn-secondary' : 'btn-primary'}`}>
              <RotateCcw className="h-4 w-4" />
              {passed ? 'Пройти ещё раз' : `Повторить ошибки (${pending.length})`}
            </button>
            {correctCount < round.length && <Link to="/mistakes" className="btn btn-secondary">Работа над ошибками</Link>}
          </div>
        </div>
      </div>
    );
  }

  const quiz = round[index];
  const isInput = quiz.type === 'input' || (quiz.answers?.length ?? 0) > 0;
  const isCorrect = submitted && (isInput ? matchesAnswer(textAnswer, quiz.answers || []) : answer === quiz.correctAnswer);
  const correctLabel = isInput
    ? (quiz.answers || []).join(' или ')
    : quiz.options[quiz.correctAnswer];

  const submit = () => {
    if (submitted) return;
    if (isInput) {
      if (!textAnswer.trim()) return;
    } else if (answer === null) {
      return;
    }
    setSubmitted(true);
    const correct = isInput ? matchesAnswer(textAnswer, quiz.answers || []) : answer === quiz.correctAnswer;
    const mistakeId = quizId(lessonId, quiz);
    if (correct) {
      setCorrectCount((value) => value + 1);
      onQuizSolved(mistakeId);
    } else {
      onMistake?.({
        id: mistakeId,
        source: 'quiz',
        lessonId,
        question: quiz.question,
        correctLabel,
        userAnswer: isInput ? textAnswer.trim() : quiz.options[answer ?? 0] || '',
        createdAt: Date.now(),
        ...(quiz.code ? { code: quiz.code } : {}),
        ...(quiz.options.length > 0 ? { options: quiz.options } : {}),
        ...(isInput ? {} : { correctAnswer: quiz.correctAnswer }),
        ...(quiz.explanation ? { explanation: quiz.explanation } : {}),
      });
    }
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-panel">
      <div className="flex items-center justify-between gap-3 border-b border-line bg-panel-2/60 px-5 py-3">
        <span className="inline-flex items-center gap-2 font-mono text-[11px] tabular-nums text-muted">
          <ListChecks className="h-4 w-4 text-faint" />
          Вопрос {index + 1} <span className="text-faint">/ {round.length}</span>
        </span>
        <span className="font-mono text-[11px] tabular-nums text-faint">
          За попытку: <span key={correctCount} className="score-bump font-medium text-ink">{correctCount}</span>
        </span>
      </div>
      <div className="h-1 overflow-hidden bg-panel-3">
        <div
          className="progress-fill"
          style={{ '--value': ((index + (submitted ? 1 : 0)) / round.length) * 100 } as CSSProperties}
        />
      </div>

      <div key={index} className="question-enter p-3.5 sm:p-7">
        <p className="mb-4 font-display text-lg font-medium leading-snug text-ink sm:text-xl">
          {quiz.question}
        </p>

        {quiz.code && (
          <div className="mb-5 overflow-hidden rounded-xl border border-code-line bg-code">
            <div className="flex items-center justify-between gap-3 border-b border-code-line bg-code-2 px-4 py-2 font-mono text-[11px] text-[#8fa398]">
              <span>фрагмент кода</span>
              <span>python</span>
            </div>
            <pre className="overflow-x-auto p-4 font-mono text-[13px] leading-relaxed text-[#e7f0ea]">
              <code>{quiz.code}</code>
            </pre>
          </div>
        )}

        {isInput ? (
          <div>
            <input
              type="text"
              value={textAnswer}
              onChange={(event) => setTextAnswer(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
                  event.preventDefault();
                  submit();
                }
              }}
              disabled={submitted}
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              placeholder="Введите ответ"
              aria-label="Ответ на вопрос"
              className="w-full rounded-lg border border-line bg-panel-2 px-4 py-3 text-sm text-ink transition-colors placeholder:text-faint focus:border-line-strong disabled:opacity-60"
            />
            <p className="mt-2 text-xs leading-relaxed text-faint">
              Ответ вводится вручную. Регистр, лишние пробелы и кавычки не важны.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {quiz.options.map((option, optionIndex) => {
              let optionStyle = 'border-line bg-panel-2/40 text-ink hover:border-line-strong hover:bg-panel-2';
              let badgeStyle = 'border-line-strong bg-panel text-faint group-hover:text-muted';
              if (submitted) {
                if (optionIndex === quiz.correctAnswer) {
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
                  onClick={() => !submitted && setAnswer(optionIndex)}
                  aria-pressed={answer === optionIndex}
                  disabled={submitted}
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
        )}

        {!submitted ? (
          <button
            type="button"
            onClick={submit}
            disabled={isInput ? !textAnswer.trim() : answer === null}
            className="btn btn-primary mt-5 w-full sm:w-auto"
          >
            Проверить ответ
          </button>
        ) : (
          <div ref={feedbackRef} className="mt-5 space-y-3" aria-live="polite">
            <div
              className={`feedback-in rounded-xl border p-4 text-sm ${
                isCorrect ? 'border-success/40' : 'border-danger/40'
              }`}
            >
              <p className={`flex items-start gap-2 font-medium ${isCorrect ? 'text-success' : 'text-danger'}`}>
                {isCorrect ? (
                  <CheckCircle2 className="pop-in mt-0.5 h-4 w-4 shrink-0 origin-center" />
                ) : (
                  <XCircle className="pop-in mt-0.5 h-4 w-4 shrink-0 origin-center" />
                )}
                <span>{isCorrect ? 'Правильно' : `Правильный ответ: ${correctLabel}`}</span>
              </p>
              {quiz.explanation && <p className="mt-2 leading-relaxed text-muted">{quiz.explanation}</p>}
            </div>
            <button type="button" onClick={() => startQuestion(index + 1)} className="btn btn-secondary w-full sm:w-auto">
              {index + 1 >= round.length ? 'Показать результат' : 'Следующий вопрос'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function normalizeAnswer(value: string): string[] {
  const base = value.trim().toLowerCase().replace(/ё/g, 'е');
  const variants = new Set<string>([
    base.replace(/\s+/g, ' '),
    base.replace(/\s+/g, ''),
    base.replace(/[«»"'`]/g, '').replace(/\s+/g, ''),
    base
      .replace(/[«»"'`]/g, '')
      .replace(/\s*([.,;:()[\]{}])\s*/g, '$1')
      .replace(/\s+/g, ''),
  ]);
  return [...variants].filter(Boolean);
}

function matchesAnswer(input: string, answers: string[]): boolean {
  const inputVariants = normalizeAnswer(input);
  const answerVariants = answers.flatMap((answer) => normalizeAnswer(answer));
  if (inputVariants.some((value) => answerVariants.includes(value))) return true;

  const inputNumber = Number(input.replace(',', '.').trim());
  if (!Number.isFinite(inputNumber)) return false;
  return answers.some((answer) => {
    const expected = Number(String(answer).replace(',', '.').trim());
    return Number.isFinite(expected) && Math.abs(inputNumber - expected) < 1e-9;
  });
}

import { useId, useState, type ReactElement } from 'react';
import { Check, Copy, Lightbulb, Loader2, Play, Terminal } from 'lucide-react';
import { explainError, runPython, type RunResult } from '../lib/pythonRunner';
import { pyodideStageLabel, usePyodideStage } from '../lib/usePyodideStage';
import { useFeedbackScroll, WindowDots } from './ui';

interface CodeBlockProps {
  code: string;
  title: string;
  explanation: string;
  output?: string;
}

interface Token {
  start: number;
  end: number;
  type: 'string' | 'keyword' | 'builtin' | 'number';
}

const TOKEN_CLASS: Record<Token['type'], string> = {
  string: 'tok-string',
  keyword: 'tok-kw',
  builtin: 'tok-builtin',
  number: 'tok-number',
};

const STRING_PATTERN = /(?:[fFrRbBuU]{0,2})("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')/g;
const KEYWORD_PATTERN =
  /\b(def|class|if|elif|else|for|while|return|import|from|as|try|except|finally|raise|with|in|not|and|or|is|None|True|False|break|continue|pass|lambda|yield|global|nonlocal|assert|del|match|case)\b/g;
const BUILTIN_PATTERN =
  /\b(print|len|range|int|float|str|bool|list|dict|set|tuple|type|input|open|sorted|filter|map|enumerate|zip|min|max|sum|abs|round|super|isinstance|reversed|any|all)\b/g;
const NUMBER_PATTERN = /\b\d+(?:\.\d+)?\b/g;
const INPUT_PATTERN = /\binput\s*\(/;

export default function CodeBlock({ code, title, explanation, output }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [stdin, setStdin] = useState('');
  const [result, setResult] = useState<RunResult | null>(null);
  const [crash, setCrash] = useState<string | null>(null);
  const pythonStage = usePyodideStage();
  const stdinId = useId();
  const hasInput = INPUT_PATTERN.test(code);
  const feedbackRef = useFeedbackScroll(Boolean(result || crash));

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopyFailed(false);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
      setCopyFailed(true);
    }
  };

  const handleRun = async () => {
    if (busy) return;
    setBusy(true);
    setResult(null);
    setCrash(null);
    try {
      const data = await runPython(code, stdin);
      setResult(data);
    } catch (error) {
      setCrash(error instanceof Error ? error.message : 'Не удалось запустить Python');
    } finally {
      setBusy(false);
    }
  };

  const friendly = result?.status === 'error' ? explainError(result.err) : null;
  const statusLabel = crash
    ? 'ошибка'
    : result?.status === 'ok'
      ? 'выполнено'
      : result?.status === 'timeout'
        ? 'остановлено'
        : 'ошибка';
  const statusTone = !crash && result?.status === 'ok'
    ? 'text-[#86cf95]'
    : !crash && result?.status === 'timeout'
      ? 'text-[#e0b56a]'
      : 'text-[#f08a8a]';
  const showConsole = busy || Boolean(result) || Boolean(crash);

  return (
    <div className="code-example overflow-hidden rounded-2xl border border-code-line bg-code">
      <div className="flex flex-col justify-between gap-3 border-b border-code-line bg-code-2 p-3 sm:flex-row sm:items-center sm:px-4 sm:py-2.5">
        <div className="flex min-w-0 items-center gap-2.5 sm:flex-1 sm:gap-3">
          <WindowDots />
          <span className="font-mono text-[13px] text-[#b8cabf] sm:truncate sm:text-xs">{title}</span>
        </div>
        <div className="grid shrink-0 grid-cols-2 items-center gap-2 sm:flex">
          <button
            type="button"
            onClick={handleRun}
            disabled={busy}
            aria-label={busy ? 'Пример выполняется' : 'Запустить пример кода'}
            className="inline-flex h-11 items-center justify-center gap-1.5 rounded-lg bg-[#c8f25c] px-2 text-xs font-medium text-[#101505] transition-colors hover:bg-[#d7f97d] disabled:cursor-wait disabled:opacity-60 sm:h-8 sm:px-3"
          >
            {busy ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Play className="h-4 w-4 fill-current" />
            )}
            <span>{busy ? 'Запуск…' : 'Запустить'}</span>
          </button>
          <button
            type="button"
            onClick={handleCopy}
            aria-label={copied ? 'Код скопирован' : 'Скопировать код'}
            className="inline-flex h-11 items-center justify-center gap-1.5 rounded-lg border border-code-line bg-code px-2 text-xs font-medium text-[#b8cabf] transition-colors hover:border-[#3a4a42] hover:text-[#eef1ef] sm:h-8 sm:px-3"
          >
            <span key={copied ? 'copied' : 'copy'} className="pop-in inline-flex items-center gap-1.5">
              {copied ? (
                <>
                  <Check className="h-4 w-4 text-[#86cf95]" />
                  <span>Готово</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  <span>Копировать</span>
                </>
              )}
            </span>
          </button>
        </div>
      </div>

      {copyFailed && (
        <p role="status" className="px-3 pt-3 text-sm text-[#e0b56a]">Браузер запретил копирование. Выделите код и скопируйте его вручную.</p>
      )}
      <div className="overflow-x-auto p-3 sm:p-5">
        <pre className="font-mono text-[13px] leading-6">
          <code className="text-[#e2ece6]">
            {code.split('\n').map((line, index) => (
              <div key={index} className="flex">
                <span className="mr-2 inline-block w-4 shrink-0 select-none text-right font-mono text-xs leading-6 tabular-nums text-[#7f978a] sm:mr-4 sm:w-7">
                  {index + 1}
                </span>
                <span className="flex-1">
                  <HighlightedLine line={line} />
                </span>
              </div>
            ))}
          </code>
        </pre>
      </div>

      {hasInput && (
        <div className="border-t border-code-line bg-code-2 px-4 py-3.5 sm:px-5">
          <label
            htmlFor={stdinId}
            className="mb-2 block font-mono text-[11px] text-[#8fa398]"
          >
            stdin: данные для input()
          </label>
          <textarea
            id={stdinId}
            value={stdin}
            onChange={(event) => setStdin(event.target.value)}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            autoComplete="off"
            rows={2}
            placeholder="По одному значению на строку"
            className="code-area block w-full resize-y rounded-lg border border-code-line bg-code px-3 py-2 font-mono text-base leading-relaxed text-[#e7f0ea] caret-[#c8f25c] outline-none transition-colors placeholder:text-[#7f978a] focus:border-[#c8f25c]/60 sm:text-[12.5px]"
          />
          <p className="mt-2 text-xs leading-relaxed text-[#7f978a]">
            Каждый вызов input() читает одну строку. Введите данные и нажмите «Запустить».
          </p>
        </div>
      )}

      {output && (
        <div className="border-t border-code-line bg-code-2 px-4 py-3.5 sm:px-5">
          <p className="mb-2 font-mono text-[11px] text-[#8fa398]">Ожидаемый вывод</p>
          <pre className="whitespace-pre-wrap break-words font-mono text-[13px] leading-relaxed text-[#b8cabf]">
            {output}
          </pre>
        </div>
      )}

      {showConsole && (
        <div ref={feedbackRef} className="border-t border-code-line bg-code px-4 py-3.5 sm:px-5" aria-live="polite">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 font-mono text-[11px] text-[#8fa398]">
              <Terminal className="h-4 w-4" />
              Результат запуска
            </span>
            {busy ? (
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#9db2a5]">
                <Loader2 className="h-4 w-4 animate-spin" />
                выполняется
              </span>
            ) : (
              <span
                className={`inline-flex items-center gap-1.5 font-mono text-[11px] ${statusTone}`}
              >
                <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
                {statusLabel}
              </span>
            )}
          </div>

          {busy ? (
            <div className="feedback-in space-y-2">
              <p className="flex items-start gap-2 text-xs leading-relaxed text-[#9db2a5]">
                <Loader2 className="mt-0.5 h-4 w-4 shrink-0 animate-spin" />
                {pyodideStageLabel(pythonStage, busy)}
              </p>
              {pythonStage !== 'ready' && (
                <div className="h-1 overflow-hidden rounded-full bg-[#24312b]" role="progressbar" aria-label="Загрузка интерпретатора Python">
                  <div className="loading-bar h-full w-1/2 rounded-full bg-[#c8f25c]" />
                </div>
              )}
            </div>
          ) : crash ? (
            <p className="feedback-in break-words rounded-xl border border-[#f08a8a]/30 px-3.5 py-2.5 font-mono text-xs leading-relaxed text-[#f0c9c9]">
              {crash}
            </p>
          ) : result ? (
            <>
              <pre className="feedback-in max-h-72 overflow-auto whitespace-pre-wrap break-words font-mono text-[13px] leading-relaxed text-[#e7f0ea]">
                {result.out && <span>{result.out}</span>}
                {result.err && <span className="text-[#f08a8a]">{result.err}</span>}
                {!result.out && !result.err && (
                  <span className="text-[#7f978a]">
                    {result.status === 'ok'
                      ? '(программа ничего не вывела)'
                      : result.status === 'timeout'
                        ? 'Программа работала слишком долго и была остановлена.'
                        : 'Не удалось выполнить код.'}
                  </span>
                )}
              </pre>
              {friendly && (
                <div className="feedback-in mt-2.5 rounded-xl border border-[#f08a8a]/30 px-3.5 py-2.5 text-xs leading-relaxed text-[#e7d0d0]">
                  <span className="font-medium text-[#f08a8a]">
                    {friendly.type}
                    {friendly.line ? ` · строка ${friendly.line}` : ''}.
                  </span>{' '}
                  {friendly.hint}
                </div>
              )}
            </>
          ) : null}
        </div>
      )}

      <div className="flex items-start gap-2.5 border-t border-code-line bg-code-2 px-4 py-3.5 sm:px-5">
        <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-[#8fa398]" aria-hidden="true" />
        <p className="text-[13px] leading-relaxed text-[#b8cabf]">
          {explanation.replace(/\*\*/g, '').replace(/`/g, '')}
        </p>
      </div>
    </div>
  );
}

function getCommentIndex(line: string): number {
  let quote: string | null = null;

  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    if (quote) {
      if (char === '\\') {
        index += 1;
      } else if (char === quote) {
        quote = null;
      }
    } else if (char === '"' || char === "'") {
      quote = char;
    } else if (char === '#') {
      return index;
    }
  }

  return -1;
}

export function HighlightedLine({ line }: { line: string }) {
  const commentIndex = getCommentIndex(line);

  if (commentIndex >= 0) {
    const before = line.slice(0, commentIndex);
    const comment = line.slice(commentIndex);
    return (
      <>
        {before.length > 0 && highlightNonComment(before)}
        <span className="tok-comment">{comment}</span>
      </>
    );
  }

  return <>{highlightNonComment(line)}</>;
}

function highlightNonComment(text: string): ReactElement[] {
  const tokens: Token[] = [];

  const collect = (pattern: RegExp, type: Token['type']) => {
    pattern.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = pattern.exec(text)) !== null) {
      if (match[0].length === 0) {
        pattern.lastIndex += 1;
        continue;
      }
      const start = match.index;
      const end = start + match[0].length;
      if (!tokens.some((token) => start < token.end && end > token.start)) {
        tokens.push({ start, end, type });
      }
    }
  };

  collect(STRING_PATTERN, 'string');
  collect(KEYWORD_PATTERN, 'keyword');
  collect(BUILTIN_PATTERN, 'builtin');
  collect(NUMBER_PATTERN, 'number');

  tokens.sort((a, b) => a.start - b.start);

  const parts: ReactElement[] = [];
  let position = 0;

  tokens.forEach((token, index) => {
    if (token.start > position) {
      parts.push(<span key={`plain-${index}-${position}`}>{text.slice(position, token.start)}</span>);
    }
    parts.push(
      <span key={`token-${index}-${token.start}`} className={TOKEN_CLASS[token.type]}>
        {text.slice(token.start, token.end)}
      </span>,
    );
    position = token.end;
  });

  if (position < text.length) {
    parts.push(<span key={`tail-${position}`}>{text.slice(position)}</span>);
  }

  if (parts.length === 0) {
    parts.push(<span key="empty">{text}</span>);
  }

  return parts;
}

import { useRef, type KeyboardEvent } from 'react';
import { Indent } from 'lucide-react';
import { WindowDots } from './ui';

interface CodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  onRun?: () => void;
  minRows?: number;
  ariaLabel?: string;
  title?: string;
}

export default function CodeEditor({
  value,
  onChange,
  onRun,
  minRows = 8,
  ariaLabel = 'Редактор кода Python',
  title = 'main.py',
}: CodeEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);
  const lineCount = Math.max(value.split('\n').length, minRows);

  const insert = (target: HTMLTextAreaElement, text: string) => {
    const { selectionStart, selectionEnd } = target;
    const atEnd = selectionEnd === value.length;
    onChange(`${value.slice(0, selectionStart)}${text}${value.slice(selectionEnd)}`);
    requestAnimationFrame(() => {
      target.setSelectionRange(selectionStart + text.length, selectionStart + text.length);
      if (atEnd) target.scrollTop = target.scrollHeight;
    });
  };

  const indentation = (beforeCaret: string) => {
    const line = beforeCaret.slice(beforeCaret.lastIndexOf('\n') + 1);
    return (line.match(/^[\t ]*/)?.[0] ?? '') + (line.trimEnd().endsWith(':') ? '    ' : '');
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.nativeEvent.isComposing) return;
    if (event.key === 'Tab' && !event.shiftKey) {
      event.preventDefault();
      insert(event.currentTarget, '    ');
      return;
    }
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault();
      onRun?.();
    } else if (event.key === 'Enter' && !event.shiftKey && !event.altKey) {
      const indent = indentation(value.slice(0, event.currentTarget.selectionStart));
      if (indent) {
        event.preventDefault();
        insert(event.currentTarget, `\n${indent}`);
      }
    }
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-code-line bg-code transition-colors focus-within:border-[#c8f25c]/50">
      <div className="flex items-center justify-between gap-2 border-b border-code-line bg-code-2 px-3 py-1 sm:gap-3 sm:px-4 sm:py-2.5">
        <div className="flex min-w-0 items-center gap-3">
          <span className="hidden sm:block"><WindowDots /></span>
          <span className="truncate font-mono text-xs text-[#b8cabf]">{title}</span>
        </div>
        <button
          type="button"
          aria-label="Вставить отступ: 4 пробела"
          onPointerDown={(event) => event.preventDefault()}
          className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg px-2 text-xs text-[#b8cabf] active:bg-code sm:hidden"
          onClick={() => {
            const target = textareaRef.current;
            if (!target) return;
            target.focus({ preventScroll: true });
            insert(target, '    ');
          }}
        >
          <Indent className="h-4 w-4" aria-hidden="true" />
          Отступ
        </button>
        <div className="hidden shrink-0 items-center gap-2 font-mono text-[11px] text-[#8fa398] sm:flex">
          <span>Python 3</span>
          <span aria-hidden="true">·</span>
          <span className="text-[#b8cabf]">редактор</span>
        </div>
      </div>

      <div className="flex">
        <div className="relative w-9 shrink-0 select-none border-r border-code-line bg-code-2/60 sm:w-12" aria-hidden="true">
          <div ref={gutterRef} className="absolute inset-0 overflow-hidden py-3 pr-1.5 text-right font-mono text-xs leading-6 tabular-nums text-[#7f978a] sm:py-3.5 sm:pr-3">
            {Array.from({ length: lineCount }, (_, index) => <div key={index}>{index + 1}</div>)}
          </div>
        </div>
        <textarea
          ref={textareaRef}
          value={value}
          aria-label={ariaLabel}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          autoComplete="off"
          wrap="off"
          onChange={(event) => {
            // Некоторые экранные клавиатуры передают перенос строки только через input.
            const area = event.currentTarget;
            if ((event.nativeEvent as InputEvent).inputType === 'insertLineBreak') {
              const indent = indentation(area.value.slice(0, area.selectionStart - 1));
              if (indent) area.setRangeText(indent, area.selectionStart, area.selectionEnd, 'end');
            }
            onChange(area.value);
          }}
          onKeyDown={handleKeyDown}
          onScroll={(event) => {
            if (gutterRef.current) gutterRef.current.scrollTop = event.currentTarget.scrollTop;
          }}
          rows={lineCount}
          className="code-area lesson-editor min-w-0 flex-1 resize-none bg-transparent p-3 font-mono text-base leading-6 text-[#e7f0ea] caret-[#c8f25c] outline-none sm:min-h-[240px] sm:resize-y sm:px-4 sm:py-3.5 sm:text-[13px]"
          style={{ tabSize: 4 }}
        />
      </div>
    </div>
  );
}

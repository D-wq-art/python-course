import { useRef, type KeyboardEvent } from 'react';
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
  minRows = 12,
  ariaLabel = 'Редактор кода Python',
  title = 'main.py',
}: CodeEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);
  const lineCount = Math.max(value.split('\n').length, minRows);

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Tab') {
      event.preventDefault();
      const target = event.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const next = `${value.slice(0, start)}    ${value.slice(end)}`;
      onChange(next);
      requestAnimationFrame(() => {
        target.selectionStart = start + 4;
        target.selectionEnd = start + 4;
      });
      return;
    }
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault();
      onRun?.();
    }
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-code-line bg-code transition-colors focus-within:border-[#c8f25c]/50">
      <div className="flex items-center justify-between gap-3 border-b border-code-line bg-code-2 px-4 py-2.5">
        <div className="flex min-w-0 items-center gap-3">
          <WindowDots />
          <span className="truncate font-mono text-xs text-[#b8cabf]">{title}</span>
        </div>
        <div className="flex shrink-0 items-center gap-2 font-mono text-[11px] text-[#8fa398]">
          <span className="hidden sm:inline">Python 3</span>
          <span aria-hidden="true" className="hidden sm:inline">·</span>
          <span className="text-[#b8cabf]">редактор</span>
        </div>
      </div>

      <div className="relative flex">
        <div
          ref={gutterRef}
          className="shrink-0 select-none overflow-hidden border-r border-code-line bg-code-2/60 py-3.5 pl-3 pr-3 text-right font-mono text-xs leading-6 tabular-nums text-[#53665c]"
          aria-hidden="true"
        >
          {Array.from({ length: lineCount }, (_, index) => (
            <div key={index}>{index + 1}</div>
          ))}
        </div>
        <textarea
          ref={textareaRef}
          value={value}
          aria-label={ariaLabel}
          spellCheck={false}
          wrap="off"
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={handleKeyDown}
          onScroll={(event) => {
            if (gutterRef.current) gutterRef.current.scrollTop = event.currentTarget.scrollTop;
          }}
          rows={Math.max(lineCount, minRows)}
          className="code-area min-h-[240px] flex-1 resize-y bg-transparent px-4 py-3.5 font-mono text-[13px] leading-6 text-[#e7f0ea] caret-[#c8f25c] outline-none"
          style={{ tabSize: 4 }}
        />
      </div>
    </div>
  );
}

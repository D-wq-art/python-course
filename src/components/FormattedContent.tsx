import type { ReactNode } from 'react';

interface FormattedContentProps {
  content: string;
  compact?: boolean;
}

const codeBlockClass =
  'my-4 overflow-x-auto rounded-xl border border-code-line bg-code p-4 font-mono text-[13px] leading-6 text-[#e2ece6]';

export default function FormattedContent({ content, compact = false }: FormattedContentProps) {
  const lines = content.split('\n');
  const elements: ReactNode[] = [];
  let inCodeBlock = false;
  let codeContent = '';
  let blockIndex = 0;

  const push = (element: ReactNode) => {
    elements.push(element);
    blockIndex += 1;
  };

  const bulletSpacing = compact ? 'my-1' : 'my-2';

  lines.forEach((line) => {
    if (line.startsWith('```')) {
      if (inCodeBlock) {
        push(
          <pre key={`code-${blockIndex}`} className={codeBlockClass}>
            <code>{codeContent.trim()}</code>
          </pre>,
        );
        codeContent = '';
        inCodeBlock = false;
      } else {
        inCodeBlock = true;
      }
      return;
    }

    if (inCodeBlock) {
      codeContent += `${line}\n`;
      return;
    }

    if (line.startsWith('#### ')) {
      push(
        <h4 key={blockIndex} className="mb-2 mt-5 font-display text-base font-medium text-ink">
          {inline(line.slice(5))}
        </h4>,
      );
    } else if (line.startsWith('### ')) {
      push(
        <h3 key={blockIndex} className="mb-2.5 mt-6 font-display text-lg font-semibold text-ink sm:text-xl">
          {inline(line.slice(4))}
        </h3>,
      );
    } else if (line.startsWith('## ') || line.startsWith('# ')) {
      push(
        <h2
          key={blockIndex}
          className="mb-3 mt-8 font-display text-2xl font-semibold tracking-[-0.02em] text-ink first:mt-0"
        >
          {inline(line.startsWith('## ') ? line.slice(3) : line.slice(2))}
        </h2>,
      );
    } else if (line.startsWith('- **')) {
      const match = line.match(/- \*\*(.+?)\*\*\s*[—–-]\s*(.+)/);
      push(
        <div key={blockIndex} className={`${bulletSpacing} ml-0.5 flex items-start gap-2.5`}>
          <span className="mt-[0.55rem] h-1.5 w-1.5 shrink-0 rounded-[2px] bg-faint" aria-hidden="true" />
          <span className="leading-relaxed text-muted">
            {match ? (
              <>
                <strong className="font-semibold text-ink">{match[1]}</strong> — {inline(match[2])}
              </>
            ) : (
              inline(line.slice(2))
            )}
          </span>
        </div>,
      );
    } else if (line.startsWith('- ')) {
      push(
        <div key={blockIndex} className={`${bulletSpacing} ml-0.5 flex items-start gap-2.5`}>
          <span className="mt-[0.55rem] h-1.5 w-1.5 shrink-0 rounded-[2px] bg-faint" aria-hidden="true" />
          <span className="leading-relaxed text-muted">{inline(line.slice(2))}</span>
        </div>,
      );
    } else if (/^\d+\.\s/.test(line)) {
      const match = line.match(/^(\d+)\.\s(.+)/);
      push(
        <div key={blockIndex} className={`${bulletSpacing} ml-0.5 flex items-start gap-2.5`}>
          <span className="w-5 shrink-0 text-right font-mono text-xs font-medium leading-6 tabular-nums text-faint">
            {match?.[1]}.
          </span>
          <span className="leading-relaxed text-muted">{inline(match?.[2] || line)}</span>
        </div>,
      );
    } else if (line.startsWith('| ')) {
      const cells = line
        .split('|')
        .filter((cell) => cell.trim())
        .map((cell) => cell.trim());
      if (cells.some((cell) => /^-+$/.test(cell))) return;
      push(
        <div key={blockIndex} className="flex gap-4 border-b border-line py-2.5 text-sm last:border-b-0">
          {cells.map((cell, index) => (
            <span
              key={index}
              className={
                index === 0
                  ? 'min-w-[90px] font-mono text-[13px] font-medium text-ink'
                  : 'flex-1 leading-relaxed text-muted'
              }
            >
              {inline(cell)}
            </span>
          ))}
        </div>,
      );
    } else if (line.startsWith('> ')) {
      push(
        <blockquote
          key={blockIndex}
          className="my-4 rounded-r-xl border-l-2 border-line-strong bg-panel-2/70 px-4 py-3 text-[15px] leading-relaxed text-muted"
        >
          {inline(line.slice(2))}
        </blockquote>,
      );
    } else if (line.trim() === '') {
      push(<div key={blockIndex} className={compact ? 'h-2' : 'h-3'} />);
    } else {
      push(
        <p
          key={blockIndex}
          className={
            compact
              ? 'my-1.5 text-sm leading-relaxed text-muted'
              : 'my-3 text-[15px] leading-[1.8] text-muted'
          }
        >
          {inline(line)}
        </p>,
      );
    }
  });

  if (inCodeBlock && codeContent.trim()) {
    push(
      <pre key={`code-${blockIndex}`} className={codeBlockClass}>
        <code>{codeContent.trim()}</code>
      </pre>,
    );
  }

  return <>{elements}</>;
}

function inline(text: string): ReactNode {
  const parts: ReactNode[] = [];
  let remaining = text;
  let key = 0;

  while (remaining.length > 0) {
    const boldMatch = remaining.match(/\*\*(.+?)\*\*/);
    const codeMatch = remaining.match(/`([^`]+)`/);
    const linkMatch = remaining.match(/\[([^\]]+)\]\(([^)]+)\)/);

    const matches = [
      boldMatch ? { type: 'bold' as const, match: boldMatch, index: boldMatch.index! } : null,
      codeMatch ? { type: 'code' as const, match: codeMatch, index: codeMatch.index! } : null,
      linkMatch ? { type: 'link' as const, match: linkMatch, index: linkMatch.index! } : null,
    ]
      .filter((item): item is NonNullable<typeof item> => Boolean(item))
      .sort((a, b) => a.index - b.index);

    if (matches.length === 0) {
      parts.push(<span key={key++}>{remaining}</span>);
      break;
    }

    const first = matches[0];
    if (first.index > 0) {
      parts.push(<span key={key++}>{remaining.slice(0, first.index)}</span>);
    }

    if (first.type === 'bold') {
      parts.push(
        <strong key={key++} className="font-semibold text-ink">
          {first.match[1]}
        </strong>,
      );
    } else if (first.type === 'code') {
      parts.push(
        <code
          key={key++}
          className="rounded-md border border-line bg-panel-2 px-1.5 py-0.5 font-mono text-[0.85em] text-ink"
        >
          {first.match[1]}
        </code>,
      );
    } else {
      parts.push(
        <a
          key={key++}
          href={first.match[2]}
          className="font-medium text-accent underline decoration-accent/40 underline-offset-4 transition-colors hover:decoration-accent"
          target="_blank"
          rel="noopener noreferrer"
        >
          {first.match[1]}
        </a>,
      );
    }
    remaining = remaining.slice(first.index + first.match[0].length);
  }

  return <>{parts}</>;
}

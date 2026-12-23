import type { ReactNode } from 'react';

interface FormattedContentProps {
  content: string;
  compact?: boolean;
}

const codeBlockClass =
  'lesson-code my-4 overflow-x-auto rounded-xl border border-code-line bg-code p-3 font-mono text-[13px] leading-6 text-[#e2ece6] sm:p-4';

function isTableLine(line: string): boolean {
  const trimmed = line.trim();
  return trimmed.startsWith('|') && trimmed.endsWith('|');
}

function parseTableRow(line: string): string[] {
  // Делим по «|» только вне `кода`: внутри ячеек встречаются операторы вроде `a | b`.
  const trimmed = line.trim().replace(/^\|/, '').replace(/\|$/, '');
  const cells: string[] = [];
  let current = '';
  let inCode = false;
  for (let index = 0; index < trimmed.length; index += 1) {
    const char = trimmed[index];
    if (char === '\\' && trimmed[index + 1] === '|') {
      current += '|';
      index += 1;
    } else if (char === '`') {
      inCode = !inCode;
      current += char;
    } else if (char === '|' && !inCode) {
      cells.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  cells.push(current.trim());
  return cells;
}

function isTableSeparator(cells: string[]): boolean {
  return cells.length > 0 && cells.every((cell) => /^:?-{3,}:?$/.test(cell));
}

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

  for (let lineIndex = 0; lineIndex < lines.length; lineIndex += 1) {
    const line = lines[lineIndex];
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
      continue;
    }

    if (inCodeBlock) {
      codeContent += `${line}\n`;
      continue;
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
    } else if (isTableLine(line)) {
      const tableLines: string[] = [];
      while (lineIndex < lines.length && isTableLine(lines[lineIndex])) {
        tableLines.push(lines[lineIndex]);
        lineIndex += 1;
      }
      lineIndex -= 1;

      const rows = tableLines
        .map(parseTableRow)
        .filter((cells) => !isTableSeparator(cells));

      if (rows.length > 0) {
        const [header, ...body] = rows;
        push(
          <div key={blockIndex} className="lesson-table my-4 overflow-x-auto rounded-xl border border-line">
            <table className="min-w-[520px] w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-line bg-panel-2/60">
                  {header.map((cell, index) => (
                    <th
                      key={index}
                      className="px-3 py-2.5 font-display text-[13px] font-semibold text-ink sm:px-4"
                    >
                      {inline(cell)}
                    </th>
                  ))}
                </tr>
              </thead>
              {body.length > 0 && (
                <tbody>
                  {body.map((row, rowIndex) => (
                    <tr key={rowIndex} className="border-b border-line last:border-b-0">
                      {row.map((cell, cellIndex) => (
                        <td
                          key={cellIndex}
                          className={
                            cellIndex === 0
                              ? 'px-3 py-2.5 align-top font-mono text-[13px] font-medium text-ink sm:px-4'
                              : 'px-3 py-2.5 align-top leading-relaxed text-muted sm:px-4'
                          }
                        >
                          {inline(cell)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              )}
            </table>
          </div>,
        );
      }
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
      push(<div key={blockIndex} className={compact ? 'hidden sm:block sm:h-2' : 'hidden sm:block sm:h-3'} />);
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
  }

  if (inCodeBlock && codeContent.trim()) {
    push(
      <pre key={`code-${blockIndex}`} className={codeBlockClass}>
        <code>{codeContent.trim()}</code>
      </pre>,
    );
  }

  return <>{elements}</>;
}

function safeHref(raw: string): string | null {
  try {
    const url = new URL(raw);
    return ['http:', 'https:', 'mailto:'].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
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
      const href = safeHref(first.match[2]);
      parts.push(
        href ? (
          <a
            key={key++}
            href={href}
            className="font-medium text-accent underline decoration-accent/40 underline-offset-4 transition-colors hover:decoration-accent"
            target="_blank"
            rel="noopener noreferrer"
          >
            {first.match[1]}
          </a>
        ) : (
          <span key={key++}>{first.match[1]}</span>
        ),
      );
    }
    remaining = remaining.slice(first.index + first.match[0].length);
  }

  return <>{parts}</>;
}

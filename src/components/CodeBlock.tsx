import { useState } from 'react';

interface CodeBlockProps {
  code: string;
  title: string;
  explanation: string;
}

export default function CodeBlock({ code, title, explanation }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="rounded-2xl overflow-hidden border border-gray-800 bg-gray-900 my-6">
      <div className="flex items-center justify-between px-4 py-3 bg-gray-800/50 border-b border-gray-800">
        <div className="flex items-center gap-2">
          <div className="flex gap-1.5">
            <div className="w-3 h-3 rounded-full bg-red-500/80" />
            <div className="w-3 h-3 rounded-full bg-yellow-500/80" />
            <div className="w-3 h-3 rounded-full bg-green-500/80" />
          </div>
          <span className="text-sm text-gray-400 ml-2 font-mono">{title}</span>
        </div>
        <button
          onClick={handleCopy}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-gray-700/50 hover:bg-gray-700 text-gray-400 hover:text-gray-200 transition-colors"
        >
          {copied ? (
            <>
              <svg className="w-3.5 h-3.5 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
              <span className="text-green-400">Скопировано!</span>
            </>
          ) : (
            <>
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
              Копировать
            </>
          )}
        </button>
      </div>
      <div className="p-4 overflow-x-auto">
        <pre className="text-sm leading-relaxed">
          <code className="text-gray-300">
            {code.split('\n').map((line, i) => (
              <div key={i} className="flex">
                <span className="inline-block w-8 text-right mr-4 text-gray-600 select-none text-xs leading-relaxed">
                  {i + 1}
                </span>
                <span className="flex-1">
                  <HighlightedLine line={line} />
                </span>
              </div>
            ))}
          </code>
        </pre>
      </div>
      <div className="px-4 py-3 bg-blue-500/5 border-t border-gray-800">
        <p className="text-sm text-blue-300/80 flex items-start gap-2">
          <span className="text-blue-400 mt-0.5">💡</span>
          {explanation}
        </p>
      </div>
    </div>
  );
}

function HighlightedLine({ line }: { line: string }) {
  // Simple syntax highlighting for Python
  const highlightLine = (text: string): JSX.Element[] => {
    const parts: JSX.Element[] = [];
    let remaining = text;
    let key = 0;

    // Comment
    const commentMatch = remaining.match(/^(.*?)(#.*)$/);
    if (commentMatch) {
      const beforeComment = commentMatch[1];
      const comment = commentMatch[2];
      parts.push(...highlightNonComment(beforeComment, key));
      parts.push(<span key={`c-${key + 100}`} className="text-gray-500 italic">{comment}</span>);
      return parts;
    }

    return highlightNonComment(text, 0);
  };

  const highlightNonComment = (text: string, startKey: number): JSX.Element[] => {
    const parts: JSX.Element[] = [];
    const keywords = /\b(def|class|if|elif|else|for|while|return|import|from|as|try|except|finally|raise|with|in|not|and|or|is|None|True|False|break|continue|pass|lambda|yield|global|nonlocal|assert|del)\b/g;
    const builtins = /\b(print|len|range|int|float|str|bool|list|dict|set|tuple|type|input|open|sorted|filter|map|enumerate|zip|min|max|sum|abs|round|super|isinstance)\b/g;
    const strings = /(["'])(?:(?!\1).)*?\1|f(["'])(?:(?!\2).)*?\2/g;
    const numbers = /\b(\d+\.?\d*)\b/g;

    // Tokenize
    const tokens: { start: number; end: number; type: string }[] = [];

    // Find strings first
    let match;
    const strRegex = /(["'])(?:(?=(\\?))\2.)*?\1|f(["'])(?:(?=(\\?))\4.)*?\3/g;
    while ((match = strRegex.exec(text)) !== null) {
      tokens.push({ start: match.index, end: match.index + match[0].length, type: 'string' });
    }

    // Find keywords
    const kwRegex = /\b(def|class|if|elif|else|for|while|return|import|from|as|try|except|finally|raise|with|in|not|and|or|is|None|True|False|break|continue|pass|lambda|yield)\b/g;
    while ((match = kwRegex.exec(text)) !== null) {
      if (!tokens.some(t => match!.index >= t.start && match!.index < t.end)) {
        tokens.push({ start: match.index, end: match.index + match[0].length, type: 'keyword' });
      }
    }

    // Find builtins
    const biRegex = /\b(print|len|range|int|float|str|bool|list|dict|set|tuple|type|input|open|sorted|filter|map|enumerate|zip|min|max|sum|abs|round|super|isinstance)\b/g;
    while ((match = biRegex.exec(text)) !== null) {
      if (!tokens.some(t => match!.index >= t.start && match!.index < t.end)) {
        tokens.push({ start: match.index, end: match.index + match[0].length, type: 'builtin' });
      }
    }

    // Find numbers
    const numRegex = /\b(\d+\.?\d*)\b/g;
    while ((match = numRegex.exec(text)) !== null) {
      if (!tokens.some(t => match!.index >= t.start && match!.index < t.end)) {
        tokens.push({ start: match.index, end: match.index + match[0].length, type: 'number' });
      }
    }

    // Sort by position
    tokens.sort((a, b) => a.start - b.start);

    // Build highlighted parts
    let pos = 0;
    for (const token of tokens) {
      if (token.start > pos) {
        parts.push(<span key={startKey + pos}>{text.slice(pos, token.start)}</span>);
      }
      const tokenText = text.slice(token.start, token.end);
      const className = {
        'keyword': 'text-purple-400 font-medium',
        'builtin': 'text-blue-400',
        'string': 'text-green-400',
        'number': 'text-orange-400',
      }[token.type] || '';
      parts.push(<span key={startKey + token.start} className={className}>{tokenText}</span>);
      pos = token.end;
    }
    if (pos < text.length) {
      parts.push(<span key={startKey + pos}>{text.slice(pos)}</span>);
    }

    if (parts.length === 0) {
      parts.push(<span key={startKey}>{text}</span>);
    }

    return parts;
  };

  return <>{highlightLine(line)}</>;
}

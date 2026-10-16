import { useParams, Link, useNavigate } from 'react-router-dom';
import { getLessonById, lessons } from '../data/lessons';
import CodeBlock from './CodeBlock';
import { useState } from 'react';

interface LessonPageProps {
  completedLessons: number[];
  markLessonComplete: (id: number) => void;
}

export default function LessonPage({ completedLessons, markLessonComplete }: LessonPageProps) {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const lessonId = parseInt(id || '1');
  const lesson = getLessonById(lessonId);
  const [quizAnswer, setQuizAnswer] = useState<number | null>(null);
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  if (!lesson) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center">
        <h2 className="text-2xl font-bold mb-4">Урок не найден</h2>
        <Link to="/" className="text-blue-400 hover:text-blue-300">← Вернуться на главную</Link>
      </div>
    );
  }

  const currentLessonIndex = lessons.findIndex(l => l.id === lessonId);
  const prevLesson = currentLessonIndex > 0 ? lessons[currentLessonIndex - 1] : null;
  const nextLesson = currentLessonIndex < lessons.length - 1 ? lessons[currentLessonIndex + 1] : null;
  const isCompleted = completedLessons.includes(lessonId);

  const handleQuizSubmit = () => {
    setQuizSubmitted(true);
  };

  const handleMarkComplete = () => {
    markLessonComplete(lessonId);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-gray-500 mb-6">
        <Link to="/" className="hover:text-gray-300 transition-colors">Главная</Link>
        <span>/</span>
        <span className="text-gray-400">{lesson.module}</span>
        <span>/</span>
        <span className="text-gray-300">{lesson.title}</span>
      </div>

      {/* Navigation arrows */}
      <div className="flex items-center justify-between mb-6">
        {prevLesson ? (
          <Link
            to={`/lesson/${prevLesson.id}`}
            className="flex items-center gap-2 text-sm text-gray-400 hover:text-blue-400 transition-colors"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            {prevLesson.title}
          </Link>
        ) : <div />}
        <span className="text-xs text-gray-600">Урок {lessonId} из {lessons.length}</span>
        {nextLesson ? (
          <Link
            to={`/lesson/${nextLesson.id}`}
            className="flex items-center gap-2 text-sm text-gray-400 hover:text-blue-400 transition-colors"
          >
            {nextLesson.title}
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </Link>
        ) : <div />}
      </div>

      {/* Lesson header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-3">
          <span className="px-3 py-1 bg-blue-500/20 text-blue-300 text-xs font-medium rounded-full border border-blue-500/30">
            {lesson.module}
          </span>
          {isCompleted && (
            <span className="px-3 py-1 bg-green-500/20 text-green-300 text-xs font-medium rounded-full border border-green-500/30 flex items-center gap-1">
              <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
              </svg>
              Пройден
            </span>
          )}
        </div>
        <h1 className="text-3xl sm:text-4xl font-bold mb-2">{lesson.title}</h1>
        <p className="text-gray-400 text-lg">{lesson.description}</p>
      </div>

      {/* Lesson content */}
      <div className="prose prose-invert max-w-none mb-10">
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 sm:p-8">
          <FormattedContent content={lesson.content} />
        </div>
      </div>

      {/* Code examples */}
      {lesson.codeExamples.length > 0 && (
        <div className="mb-10">
          <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
            <span className="text-2xl">💻</span>
            Примеры кода
          </h2>
          {lesson.codeExamples.map((example, index) => (
            <CodeBlock
              key={index}
              code={example.code}
              title={example.title}
              explanation={example.explanation}
            />
          ))}
        </div>
      )}

      {/* Quiz */}
      {lesson.quiz && (
        <div className="mb-10">
          <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
            <span className="text-2xl">🧠</span>
            Проверь себя
          </h2>
          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6">
            <p className="text-lg font-medium mb-4">{lesson.quiz.question}</p>
            <div className="space-y-3">
              {lesson.quiz.options.map((option, index) => {
                let optionStyle = 'border-gray-700 hover:border-gray-600 hover:bg-gray-800/50';
                if (quizSubmitted) {
                  if (index === lesson.quiz!.correctAnswer) {
                    optionStyle = 'border-green-500/50 bg-green-500/10 text-green-300';
                  } else if (index === quizAnswer && index !== lesson.quiz!.correctAnswer) {
                    optionStyle = 'border-red-500/50 bg-red-500/10 text-red-300';
                  } else {
                    optionStyle = 'border-gray-800 opacity-50';
                  }
                } else if (quizAnswer === index) {
                  optionStyle = 'border-blue-500/50 bg-blue-500/10 text-blue-300';
                }

                return (
                  <button
                    key={index}
                    onClick={() => !quizSubmitted && setQuizAnswer(index)}
                    className={`w-full text-left p-4 rounded-xl border transition-all ${optionStyle}`}
                    disabled={quizSubmitted}
                  >
                    <div className="flex items-center gap-3">
                      <span className={`w-7 h-7 rounded-full border-2 flex items-center justify-center text-xs font-bold flex-shrink-0 ${
                        quizSubmitted && index === lesson.quiz!.correctAnswer
                          ? 'border-green-500 bg-green-500 text-white'
                          : quizSubmitted && index === quizAnswer && index !== lesson.quiz!.correctAnswer
                          ? 'border-red-500 bg-red-500 text-white'
                          : quizAnswer === index
                          ? 'border-blue-500 bg-blue-500/20 text-blue-400'
                          : 'border-gray-600 text-gray-500'
                      }`}>
                        {String.fromCharCode(65 + index)}
                      </span>
                      <span>{option}</span>
                      {quizSubmitted && index === lesson.quiz!.correctAnswer && (
                        <svg className="w-5 h-5 text-green-400 ml-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
            
            {!quizSubmitted ? (
              <button
                onClick={handleQuizSubmit}
                disabled={quizAnswer === null}
                className="mt-4 px-6 py-2.5 bg-blue-500 hover:bg-blue-600 disabled:bg-gray-700 disabled:text-gray-500 text-white rounded-xl font-medium transition-colors"
              >
                Проверить ответ
              </button>
            ) : (
              <div className={`mt-4 p-4 rounded-xl ${
                quizAnswer === lesson.quiz.correctAnswer
                  ? 'bg-green-500/10 border border-green-500/30 text-green-300'
                  : 'bg-red-500/10 border border-red-500/30 text-red-300'
              }`}>
                {quizAnswer === lesson.quiz.correctAnswer
                  ? '✅ Правильно! Отличная работа!'
                  : `❌ Неправильно. Правильный ответ: ${lesson.quiz.options[lesson.quiz.correctAnswer]}`
                }
              </div>
            )}
          </div>
        </div>
      )}

      {/* Mark complete & Navigation */}
      <div className="border-t border-gray-800 pt-8 mt-8">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          {!isCompleted ? (
            <button
              onClick={handleMarkComplete}
              className="w-full sm:w-auto px-6 py-3 bg-gradient-to-r from-green-500 to-emerald-600 rounded-xl font-medium text-white shadow-lg shadow-green-500/20 hover:shadow-green-500/30 transition-all hover:scale-105 flex items-center justify-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
              Отметить урок пройденным
            </button>
          ) : (
            <div className="flex items-center gap-2 text-green-400">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span className="font-medium">Урок пройден!</span>
            </div>
          )}

          <div className="flex gap-3">
            {prevLesson && (
              <button
                onClick={() => navigate(`/lesson/${prevLesson.id}`)}
                className="px-4 py-2.5 bg-gray-800 hover:bg-gray-700 rounded-xl text-sm font-medium text-gray-300 transition-colors border border-gray-700"
              >
                ← Назад
              </button>
            )}
            {nextLesson && (
              <button
                onClick={() => navigate(`/lesson/${nextLesson.id}`)}
                className="px-4 py-2.5 bg-blue-500/20 hover:bg-blue-500/30 rounded-xl text-sm font-medium text-blue-300 transition-colors border border-blue-500/30"
              >
                Далее →
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function FormattedContent({ content }: { content: string }) {
  const lines = content.split('\n');
  const elements: JSX.Element[] = [];
  let inCodeBlock = false;
  let codeContent = '';
  let codeLanguage = '';

  lines.forEach((line, index) => {
    if (line.startsWith('```')) {
      if (inCodeBlock) {
        elements.push(
          <pre key={`code-${index}`} className="bg-gray-800 rounded-xl p-4 my-3 overflow-x-auto">
            <code className="text-sm text-gray-300 font-mono">{codeContent.trim()}</code>
          </pre>
        );
        codeContent = '';
        inCodeBlock = false;
      } else {
        inCodeBlock = true;
        codeLanguage = line.slice(3);
      }
      return;
    }

    if (inCodeBlock) {
      codeContent += line + '\n';
      return;
    }

    if (line.startsWith('## ')) {
      elements.push(
        <h2 key={index} className="text-2xl font-bold mt-6 mb-3 text-white">
          {line.slice(3)}
        </h2>
      );
    } else if (line.startsWith('### ')) {
      elements.push(
        <h3 key={index} className="text-lg font-semibold mt-5 mb-2 text-gray-200">
          {line.slice(4)}
        </h3>
      );
    } else if (line.startsWith('- **')) {
      const match = line.match(/- \*\*(.+?)\*\*\s*[—–-]\s*(.+)/);
      if (match) {
        elements.push(
          <div key={index} className="flex items-start gap-2 my-1.5 ml-2">
            <span className="text-blue-400 mt-1">•</span>
            <span><strong className="text-gray-200">{match[1]}</strong> — {formatInline(match[2])}</span>
          </div>
        );
      } else {
        elements.push(
          <div key={index} className="flex items-start gap-2 my-1.5 ml-2">
            <span className="text-blue-400 mt-1">•</span>
            <span>{formatInline(line.slice(2))}</span>
          </div>
        );
      }
    } else if (line.startsWith('- ')) {
      elements.push(
        <div key={index} className="flex items-start gap-2 my-1.5 ml-2">
          <span className="text-blue-400 mt-1">•</span>
          <span>{formatInline(line.slice(2))}</span>
        </div>
      );
    } else if (/^\d+\.\s/.test(line)) {
      const match = line.match(/^(\d+)\.\s(.+)/);
      if (match) {
        elements.push(
          <div key={index} className="flex items-start gap-3 my-1.5 ml-2">
            <span className="text-blue-400 font-bold text-sm min-w-[1.5rem] text-right">{match[1]}.</span>
            <span>{formatInline(match[2])}</span>
          </div>
        );
      }
    } else if (line.startsWith('| ')) {
      // Simple table rendering
      const cells = line.split('|').filter(c => c.trim()).map(c => c.trim());
      if (cells.some(c => c.match(/^-+$/))) return; // Skip separator
      elements.push(
        <div key={index} className="flex gap-4 py-1.5 border-b border-gray-800 text-sm">
          {cells.map((cell, i) => (
            <span key={i} className={i === 0 ? 'font-medium text-gray-300 min-w-[80px]' : 'text-gray-400 flex-1'}>
              {formatInline(cell)}
            </span>
          ))}
        </div>
      );
    } else if (line.trim() === '') {
      elements.push(<div key={index} className="h-3" />);
    } else {
      elements.push(
        <p key={index} className="text-gray-300 leading-relaxed my-2">
          {formatInline(line)}
        </p>
      );
    }
  });

  return <>{elements}</>;
}

function formatInline(text: string): JSX.Element {
  const parts: JSX.Element[] = [];
  let remaining = text;
  let key = 0;

  while (remaining.length > 0) {
    // Bold
    const boldMatch = remaining.match(/\*\*(.+?)\*\*/);
    // Inline code
    const codeMatch = remaining.match(/`([^`]+)`/);
    // Link
    const linkMatch = remaining.match(/\[([^\]]+)\]\(([^)]+)\)/);

    const matches = [
      boldMatch ? { type: 'bold', match: boldMatch, index: boldMatch.index! } : null,
      codeMatch ? { type: 'code', match: codeMatch, index: codeMatch.index! } : null,
      linkMatch ? { type: 'link', match: linkMatch, index: linkMatch.index! } : null,
    ].filter(Boolean).sort((a, b) => a!.index - b!.index);

    if (matches.length === 0) {
      parts.push(<span key={key++}>{remaining}</span>);
      break;
    }

    const first = matches[0]!;
    if (first.index > 0) {
      parts.push(<span key={key++}>{remaining.slice(0, first.index)}</span>);
    }

    if (first.type === 'bold') {
      parts.push(<strong key={key++} className="text-gray-200 font-semibold">{first.match![1]}</strong>);
      remaining = remaining.slice(first.index + first.match![0].length);
    } else if (first.type === 'code') {
      parts.push(
        <code key={key++} className="px-1.5 py-0.5 bg-gray-800 rounded text-blue-300 text-sm font-mono">
          {first.match![1]}
        </code>
      );
      remaining = remaining.slice(first.index + first.match![0].length);
    } else if (first.type === 'link') {
      parts.push(
        <a key={key++} href={first.match![2]} className="text-blue-400 hover:text-blue-300 underline" target="_blank" rel="noopener noreferrer">
          {first.match![1]}
        </a>
      );
      remaining = remaining.slice(first.index + first.match![0].length);
    }
  }

  return <>{parts}</>;
}

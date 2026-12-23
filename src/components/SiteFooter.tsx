import { Link } from 'react-router-dom';
import { BookOpen, Bug, Github, MessageSquare } from 'lucide-react';
import { lessons, modules } from '../data/lessons';

const REPO_URL = 'https://github.com/D-wq-art/python-course';
const ISSUES_URL = 'https://github.com/D-wq-art/python-course/issues/new';
const AUTHOR_URL = 'https://github.com/D-wq-art';

const linkClass = 'text-sm text-muted transition-colors hover:text-ink';

export default function SiteFooter() {
  return (
    <footer className="mt-8 border-t border-line bg-panel/40 sm:mt-16">
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
        <div className="grid gap-5 sm:grid-cols-2 sm:gap-8 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.1fr)]">
          <div>
            <Link to="/" className="inline-flex items-center font-display text-base font-semibold tracking-[-0.02em] text-ink">
              PY<span className="text-accent">//</span>GENESIS
            </Link>
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-muted">
              Бесплатный интерактивный курс Python: теория, примеры, задачи с автопроверкой и тесты. Прогресс остаётся
              в вашем браузере.
            </p>
            <p className="mt-4 font-mono text-[11px] text-faint">
              {lessons.length} уроков · {modules.length} модулей · Python в браузере
            </p>
          </div>

          <nav aria-label="Разделы курса">
            <h2 className="font-mono text-[11px] uppercase tracking-[0.08em] text-faint">Курс</h2>
            <ul className="mt-3 space-y-2.5">
              <li>
                <Link to="/#modules" className={`${linkClass} inline-flex items-center gap-2`}>
                  <BookOpen className="h-4 w-4 text-faint" aria-hidden="true" />
                  Все уроки
                </Link>
              </li>
              <li>
                <Link to="/game" className={linkClass}>
                  Игра «Найди ошибку»
                </Link>
              </li>
              <li>
                <Link to="/progress" className={linkClass}>
                  Мой прогресс и сертификат
                </Link>
              </li>
              <li>
                <Link to="/mistakes" className={linkClass}>
                  Работа над ошибками
                </Link>
              </li>
              <li>
                <Link to="/faq" className={linkClass}>
                  Частые вопросы
                </Link>
              </li>
            </ul>
          </nav>

          <div>
            <h2 className="font-mono text-[11px] uppercase tracking-[0.08em] text-faint">Обратная связь</h2>
            <ul className="mt-3 space-y-2.5">
              <li>
                <a href={ISSUES_URL} target="_blank" rel="noopener noreferrer" className={`${linkClass} inline-flex items-center gap-2`}>
                  <Bug className="h-4 w-4 text-faint" aria-hidden="true" />
                  Сообщить об ошибке
                </a>
              </li>
              <li>
                <a href={REPO_URL} target="_blank" rel="noopener noreferrer" className={`${linkClass} inline-flex items-center gap-2`}>
                  <Github className="h-4 w-4 text-faint" aria-hidden="true" />
                  Исходный код на GitHub
                </a>
              </li>
              <li>
                <a href={AUTHOR_URL} target="_blank" rel="noopener noreferrer" className={`${linkClass} inline-flex items-center gap-2`}>
                  <MessageSquare className="h-4 w-4 text-faint" aria-hidden="true" />
                  Автор: D-wq-art
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="font-mono text-[11px] uppercase tracking-[0.08em] text-faint">Важно знать</h2>
            <p className="mt-3 text-sm leading-relaxed text-muted">
              Курс бесплатный и не требует регистрации. Прогресс, ошибки и имя для сертификата хранятся только в
              localStorage этого браузера — сделайте резервную копию на странице прогресса.
            </p>
          </div>
        </div>

        <div className="mt-9 flex flex-col gap-2 border-t border-line pt-5 text-xs text-faint sm:flex-row sm:items-center sm:justify-between">
          <span>© 2026 PY//GENESIS. Учебные материалы бесплатны.</span>
          <span>Python выполняется в браузере через Pyodide (Python 3.13).</span>
        </div>
      </div>
    </footer>
  );
}

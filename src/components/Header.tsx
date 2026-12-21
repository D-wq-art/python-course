import { Link, useLocation } from 'react-router-dom';
import { Moon, Sun } from 'lucide-react';
import { lessons } from '../data/lessons';
import { ProgressRing } from './ui';

interface HeaderProps {
  completedLessons: number[];
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
}

const navBase =
  'nav-link inline-flex h-8 items-center rounded-lg px-2 text-xs font-medium transition-colors sm:px-3 sm:text-[13px]';
const navActive = 'bg-panel-2 text-ink';
const navIdle = 'text-muted hover:bg-panel-2/60 hover:text-ink';

export default function Header({ completedLessons, theme, onToggleTheme }: HeaderProps) {
  const location = useLocation();
  const progress = Math.round((completedLessons.length / lessons.length) * 100);
  const inLessons = location.pathname === '/' || location.pathname.startsWith('/lesson');
  const inGame = location.pathname === '/game';
  const inProgress = location.pathname === '/progress';

  return (
    <header className="sticky top-0 z-50 border-b border-line bg-[var(--lab-header)]">
      <div className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-2">
          <Link to="/" className="flex min-w-0 items-center" aria-label="PY//GENESIS — на главную">
            <span className="whitespace-nowrap font-display text-[15px] font-semibold leading-none tracking-[-0.02em] text-ink sm:text-lg">
              PY<span className="text-accent">//</span>GENESIS
            </span>
          </Link>

          <nav aria-label="Основная навигация" className="flex shrink-0 items-center gap-0.5 sm:gap-1">
            <Link
              to="/"
              aria-current={inLessons ? 'page' : undefined}
              className={`${navBase} ${inLessons ? navActive : navIdle}`}
            >
              Уроки
            </Link>
            <Link
              to="/game"
              aria-current={inGame ? 'page' : undefined}
              className={`${navBase} ${inGame ? navActive : navIdle}`}
            >
              Игра
            </Link>
            <Link
              to="/progress"
              aria-current={inProgress ? 'page' : undefined}
              className={`${navBase} ${inProgress ? navActive : navIdle}`}
            >
              Прогресс
            </Link>

            <button
              type="button"
              onClick={onToggleTheme}
              title={theme === 'dark' ? 'Светлая тема' : 'Тёмная тема'}
              aria-label={theme === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему'}
              className="ml-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-line bg-panel-2 text-muted transition-colors hover:border-line-strong hover:text-ink sm:ml-1"
            >
              <span key={theme} className="theme-icon inline-flex">
                {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </span>
            </button>

            <div
              className="ml-1 hidden items-center gap-3 border-l border-line pl-4 lg:flex"
              title={`Пройдено ${completedLessons.length} из ${lessons.length} уроков`}
            >
              <ProgressRing
                percent={progress}
                size={32}
                strokeWidth={9}
                trackColor="var(--lab-line-strong)"
                ariaLabel={`Пройдено ${progress}% курса`}
              />
              <div className="leading-none">
                <div className="font-mono text-xs font-medium tabular-nums text-ink">{progress}%</div>
                <div className="mt-1 text-[11px] text-faint">курс</div>
              </div>
            </div>
          </nav>
        </div>
      </div>
    </header>
  );
}

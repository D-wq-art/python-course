import { Link, useLocation } from 'react-router-dom';
import { BarChart3, BookOpen, Gamepad2, Moon, Sun } from 'lucide-react';
import { lessons } from '../data/lessons';
import { ProgressRing } from './ui';

interface HeaderProps {
  completedLessons: number[];
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
}

const navBase =
  'nav-link flex flex-col items-center justify-center gap-1 rounded-lg px-2 text-xs font-medium sm:h-8 sm:flex-row sm:px-3 sm:text-[13px]';
const navActive = 'bg-panel-2 text-ink';
const navIdle = 'text-muted hover:bg-panel-2/60 hover:text-ink';

export default function Header({ completedLessons, theme, onToggleTheme }: HeaderProps) {
  const location = useLocation();
  const progress = Math.round((completedLessons.length / lessons.length) * 100);
  const inLessons = location.pathname === '/' || location.pathname.startsWith('/lesson');
  const links = [
    { to: '/#modules', label: 'Уроки', icon: BookOpen, active: inLessons },
    { to: '/game', label: 'Игра', icon: Gamepad2, active: location.pathname === '/game' },
    { to: '/progress', label: 'Прогресс', icon: BarChart3, active: location.pathname === '/progress' },
  ];

  return (
    <header className="site-header sticky top-0 z-50 border-b border-line bg-[var(--lab-header)]">
      <div className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8">
        <div className="flex h-13 items-center gap-2 sm:h-16">
          <Link to="/" className="mr-auto flex min-h-11 min-w-0 items-center" aria-label="PY//GENESIS — на главную">
            <span className="whitespace-nowrap font-display text-[15px] font-semibold leading-none tracking-[-0.02em] text-ink sm:text-lg">
              PY<span className="brand-slashes text-accent">//</span>GENESIS
            </span>
          </Link>

          <nav aria-label="Основная навигация" className="site-nav sm:flex sm:shrink-0 sm:items-center sm:gap-1">
            {links.map(({ to, label, icon: Icon, active }) => (
              <Link key={to} to={to} aria-current={active ? 'page' : undefined} className={`${navBase} ${active ? navActive : navIdle}`}>
                <Icon className="h-[18px] w-[18px] sm:hidden" aria-hidden="true" />
                {label}
              </Link>
            ))}
          </nav>

          <span className="shrink-0 font-mono text-xs tabular-nums text-muted sm:hidden" aria-label={`Пройдено ${completedLessons.length} из ${lessons.length} уроков`}>
            {completedLessons.length} / {lessons.length}
          </span>
          <button
              type="button"
              onClick={onToggleTheme}
              title={theme === 'dark' ? 'Светлая тема' : 'Тёмная тема'}
              aria-label={theme === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему'}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-line bg-panel-2 text-muted transition-colors hover:border-line-strong hover:text-ink sm:h-8 sm:w-8"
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
        </div>
      </div>
    </header>
  );
}

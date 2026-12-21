import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { HashRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import Header from './components/Header';
import HomePage from './components/HomePage';
import LessonPage from './components/LessonPage';
import ProgressPage from './components/ProgressPage';
import GamePage from './components/GamePage';
import { lessons, modules } from './data/lessons';
import { clearProgress, loadProgress, saveProgress } from './lib/progress';

type Theme = 'dark' | 'light';

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [pathname]);

  return null;
}

function PageTransition({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();

  return (
    <main className="flex-1">
      <div key={pathname} className="page-enter">
        {children}
      </div>
    </main>
  );
}

function SiteFooter() {
  const { pathname } = useLocation();

  if (pathname !== '/progress') {
    return null;
  }

  return (
    <footer className="mt-16 border-t border-line">
      <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="font-display text-sm font-semibold tracking-[-0.01em] text-ink">
              PY<span className="text-accent">//</span>GENESIS
            </p>
            <p className="mt-1 text-xs text-muted">Теория, практика и тесты в одном курсе</p>
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 font-mono text-xs text-muted">
            <span>Python в браузере</span>
            <span className="hidden sm:inline">
              {lessons.length} уроков · {modules.length} модулей
            </span>
            <span>© 2026 PY//GENESIS</span>
          </div>
        </div>
      </div>
    </footer>
  );
}

function App() {
  const [completedLessons, setCompletedLessons] = useState<number[]>(() => loadProgress().lessons);
  const [completedTasks, setCompletedTasks] = useState<string[]>(() => loadProgress().tasks);
  const [theme, setTheme] = useState<Theme>(() => {
    try {
      const saved = localStorage.getItem('python-course-theme');
      if (saved === 'light' || saved === 'dark') return saved;
      return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });

  useEffect(() => {
    saveProgress({ lessons: completedLessons, tasks: completedTasks });
  }, [completedLessons, completedTasks]);

  useEffect(() => {
    document.documentElement.classList.toggle('light', theme === 'light');
    document.documentElement.style.colorScheme = theme;
    try {
      localStorage.setItem('python-course-theme', theme);
    } catch {
      // Ignore unavailable storage.
    }
  }, [theme]);

  const markLessonComplete = useCallback((lessonId: number) => {
    setCompletedLessons((previous) => (previous.includes(lessonId) ? previous : [...previous, lessonId]));
  }, []);

  const markTaskSolved = useCallback((taskId: string) => {
    setCompletedTasks((previous) => (previous.includes(taskId) ? previous : [...previous, taskId]));
  }, []);

  const resetProgress = useCallback(() => {
    setCompletedLessons([]);
    setCompletedTasks([]);
    clearProgress();
  }, []);

  return (
    <Router>
      <ScrollToTop />
      <div className="flex min-h-screen flex-col bg-canvas text-ink">
        <Header
          completedLessons={completedLessons}
          theme={theme}
          onToggleTheme={() => setTheme((value) => (value === 'dark' ? 'light' : 'dark'))}
        />
        <PageTransition>
          <Routes>
            <Route path="/" element={<HomePage completedLessons={completedLessons} />} />
            <Route
              path="/lesson/:id"
              element={
                <LessonPage
                  completedLessons={completedLessons}
                  completedTasks={completedTasks}
                  markLessonComplete={markLessonComplete}
                  markTaskSolved={markTaskSolved}
                />
              }
            />
            <Route
              path="/progress"
              element={
                <ProgressPage
                  completedLessons={completedLessons}
                  completedTasks={completedTasks}
                  onReset={resetProgress}
                />
              }
            />
            <Route path="/game" element={<GamePage />} />
          </Routes>
        </PageTransition>
        <SiteFooter />
      </div>
    </Router>
  );
}

export default App;

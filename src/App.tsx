import { lazy, Suspense, useCallback, useEffect, useState, type ReactNode } from 'react';
import { HashRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import Header from './components/Header';
import HomePage from './components/HomePage';
import SiteFooter from './components/SiteFooter';

const LessonPage = lazy(() => import('./components/LessonPage'));
const ProgressPage = lazy(() => import('./components/ProgressPage'));
const GamePage = lazy(() => import('./components/GamePage'));
const MistakesPage = lazy(() => import('./components/MistakesPage'));
const FaqPage = lazy(() => import('./components/FaqPage'));
const NotFoundPage = lazy(() => import('./components/NotFoundPage'));
import {
  clearProgress,
  loadCertificateName,
  loadMistakes,
  loadProgress,
  saveCertificateName,
  saveMistakes,
  saveProgress,
  withCompletedLessons,
  type MistakeEntry,
  type ProgressSnapshot,
} from './lib/progress';

type Theme = 'dark' | 'light';

function ScrollToTop() {
  const { pathname, hash, key } = useLocation();

  useEffect(() => {
    if (pathname === '/' && hash === '#modules') {
      document.getElementById('modules')?.scrollIntoView({ behavior: 'instant' });
      return;
    }
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [pathname, hash, key]);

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

function App() {
  const [progress, setProgress] = useState(loadProgress);
  const { lessons: completedLessons, tasks: completedTasks, quizzes: completedQuizzes } = progress;
  const [mistakes, setMistakes] = useState<MistakeEntry[]>(() => loadMistakes());
  const [certificateName, setCertificateName] = useState<string>(() => loadCertificateName());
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
    saveProgress(progress);
  }, [progress]);

  useEffect(() => {
    saveMistakes(mistakes);
  }, [mistakes]);

  useEffect(() => {
    saveCertificateName(certificateName);
  }, [certificateName]);

  useEffect(() => {
    document.documentElement.classList.toggle('light', theme === 'light');
    document.documentElement.style.colorScheme = theme;
    try {
      localStorage.setItem('python-course-theme', theme);
    } catch {
      // Ignore unavailable storage.
    }
  }, [theme]);

  const markReferenceRead = useCallback((lessonId: number) => {
    setProgress((previous) => previous.lessons.includes(lessonId) ? previous : {
      ...previous, lessons: [...previous.lessons, lessonId],
    });
  }, []);

  const markTaskSolved = useCallback((taskId: string) => {
    setProgress((previous) => previous.tasks.includes(taskId) ? previous : withCompletedLessons({
      ...previous, tasks: [...previous.tasks, taskId],
    }));
  }, []);

  const addMistake = useCallback((mistake: MistakeEntry) => {
    setMistakes((previous) => [mistake, ...previous.filter((item) => item.id !== mistake.id)].slice(0, 100));
  }, []);

  const resolveMistake = useCallback((mistakeId: string) => {
    setMistakes((previous) => (previous.some((item) => item.id === mistakeId) ? previous.filter((item) => item.id !== mistakeId) : previous));
  }, []);

  const markQuizSolved = useCallback((id: string) => {
    setProgress((previous) => previous.quizzes.includes(id) ? previous : withCompletedLessons({
      ...previous, quizzes: [...previous.quizzes, id],
    }));
    resolveMistake(id);
  }, [resolveMistake]);

  const clearMistakes = useCallback(() => {
    setMistakes([]);
  }, []);

  const resetProgress = useCallback(() => {
    setProgress({ lessons: [], tasks: [], quizzes: [] });
    setMistakes([]);
    setCertificateName('');
    clearProgress();
  }, []);

  const importProgress = useCallback((snapshot: ProgressSnapshot) => {
    setProgress({ lessons: snapshot.lessons, tasks: snapshot.tasks, quizzes: snapshot.quizzes });
    setMistakes(snapshot.mistakes);
    setCertificateName(snapshot.certificateName);
  }, []);

  return (
    <Router>
      <ScrollToTop />
      <div className="app-shell flex min-h-screen flex-col bg-canvas text-ink">
        <Header
          completedLessons={completedLessons}
          theme={theme}
          onToggleTheme={() => setTheme((value) => (value === 'dark' ? 'light' : 'dark'))}
        />
        <PageTransition>
          <Suspense
            fallback={
              <div
                role="status"
                className="mx-auto flex max-w-3xl items-center justify-center px-4 py-24 text-sm text-muted"
              >
                Загрузка…
              </div>
            }
          >
            <Routes>
              <Route path="/" element={<HomePage completedLessons={completedLessons} />} />
            <Route
              path="/lesson/:id"
              element={
                <LessonPage
                  completedLessons={completedLessons}
                  completedTasks={completedTasks}
                  completedQuizzes={completedQuizzes}
                  onReferenceRead={markReferenceRead}
                  markTaskSolved={markTaskSolved}
                  onMistake={addMistake}
                  onQuizSolved={markQuizSolved}
                />
              }
            />
            <Route
              path="/progress"
              element={
                <ProgressPage
                  completedLessons={completedLessons}
                  completedTasks={completedTasks}
                  completedQuizzes={completedQuizzes}
                  mistakes={mistakes}
                  certificateName={certificateName}
                  onReset={resetProgress}
                  onImport={importProgress}
                  onCertificateNameChange={setCertificateName}
                />
              }
            />
            <Route path="/game" element={<GamePage onMistake={addMistake} onResolved={resolveMistake} />} />
            <Route
              path="/mistakes"
              element={<MistakesPage mistakes={mistakes} onResolved={resolveMistake} onQuizSolved={markQuizSolved} onClear={clearMistakes} />}
            />
            <Route path="/faq" element={<FaqPage />} />
            <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Suspense>
        </PageTransition>
        <SiteFooter />
      </div>
    </Router>
  );
}

export default App;

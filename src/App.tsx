import { useState, useEffect } from 'react';
import { HashRouter as Router, Routes, Route } from 'react-router-dom';
import Header from './components/Header';
import HomePage from './components/HomePage';
import LessonPage from './components/LessonPage';
import ProgressPage from './components/ProgressPage';

function App() {
  const [completedLessons, setCompletedLessons] = useState<number[]>(() => {
    const saved = localStorage.getItem('python-course-progress');
    return saved ? JSON.parse(saved) : [];
  });

  useEffect(() => {
    localStorage.setItem('python-course-progress', JSON.stringify(completedLessons));
  }, [completedLessons]);

  const markLessonComplete = (lessonId: number) => {
    setCompletedLessons(prev => {
      if (prev.includes(lessonId)) return prev;
      return [...prev, lessonId];
    });
  };

  return (
    <Router>
      <div className="min-h-screen bg-gray-950 text-gray-100">
        <Header completedLessons={completedLessons} />
        <Routes>
          <Route
            path="/"
            element={<HomePage completedLessons={completedLessons} />}
          />
          <Route
            path="/lesson/:id"
            element={
              <LessonPage
                completedLessons={completedLessons}
                markLessonComplete={markLessonComplete}
              />
            }
          />
          <Route
            path="/progress"
            element={<ProgressPage completedLessons={completedLessons} />}
          />
        </Routes>
      </div>
    </Router>
  );
}

export default App;

import { Link } from 'react-router-dom';
import { modules, lessons } from '../data/lessons';

interface ProgressPageProps {
  completedLessons: number[];
}

export default function ProgressPage({ completedLessons }: ProgressPageProps) {
  const totalLessons = lessons.length;
  const completedCount = completedLessons.length;
  const progress = Math.round((completedCount / totalLessons) * 100);

  const getMotivation = () => {
    if (progress === 0) return { emoji: '🚀', text: 'Начните свой путь в программировании!' };
    if (progress < 25) return { emoji: '🌱', text: 'Отличное начало! Продолжайте учиться!' };
    if (progress < 50) return { emoji: '💪', text: 'Вы набираете обороты! Так держать!' };
    if (progress < 75) return { emoji: '🔥', text: 'Вы уже знаете очень много! Не останавливайтесь!' };
    if (progress < 100) return { emoji: '⭐', text: 'Почти у цели! Вы молодец!' };
    return { emoji: '🏆', text: 'Поздравляем! Вы прошли весь курс!' };
  };

  const motivation = getMotivation();

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-3xl font-bold mb-8">Ваш прогресс</h1>

      {/* Stats cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 text-center">
          <div className="text-4xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent mb-1">
            {completedCount}
          </div>
          <div className="text-gray-500 text-sm">Уроков пройдено</div>
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 text-center">
          <div className="text-4xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent mb-1">
            {totalLessons - completedCount}
          </div>
          <div className="text-gray-500 text-sm">Осталось уроков</div>
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 text-center">
          <div className="text-4xl font-bold bg-gradient-to-r from-green-400 to-emerald-400 bg-clip-text text-transparent mb-1">
            {progress}%
          </div>
          <div className="text-gray-500 text-sm">Общий прогресс</div>
        </div>
      </div>

      {/* Motivation */}
      <div className="bg-gradient-to-r from-blue-900/30 to-purple-900/30 border border-gray-800 rounded-2xl p-6 mb-8 text-center">
        <div className="text-5xl mb-3">{motivation.emoji}</div>
        <p className="text-xl font-medium text-gray-200">{motivation.text}</p>
        {completedCount < totalLessons && (
          <Link
            to={`/lesson/${getNextLesson(completedLessons)}`}
            className="inline-block mt-4 px-6 py-2.5 bg-gradient-to-r from-blue-500 to-purple-600 rounded-xl font-medium text-white shadow-lg shadow-blue-500/20 hover:shadow-blue-500/40 transition-all hover:scale-105"
          >
            Продолжить обучение →
          </Link>
        )}
      </div>

      {/* Progress bar */}
      <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 mb-8">
        <div className="flex justify-between text-sm mb-3">
          <span className="text-gray-400">Общий прогресс</span>
          <span className="text-blue-400 font-medium">{completedCount} / {totalLessons}</span>
        </div>
        <div className="w-full h-4 bg-gray-800 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 rounded-full transition-all duration-700"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Module progress */}
      <h2 className="text-xl font-bold mb-4">Прогресс по модулям</h2>
      <div className="space-y-3 mb-8">
        {modules.map((module) => {
          const moduleLessons = lessons.filter(l => module.lessons.includes(l.id));
          const moduleCompleted = moduleLessons.filter(l => completedLessons.includes(l.id)).length;
          const moduleProgress = Math.round((moduleCompleted / moduleLessons.length) * 100);

          return (
            <div key={module.id} className="bg-gray-900 border border-gray-800 rounded-xl p-4">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-3">
                  <span className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold ${
                    moduleProgress === 100
                      ? 'bg-green-500/20 text-green-400 border border-green-500/30'
                      : 'bg-gray-800 text-gray-400 border border-gray-700'
                  }`}>
                    {moduleProgress === 100 ? '✓' : module.id}
                  </span>
                  <div>
                    <h3 className="font-medium text-sm">{module.title}</h3>
                    <p className="text-xs text-gray-500">{moduleCompleted} из {moduleLessons.length} уроков</p>
                  </div>
                </div>
                <span className={`text-sm font-bold ${
                  moduleProgress === 100 ? 'text-green-400' : 'text-gray-400'
                }`}>
                  {moduleProgress}%
                </span>
              </div>
              <div className="w-full h-2 bg-gray-800 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    moduleProgress === 100
                      ? 'bg-gradient-to-r from-green-500 to-emerald-500'
                      : 'bg-gradient-to-r from-blue-500 to-purple-500'
                  }`}
                  style={{ width: `${moduleProgress}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Lesson checklist */}
      <h2 className="text-xl font-bold mb-4">Все уроки</h2>
      <div className="bg-gray-900 border border-gray-800 rounded-2xl overflow-hidden">
        {lessons.map((lesson, index) => {
          const isCompleted = completedLessons.includes(lesson.id);
          return (
            <Link
              key={lesson.id}
              to={`/lesson/${lesson.id}`}
              className={`flex items-center gap-4 p-4 border-b border-gray-800 last:border-b-0 hover:bg-gray-800/50 transition-colors ${
                isCompleted ? 'opacity-75' : ''
              }`}
            >
              <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                isCompleted
                  ? 'bg-green-500 text-white'
                  : 'bg-gray-800 text-gray-500 border border-gray-700'
              }`}>
                {isCompleted ? (
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                  </svg>
                ) : (
                  <span className="text-xs font-bold">{lesson.id}</span>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className={`font-medium text-sm truncate ${isCompleted ? 'text-gray-400 line-through' : 'text-gray-200'}`}>
                  {lesson.title}
                </p>
                <p className="text-xs text-gray-600">{lesson.module}</p>
              </div>
              <svg className="w-4 h-4 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </Link>
          );
        })}
      </div>

      {/* Reset progress */}
      {completedCount > 0 && (
        <div className="mt-8 text-center">
          <button
            onClick={() => {
              if (confirm('Вы уверены, что хотите сбросить весь прогресс?')) {
                localStorage.removeItem('python-course-progress');
                window.location.reload();
              }
            }}
            className="px-4 py-2 text-sm text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-lg transition-colors"
          >
            Сбросить прогресс
          </button>
        </div>
      )}
    </div>
  );
}

function getNextLesson(completedLessons: number[]): number {
  if (completedLessons.length === 0) return 1;
  const next = lessons.find(l => !completedLessons.includes(l.id));
  return next ? next.id : 1;
}

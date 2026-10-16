import { Link } from 'react-router-dom';
import { modules, lessons } from '../data/lessons';

interface HomePageProps {
  completedLessons: number[];
}

export default function HomePage({ completedLessons }: HomePageProps) {
  const totalLessons = lessons.length;
  const completedCount = completedLessons.length;
  const progress = Math.round((completedCount / totalLessons) * 100);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Hero Section */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-900/50 via-purple-900/30 to-gray-900 border border-gray-800 p-8 sm:p-12 mb-12">
        <div className="absolute top-0 right-0 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-purple-500/10 rounded-full blur-3xl translate-y-1/2 -translate-x-1/2" />
        
        <div className="relative z-10">
          <div className="flex items-center gap-2 mb-4">
            <span className="px-3 py-1 bg-blue-500/20 text-blue-300 text-xs font-medium rounded-full border border-blue-500/30">
              Бесплатный курс
            </span>
            <span className="px-3 py-1 bg-purple-500/20 text-purple-300 text-xs font-medium rounded-full border border-purple-500/30">
              18 уроков
            </span>
          </div>
          
          <h1 className="text-3xl sm:text-5xl font-bold mb-4">
            Изучите{' '}
            <span className="bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
              Python
            </span>{' '}
            с нуля
          </h1>
          
          <p className="text-gray-400 text-lg max-w-2xl mb-8">
            Пошаговый курс программирования на Python для начинающих. 
            От первых строк кода до уверенного владения языком. 
            С примерами, упражнениями и проверкой знаний.
          </p>

          <div className="flex flex-wrap gap-4">
            <Link
              to={`/lesson/${getNextLesson(completedLessons)}`}
              className="px-6 py-3 bg-gradient-to-r from-blue-500 to-purple-600 rounded-xl font-medium text-white shadow-lg shadow-blue-500/25 hover:shadow-blue-500/40 transition-all hover:scale-105"
            >
              {completedCount > 0 ? 'Продолжить обучение →' : 'Начать обучение →'}
            </Link>
            <a
              href="#modules"
              className="px-6 py-3 bg-gray-800 rounded-xl font-medium text-gray-300 hover:bg-gray-700 transition-colors border border-gray-700"
            >
              Программа курса
            </a>
          </div>

          {/* Progress bar */}
          {completedCount > 0 && (
            <div className="mt-8 max-w-md">
              <div className="flex justify-between text-sm mb-2">
                <span className="text-gray-400">Ваш прогресс</span>
                <span className="text-blue-400 font-medium">{completedCount} из {totalLessons} уроков</span>
              </div>
              <div className="w-full h-3 bg-gray-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-blue-500 to-purple-500 rounded-full transition-all duration-700"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Features */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-12">
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 hover:border-gray-700 transition-colors">
          <div className="text-3xl mb-3">📚</div>
          <h3 className="font-semibold text-lg mb-1">Структурированный курс</h3>
          <p className="text-gray-500 text-sm">18 уроков от простого к сложному с примерами кода</p>
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 hover:border-gray-700 transition-colors">
          <div className="text-3xl mb-3">💻</div>
          <h3 className="font-semibold text-lg mb-1">Практические примеры</h3>
          <p className="text-gray-500 text-sm">Реальные примеры кода с подробными объяснениями</p>
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 hover:border-gray-700 transition-colors">
          <div className="text-3xl mb-3">🧠</div>
          <h3 className="font-semibold text-lg mb-1">Проверка знаний</h3>
          <p className="text-gray-500 text-sm">Тесты после каждого урока для закрепления материала</p>
        </div>
      </div>

      {/* Modules */}
      <div id="modules">
        <h2 className="text-2xl font-bold mb-6">Программа курса</h2>
        <div className="space-y-4">
          {modules.map((module) => {
            const moduleLessons = lessons.filter(l => module.lessons.includes(l.id));
            const moduleCompleted = moduleLessons.filter(l => completedLessons.includes(l.id)).length;
            const moduleProgress = Math.round((moduleCompleted / moduleLessons.length) * 100);

            return (
              <div
                key={module.id}
                className="bg-gray-900 border border-gray-800 rounded-2xl overflow-hidden hover:border-gray-700 transition-colors"
              >
                <div className="p-6">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <div className="flex items-center gap-3 mb-1">
                        <span className="w-8 h-8 bg-gradient-to-br from-blue-500/20 to-purple-500/20 rounded-lg flex items-center justify-center text-sm font-bold text-blue-400 border border-blue-500/30">
                          {module.id}
                        </span>
                        <h3 className="font-semibold text-lg">{module.title}</h3>
                      </div>
                      <p className="text-gray-500 text-sm ml-11">{module.description}</p>
                    </div>
                    <span className={`text-xs font-medium px-2 py-1 rounded-full ${
                      moduleProgress === 100
                        ? 'bg-green-500/20 text-green-400 border border-green-500/30'
                        : moduleProgress > 0
                        ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                        : 'bg-gray-800 text-gray-500 border border-gray-700'
                    }`}>
                      {moduleCompleted}/{moduleLessons.length}
                    </span>
                  </div>

                  <div className="ml-11 space-y-2">
                    {moduleLessons.map((lesson) => {
                      const isCompleted = completedLessons.includes(lesson.id);
                      return (
                        <Link
                          key={lesson.id}
                          to={`/lesson/${lesson.id}`}
                          className="flex items-center gap-3 p-3 rounded-xl hover:bg-gray-800/50 transition-colors group"
                        >
                          <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                            isCompleted
                              ? 'bg-green-500 border-green-500'
                              : 'border-gray-600 group-hover:border-gray-500'
                          }`}>
                            {isCompleted && (
                              <svg className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                              </svg>
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className={`text-sm font-medium truncate ${
                              isCompleted ? 'text-gray-400' : 'text-gray-200 group-hover:text-white'
                            }`}>
                              {lesson.title}
                            </p>
                          </div>
                          <svg className="w-4 h-4 text-gray-600 group-hover:text-gray-400 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                          </svg>
                        </Link>
                      );
                    })}
                  </div>

                  {moduleProgress > 0 && moduleProgress < 100 && (
                    <div className="ml-11 mt-3">
                      <div className="w-full h-1.5 bg-gray-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-blue-500 to-purple-500 rounded-full transition-all"
                          style={{ width: `${moduleProgress}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function getNextLesson(completedLessons: number[]): number {
  if (completedLessons.length === 0) return 1;
  const next = lessons.find(l => !completedLessons.includes(l.id));
  return next ? next.id : 1;
}

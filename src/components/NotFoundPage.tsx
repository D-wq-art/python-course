import { Link } from 'react-router-dom';
import { ArrowLeft, Home, Search } from 'lucide-react';
import { usePageTitle } from '../lib/usePageTitle';

export default function NotFoundPage() {
  usePageTitle('Страница не найдена');

  return (
    <div className="mx-auto max-w-3xl px-4 py-20 text-center sm:px-6">
      <div className="rounded-2xl border border-line bg-panel p-8 sm:p-12">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl border border-line bg-panel-2 text-accent">
          <Search className="h-6 w-6" />
        </div>
        <p className="mt-5 font-mono text-xs text-faint">Ошибка 404</p>
        <h1 className="mt-2 font-display text-3xl font-medium tracking-[-0.02em] text-ink sm:text-4xl">
          Страница не найдена
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted">
          Возможно, ссылка устарела или в адресе опечатка. Все уроки курса доступны с главной страницы.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link to="/" className="btn btn-primary">
            <Home className="h-4 w-4" />
            На главную
          </Link>
          <Link to="/faq" className="btn btn-secondary">
            <ArrowLeft className="h-4 w-4" />
            Частые вопросы
          </Link>
        </div>
      </div>
    </div>
  );
}

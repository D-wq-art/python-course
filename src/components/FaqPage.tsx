import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ExternalLink, HelpCircle, ShieldCheck } from 'lucide-react';
import { FAQ_LINK, faqItems } from '../data/faq';
import { usePageTitle } from '../lib/usePageTitle';

export default function FaqPage() {
  usePageTitle('Частые вопросы');

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
      <div className="enter-up">
        <Link
          to="/#modules"
          className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-muted transition-colors hover:text-ink sm:min-h-0"
        >
          <ArrowLeft className="h-4 w-4" />
          К программе курса
        </Link>
        <div className="mt-6 flex items-start gap-4">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-line bg-panel text-accent">
            <HelpCircle className="h-5 w-5" />
          </span>
          <div>
            <h1 className="font-display text-3xl font-medium tracking-[-0.02em] text-ink sm:text-4xl">
              Частые вопросы
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted sm:text-[15px]">
              Коротко о том, как устроен курс: оплата, регистрация, хранение прогресса, проверка заданий и сертификат.
            </p>
          </div>
        </div>
      </div>

      <div className="enter-up mt-8 grid gap-2.5 sm:grid-cols-3" style={{ '--enter-delay': '80ms' } as CSSProperties}>
        {[
          { icon: <ShieldCheck className="h-4 w-4" />, title: 'Бесплатно', text: 'без оплаты и подписок' },
          { icon: <HelpCircle className="h-4 w-4" />, title: 'Без регистрации', text: 'не нужны почта и телефон' },
          { icon: <ShieldCheck className="h-4 w-4" />, title: 'Прогресс локально', text: 'хранится только в браузере' },
        ].map((item) => (
          <div key={item.title} className="flex items-start gap-3 rounded-xl border border-line bg-panel px-4 py-3.5">
            <span className="mt-0.5 text-accent">{item.icon}</span>
            <div>
              <p className="text-sm font-medium text-ink">{item.title}</p>
              <p className="mt-0.5 text-xs leading-relaxed text-muted">{item.text}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="enter-up mt-6 overflow-hidden rounded-2xl border border-line bg-panel" style={{ '--enter-delay': '140ms' } as CSSProperties}>
        {faqItems.map((item, index) => (
          <details
            key={item.question}
            className="group border-b border-line last:border-b-0 open:bg-panel-2/40"
            open={index === 0}
          >
            <summary className="flex cursor-pointer list-none items-start justify-between gap-4 px-5 py-4 text-left text-[15px] font-medium text-ink transition-colors hover:bg-panel-2/60 sm:px-6">
              <span className="flex items-start gap-3">
                <span className="mt-0.5 font-mono text-[11px] tabular-nums text-faint">
                  {String(index + 1).padStart(2, '0')}
                </span>
                {item.question}
              </span>
              <span
                aria-hidden="true"
                className="mt-1 inline-block h-2.5 w-2.5 shrink-0 rotate-45 rounded-[2px] border-b-2 border-r-2 border-faint transition-transform group-open:rotate-[225deg]"
              />
            </summary>
            <div className="px-5 pb-5 text-[15px] leading-relaxed text-muted sm:px-6 sm:pl-[3.6rem] sm:text-sm">
              {item.answer}
            </div>
          </details>
        ))}
      </div>

      <div className="enter-up mt-8 flex flex-col items-start justify-between gap-4 rounded-2xl border border-line bg-panel px-5 py-5 sm:flex-row sm:items-center sm:px-6">
        <div>
          <p className="text-sm font-medium text-ink">Остались вопросы или нашли ошибку?</p>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            Напишите в трекер проекта на GitHub — это поможет сделать курс точнее.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <a href={FAQ_LINK} target="_blank" rel="noopener noreferrer" className="btn btn-primary btn-sm">
            Сообщить об ошибке
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
          <Link to="/progress" className="btn btn-secondary btn-sm">
            Мой прогресс
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}

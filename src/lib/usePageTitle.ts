import { useEffect } from 'react';

export const SITE_TITLE = 'PY//GENESIS — Python с нуля до проектов';

export function usePageTitle(title?: string) {
  useEffect(() => {
    document.title = title ? `${title} — PY//GENESIS` : SITE_TITLE;
  }, [title]);
}

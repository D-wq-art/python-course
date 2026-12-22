import { useSyncExternalStore } from 'react';
import { getPyodideStage, subscribePyodideStage, type PyodideStage } from './pythonRunner';

export function usePyodideStage(): PyodideStage {
  return useSyncExternalStore(subscribePyodideStage, getPyodideStage, () => 'idle');
}

export function pyodideStageLabel(stage: PyodideStage, busy: boolean): string {
  if (!busy) return '';
  if (stage === 'downloading') return 'Загружаем интерпретатор Python (первый запуск)…';
  if (stage === 'initializing') return 'Запускаем интерпретатор Python…';
  if (stage === 'ready') return 'Выполняем код…';
  return 'Готовим Python к запуску…';
}

import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { msUntilNextDay, toDateKey } from '@/shared/utils/date';

/** Folga para o timer nunca disparar um instante antes da meia-noite. */
const MARGIN_MS = 1000;

/**
 * Dia de hoje ("YYYY-MM-DD"), atualizado à meia-noite e ao voltar para o app. As abas ficam
 * montadas por dias, e `new Date()` direto no render é memoizado pelo React Compiler.
 */
export function useTodayKey(): string {
  const [todayKey, setTodayKey] = useState(() => toDateKey(new Date()));

  useEffect(() => {
    let midnight: ReturnType<typeof setTimeout>;
    const schedule = () => {
      clearTimeout(midnight);
      midnight = setTimeout(update, msUntilNextDay(new Date()) + MARGIN_MS);
    };
    const update = () => {
      setTodayKey(toDateKey(new Date()));
      schedule();
    };
    schedule();
    // Em segundo plano os timers param: ao voltar, confere o dia e reagenda.
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') update();
    });
    return () => {
      clearTimeout(midnight);
      subscription.remove();
    };
  }, []);

  return todayKey;
}

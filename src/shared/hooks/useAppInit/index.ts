import { useEffect, useState } from 'react';

import { openDatabase } from '@/database/client';
import { runMigrations } from '@/database/migrations';
import { runSeed } from '@/database/seed';
import { logError } from '@/services/errorLog';
import { useAppLockStore } from '@/stores/appLock';
import { useHypoEpisodesStore } from '@/stores/hypoEpisodes';
import { usePatternsStore } from '@/stores/patterns';
import { useReadingsStore } from '@/stores/readings';
import { useSettingsStore } from '@/stores/settings';
import { useSkipsStore } from '@/stores/skips';
import { useStripsStore } from '@/stores/strips';

type InitState = { ready: boolean; error: Error | null };

/** Abre o banco → migrations → seed → carrega padrão ativo, settings e recentes (DESIGN.md §13.2). */
export async function initializeApp(): Promise<void> {
  const db = await openDatabase();
  await runMigrations(db);
  await runSeed();
  await Promise.all([useSettingsStore.getState().load(), usePatternsStore.getState().load()]);
  // Antes de a splash sair: nenhuma tela aparece sem o desbloqueio.
  if (useSettingsStore.getState().settings.appLock?.enabled) useAppLockStore.getState().dispatch({ type: 'lock' });
  await Promise.all([
    useReadingsStore.getState().load(),
    useSkipsStore.getState().load(),
    useHypoEpisodesStore.getState().load(),
    useStripsStore.getState().load(),
  ]);
}

export function useAppInit(): InitState {
  const [state, setState] = useState<InitState>({ ready: false, error: null });

  useEffect(() => {
    initializeApp()
      .then(() => setState({ ready: true, error: null }))
      .catch((error: unknown) => {
        console.error('[init] falha ao inicializar o app', error);
        logError('app.init', error);
        setState({ ready: true, error: error instanceof Error ? error : new Error(String(error)) });
      });
  }, []);

  return state;
}

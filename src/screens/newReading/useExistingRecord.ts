import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';

import { logError } from '@/services/errorLog';
import type { HypoEpisode } from '@/shared/types/hypoEpisode';
import type { GlucoseReading } from '@/shared/types/reading';
import { useHypoEpisodesStore } from '@/stores/hypoEpisodes';
import { useReadingsStore } from '@/stores/readings';

type ExistingRecord =
  | { state: 'new' | 'loading' | 'missing' }
  | { state: 'reading'; reading: GlucoseReading }
  | { state: 'episode'; episode: HypoEpisode };

/** Registro a editar, pela rota: `?id=…` (leitura) ou `?episodeId=…` (hipo sem medição). */
export function useExistingRecord() {
  const { id, episodeId } = useLocalSearchParams<{ id?: string; episodeId?: string }>();
  const [record, setRecord] = useState<ExistingRecord>({ state: id || episodeId ? 'loading' : 'new' });

  useEffect(() => {
    const load = async (): Promise<ExistingRecord> => {
      if (episodeId) {
        const episode = await useHypoEpisodesStore.getState().getById(episodeId);
        return episode ? { state: 'episode', episode } : { state: 'missing' };
      }
      const reading = id ? await useReadingsStore.getState().getById(id) : null;
      return reading ? { state: 'reading', reading } : { state: 'missing' };
    };
    if (!id && !episodeId) return;
    load()
      .then(setRecord)
      .catch((error: unknown) => {
        logError('readings.open', error);
        setRecord({ state: 'missing' });
      });
  }, [id, episodeId]);

  return { record, editing: Boolean(id || episodeId), isEpisode: Boolean(episodeId) };
}

import { randomUUID } from 'expo-crypto';
import { create } from 'zustand';

import { hypoEpisodesRepository } from '@/database/repositories/hypoEpisodes';
import type { HypoEpisode, HypoEpisodeInput } from '@/shared/types/hypoEpisode';
import { buildEpisode } from '@/shared/utils/hypoEpisode';
import { useHistoryStore } from '@/stores/history';

type HypoEpisodesState = {
  /** A mais recente: pode pedir uma nova medição. */
  latest: HypoEpisode | null;
  load(): Promise<void>;
  getById(id: string): Promise<HypoEpisode | null>;
  /** Hipos sem medição de um intervalo [from, to) ISO, sob demanda. */
  listRange(from: string, to: string): Promise<HypoEpisode[]>;
  add(input: HypoEpisodeInput): Promise<HypoEpisode>;
  update(id: string, input: HypoEpisodeInput): Promise<HypoEpisode>;
  remove(id: string): Promise<void>;
};

export const useHypoEpisodesStore = create<HypoEpisodesState>()((set, get) => {
  /** Já gravado: uma falha ao reler não pode parecer falha ao salvar. */
  const refresh = async () => {
    const history = useHistoryStore.getState();
    if (history.loaded) void history.reload().catch(() => undefined);
    await get().load().catch(() => undefined);
  };

  return {
    latest: null,

    async load() {
      set({ latest: await hypoEpisodesRepository.getLatest() });
    },

    getById: (id) => hypoEpisodesRepository.getById(id),

    listRange: (from, to) => hypoEpisodesRepository.listRange(from, to),

    async add(input) {
      const episode = buildEpisode(randomUUID(), input);
      await hypoEpisodesRepository.create(episode);
      await refresh();
      return episode;
    },

    async update(id, input) {
      const episode = buildEpisode(id, input);
      await hypoEpisodesRepository.update(episode);
      await refresh();
      return episode;
    },

    async remove(id) {
      await hypoEpisodesRepository.remove(id);
      await refresh();
    },
  };
});

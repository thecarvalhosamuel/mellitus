import { router } from 'expo-router';
import { useState } from 'react';
import { Alert } from 'react-native';

import { logError } from '@/services/errorLog';
import { useToast } from '@/shared/hooks/useToast';
import type { HypoEpisode, HypoSymptom } from '@/shared/types/hypoEpisode';
import { episodeToEvent, type GlucoseEvent } from '@/shared/utils/guidance';
import { validateEpisode } from '@/shared/utils/hypoEpisode';
import { useHypoEpisodesStore } from '@/stores/hypoEpisodes';

import { useReadingMoment } from './useReadingMoment';

type OnSaved = (message: string, event?: GlucoseEvent) => Promise<void>;

/** Hipo sem valor medido: sem `existing`, registra; com `existing`, edita ou exclui. */
export function useEpisodeForm(onSaved: OnSaved, existing?: HypoEpisode) {
  const toast = useToast();
  const moment = useReadingMoment(existing);
  const [symptoms, setSymptoms] = useState<HypoSymptom[]>(existing?.symptoms ?? []);
  const [neededHelp, setNeededHelp] = useState(existing?.neededHelp ?? false);
  const [meterLow, setMeterLow] = useState(existing?.meterLow ?? false);
  const [note, setNote] = useState(existing?.note ?? '');
  const [saving, setSaving] = useState(false);

  const canSave = !validateEpisode({ symptoms, neededHelp, meterLow }) && !moment.error && !saving;

  const save = async () => {
    if (!canSave) return;
    setSaving(true);
    const timestamp = moment.timestamp ?? existing?.timestamp ?? new Date().toISOString();
    const input = { timestamp, symptoms, neededHelp, meterLow, note };
    try {
      const store = useHypoEpisodesStore.getState();
      const saved = existing ? await store.update(existing.id, input) : await store.add(input);
      const event = episodeToEvent(saved);
      // Editar só a nota ou um sintoma que não muda a gravidade não repete a orientação.
      const changed = !existing || event.status !== episodeToEvent(existing).status || saved.timestamp !== existing.timestamp;
      await onSaved(existing ? 'Registro atualizado.' : 'Hipo sem medição registrada.', changed ? event : undefined);
    } catch (error) {
      logError('hypoEpisodes.save', error);
      toast.error('Não foi possível salvar. Tente de novo em instantes.');
      setSaving(false);
    }
  };

  const remove = async (id: string) => {
    try {
      await useHypoEpisodesStore.getState().remove(id);
      toast.success('Registro excluído.');
      router.back();
    } catch (error) {
      logError('hypoEpisodes.delete', error);
      toast.error('Não foi possível excluir. Tente de novo em instantes.');
    }
  };

  const confirmDelete = () => {
    if (!existing) return;
    Alert.alert('Excluir este registro?', 'Essa ação não pode ser desfeita.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Excluir', style: 'destructive', onPress: () => void remove(existing.id) },
    ]);
  };

  return {
    moment: moment.field,
    symptoms,
    setSymptoms,
    neededHelp,
    setNeededHelp,
    meterLow,
    setMeterLow,
    note,
    setNote,
    saving,
    canSave,
    save,
    confirmDelete,
  };
}

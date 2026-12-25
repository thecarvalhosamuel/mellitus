import { useState } from 'react';

import { logError } from '@/services/errorLog';
import { DEFAULT_SETTINGS } from '@/shared/constants/defaultSettings';
import { useToast } from '@/shared/hooks/useToast';
import { useUnsavedChangesGuard } from '@/shared/hooks/useUnsavedChangesGuard';
import type { FrequencySchedule } from '@/shared/types/schedule';
import { toDateKey } from '@/shared/utils/date';
import { cycleStartFor } from '@/shared/utils/frequency';
import { useSettingsStore } from '@/stores/settings';

/** Rascunho da frequência até "Salvar alterações" (DESIGN.md §5.5). Ao gravar, useReminderSync reagenda os lembretes. */
export function useFrequencyForm() {
  const toast = useToast();
  const [saved, setSaved] = useState<FrequencySchedule>(
    () =>
      useSettingsStore.getState().settings.frequency ?? {
        ...DEFAULT_SETTINGS.frequency,
        cycleStart: toDateKey(new Date()),
      },
  );
  const [frequency, setFrequency] = useState(saved);
  const [saving, setSaving] = useState(false);

  // Pelo conteúdo: trocar de opção e voltar não conta como mudança.
  const dirty = JSON.stringify(frequency) !== JSON.stringify(saved);
  useUnsavedChangesGuard(dirty);

  const setMode = (mode: FrequencySchedule['mode']) =>
    setFrequency((f) => {
      if (mode === f.mode) return f;
      return {
        ...f,
        mode,
        // Ao entrar num ciclo, começa hoje (Dia A / dia de medir); de volta à opção gravada, retoma o ciclo dela.
        cycleStart: mode === saved.mode ? saved.cycleStart : toDateKey(new Date()),
        ...(mode === 'custom' && !f.customMoments && { customCount: 2 as const, customMoments: ['fasting', 'post-meal-2h'] }),
      };
    });

  const setCyclePosition = (position: number) =>
    setFrequency((f) => ({ ...f, cycleStart: cycleStartFor(position, toDateKey(new Date())) }));

  const save = async () => {
    if (saving) return;
    setSaving(true);
    try {
      await useSettingsStore.getState().update('frequency', frequency);
      setSaved(frequency);
      toast.success('Frequência salva com sucesso!');
    } catch (error) {
      logError('settings.frequency', error);
      toast.error('Não foi possível salvar a frequência. Tente de novo.');
    } finally {
      setSaving(false);
    }
  };

  return { frequency, setFrequency, setMode, setCyclePosition, dirty, saving, save };
}

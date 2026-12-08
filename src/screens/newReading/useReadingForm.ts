import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert } from 'react-native';

import { useToast } from '@/shared/hooks/useToast';
import type { GlucoseReading, MealContext } from '@/shared/types/reading';
import {
  getCycleSlot,
  getDayMoments,
  getPendingMoments,
  getScheduleCycleDay,
  suggestReadingContext,
} from '@/shared/utils/cycle';
import { toDateKey } from '@/shared/utils/date';
import { classifyReading, isValidManualValue } from '@/shared/utils/glucose';
import { usePatternsStore } from '@/stores/patterns';
import { useReadingsStore } from '@/stores/readings';
import { useSettingsStore } from '@/stores/settings';
import { useSkipsStore } from '@/stores/skips';

import { useEditMoment } from './useEditMoment';

const DEFAULT_VALUE = 110;

/**
 * Estado e regras do modal de glicemia (DESIGN.md §5.1). Sem `existing`, registra
 * uma nova leitura no instante do salvar; com `existing`, edita (inclusive data e
 * hora) ou exclui. O dia do ciclo só é recalculado se a leitura mudar de dia.
 */
export function useReadingForm(existing?: GlucoseReading) {
  const toast = useToast();
  const isEdit = existing !== undefined;
  const patterns = usePatternsStore((s) => s.patterns);
  const active = usePatternsStore((s) => s.active);
  const frequency = useSettingsStore((s) => s.settings.frequency);
  const today = useReadingsStore((s) => s.today);
  const skips = useSkipsStore((s) => s.today);
  const lastValue = useReadingsStore((s) => s.recent[0]?.value);

  // Na edição, a leitura segue o padrão em que foi registrada (se ainda existir).
  const pattern = (existing && patterns.find((p) => p.id === existing.patternId)) || active;

  // Data e hora: só editáveis na edição.
  const moment = useEditMoment(existing);

  // Rotina do dia da leitura (hoje no registro novo; o novo dia, se a edição mudou o dia).
  const routine = useMemo(() => {
    const dayKey = isEdit ? moment.dateKey : toDateKey(new Date());
    const moments = frequency ? getDayMoments(frequency, dayKey) : [];
    const doneContexts = isEdit ? moment.dayContexts : today.map((r) => r.context);
    return {
      moments,
      doneContexts,
      // Momento pulado não é sugerido, mas ainda pode ser escolhido à mão.
      pending: getPendingMoments(moments, doneContexts, isEdit ? [] : skips.map((s) => s.context)),
      cycleDay: frequency ? getScheduleCycleDay(frequency, dayKey) : undefined,
    };
  }, [frequency, isEdit, moment.dateKey, moment.dayContexts, today, skips]);

  const [value, setValue] = useState<number | undefined>(existing?.value ?? lastValue ?? DEFAULT_VALUE);
  const [context, setContext] = useState<MealContext>(
    () => existing?.context ?? suggestReadingContext(new Date(), routine.pending),
  );
  const [note, setNote] = useState(existing?.note ?? '');
  const [insulinUnits, setInsulinUnits] = useState<number | undefined>(existing?.insulinUnits);
  const [isCorrection, setIsCorrection] = useState(existing?.isCorrection ?? false);
  const [saving, setSaving] = useState(false);

  const momentError = moment.error;

  const valid = value !== undefined && isValidManualValue(value);
  const preview = valid && pattern ? classifyReading(value, context, pattern) : undefined;

  const save = async () => {
    if (!valid || momentError || saving) return;
    setSaving(true);
    const fields = { value, context, note, insulinUnits, isCorrection: isCorrection && insulinUnits !== undefined };
    try {
      if (existing) {
        await useReadingsStore.getState().update(existing.id, {
          ...fields,
          timestamp: moment.timestamp ?? existing.timestamp,
          ...(moment.dateChanged
            ? {
                cycleDay: routine.cycleDay,
                cycleSlot: routine.cycleDay ? getCycleSlot(routine.moments, routine.doneContexts, context) : undefined,
              }
            : { cycleDay: existing.cycleDay, cycleSlot: existing.cycleSlot }),
        });
        toast.success('Registro atualizado.');
      } else {
        await useReadingsStore.getState().add({
          ...fields,
          timestamp: new Date().toISOString(),
          cycleDay: routine.cycleDay,
          cycleSlot: routine.cycleDay ? getCycleSlot(routine.moments, routine.doneContexts, context) : undefined,
        });
        toast.success(`Registro de ${value} mg/dL salvo com sucesso!`);
      }
      router.back();
    } catch {
      toast.error('Não foi possível salvar. Tente de novo em instantes.');
      setSaving(false);
    }
  };

  const confirmDelete = () => {
    if (!existing) return;
    Alert.alert('Excluir este registro?', 'Essa ação não pode ser desfeita.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir',
        style: 'destructive',
        onPress: async () => {
          try {
            await useReadingsStore.getState().remove(existing.id);
            toast.success('Registro excluído.');
            router.back();
          } catch {
            toast.error('Não foi possível excluir. Tente de novo em instantes.');
          }
        },
      },
    ]);
  };

  return {
    isEdit,
    value,
    setValue,
    valueError: valid ? undefined : 'Use um valor entre 40 e 450 mg/dL.',
    preview,
    context,
    setContext,
    moment: moment.field,
    note,
    setNote,
    insulinUnits,
    setInsulinUnits,
    isCorrection,
    setIsCorrection,
    saving,
    canSave: valid && !momentError && !!pattern && !saving,
    save,
    confirmDelete,
  };
}

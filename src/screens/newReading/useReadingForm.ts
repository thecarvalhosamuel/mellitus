import { router } from 'expo-router';
import { useState } from 'react';
import { Alert } from 'react-native';

import { logError } from '@/services/errorLog';
import { GLUCOSE_LIMITS } from '@/shared/constants/glucose';
import { useToast } from '@/shared/hooks/useToast';
import type { GlucoseReading, MealContext } from '@/shared/types/reading';
import {
  getCycleSlot,
  getDayMoments,
  getPendingMoments,
  getScheduleCycleDay,
  suggestReadingContext,
} from '@/shared/utils/cycle';
import { readingToEvent, type GlucoseEvent } from '@/shared/utils/guidance';
import { classifyReading, isValidManualValue } from '@/shared/utils/glucose';
import { usePatternsStore } from '@/stores/patterns';
import { useReadingsStore } from '@/stores/readings';
import { useSettingsStore } from '@/stores/settings';

import { useReadingMoment } from './useReadingMoment';

const DEFAULT_VALUE = 110;

type OnSaved = (message: string, event?: GlucoseEvent) => Promise<void>;

/**
 * Estado e regras do modal de glicemia (DESIGN.md §5.1). Sem `existing`, registra
 * uma nova leitura (no instante do salvar, se a data e a hora não forem alteradas);
 * com `existing`, edita ou exclui. Na edição, o dia do ciclo só é recalculado se a
 * leitura mudar de dia.
 */
export function useReadingForm(onSaved: OnSaved, existing?: GlucoseReading) {
  const toast = useToast();
  const isEdit = existing !== undefined;
  const patterns = usePatternsStore((s) => s.patterns);
  const active = usePatternsStore((s) => s.active);
  const frequency = useSettingsStore((s) => s.settings.frequency);
  const lastValue = useReadingsStore((s) => s.recent[0]?.value);

  // Na edição, a leitura segue o padrão em que foi registrada (se ainda existir).
  const pattern = (existing && patterns.find((p) => p.id === existing.patternId)) || active;

  const moment = useReadingMoment(existing);

  // Rotina do dia da leitura (hoje, ou o dia escolhido).
  const moments = frequency ? getDayMoments(frequency, moment.dateKey) : [];
  const cycleDay = frequency ? getScheduleCycleDay(frequency, moment.dateKey) : undefined;

  const [value, setValue] = useState<number | undefined>(existing?.value ?? lastValue ?? DEFAULT_VALUE);
  // Até a pessoa escolher, a sugestão acompanha a data e a hora. Momento pulado
  // não é sugerido, mas ainda pode ser escolhido à mão.
  const [chosenContext, setContext] = useState<MealContext | undefined>(existing?.context);
  const context =
    chosenContext ??
    suggestReadingContext(moment.when, getPendingMoments(moments, moment.doneContexts, moment.skippedContexts));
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
    setContext(context); // a gravação muda a rotina do dia; a escolha na tela não deve mudar junto
    const cycle = { cycleDay, cycleSlot: cycleDay ? getCycleSlot(moments, moment.doneContexts, context) : undefined };
    const fields = { value, context, note, insulinUnits, isCorrection: isCorrection && insulinUnits !== undefined };
    try {
      let saved: GlucoseReading;
      if (existing) {
        saved = await useReadingsStore.getState().update(existing.id, {
          ...fields,
          timestamp: moment.timestamp ?? existing.timestamp,
          ...(moment.dateChanged ? cycle : { cycleDay: existing.cycleDay, cycleSlot: existing.cycleSlot }),
        });
      } else {
        saved = await useReadingsStore.getState().add({
          ...fields,
          timestamp: moment.timestamp ?? new Date().toISOString(),
          ...cycle,
        });
      }
      // Editar só a nota de uma hipo já avisada não repete a orientação.
      const changed = saved.status !== existing?.status || saved.timestamp !== existing.timestamp;
      await onSaved(
        existing ? 'Registro atualizado.' : `Registro de ${value} mg/dL salvo com sucesso!`,
        changed ? readingToEvent(saved) : undefined,
      );
    } catch (error) {
      logError('readings.save', error);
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
          } catch (error) {
            logError('readings.delete', error);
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
    valueError: valid ? undefined : `Use um valor entre ${GLUCOSE_LIMITS.manualMin} e ${GLUCOSE_LIMITS.manualMax} mg/dL.`,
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

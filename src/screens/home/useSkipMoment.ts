import { useState } from 'react';

import { logError } from '@/services/errorLog';
import { useToast } from '@/shared/hooks/useToast';
import type { MealContext } from '@/shared/types/reading';
import { validateSkipNote } from '@/shared/utils/skip';
import { useSkipsStore } from '@/stores/skips';

type SkipTarget = { context: MealContext; label: string };

/**
 * Fluxo de "pular medição" do card da rotina: abre o sheet para o momento,
 * exige a nota antes de gravar e permite desfazer.
 */
export function useSkipMoment() {
  const toast = useToast();
  const [target, setTarget] = useState<SkipTarget | null>(null);
  const [note, setNote] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);

  const error = validateSkipNote(note);

  const open = (next: SkipTarget) => {
    setTarget(next);
    setNote('');
    setSubmitted(false);
  };

  const close = () => {
    if (!saving) setTarget(null);
  };

  const confirm = async () => {
    setSubmitted(true);
    if (!target || error || saving) return;
    setSaving(true);
    try {
      await useSkipsStore.getState().skip(target.context, note);
      toast.success(`Medição de ${target.label} pulada. Sua nota ficou registrada.`);
      setTarget(null);
    } catch (error) {
      logError('skips.save', error);
      toast.error('Não foi possível pular a medição. Tente de novo em instantes.');
    } finally {
      setSaving(false);
    }
  };

  const undo = async (id: string) => {
    try {
      await useSkipsStore.getState().undo(id);
      toast.success('Pronto, a medição voltou para a lista de hoje.');
    } catch (error) {
      logError('skips.undo', error);
      toast.error('Não foi possível desfazer. Tente de novo em instantes.');
    }
  };

  return {
    target,
    note,
    setNote,
    // O erro só aparece depois da primeira tentativa, para não assustar ao abrir.
    error: submitted ? error : undefined,
    saving,
    open,
    close,
    confirm: () => void confirm(),
    undo: (id: string) => void undo(id),
  };
}

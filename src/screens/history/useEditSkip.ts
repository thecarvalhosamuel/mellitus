import { useState } from 'react';
import { Alert } from 'react-native';

import { logError } from '@/services/errorLog';
import { READING_CONTEXTS } from '@/shared/constants/readingContexts';
import { useToast } from '@/shared/hooks/useToast';
import type { SkippedMoment } from '@/shared/types/schedule';
import { validateSkipNote } from '@/shared/utils/skip';
import { useSkipsStore } from '@/stores/skips';

/** Editar a nota ou excluir uma medição pulada a partir do histórico. */
export function useEditSkip() {
  const toast = useToast();
  const [target, setTarget] = useState<SkippedMoment | null>(null);
  const [note, setNote] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);

  const error = validateSkipNote(note);

  const open = (skip: SkippedMoment) => {
    setTarget(skip);
    setNote(skip.note);
    setSubmitted(false);
  };

  const close = () => {
    if (!saving) setTarget(null);
  };

  const save = async () => {
    setSubmitted(true);
    if (!target || error || saving) return;
    setSaving(true);
    try {
      await useSkipsStore.getState().updateNote(target.id, note);
      toast.success('Nota atualizada.');
      setTarget(null);
    } catch (error) {
      logError('skips.update', error);
      toast.error('Não foi possível salvar. Tente de novo em instantes.');
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = () => {
    if (!target) return;
    Alert.alert('Excluir esta medição pulada?', 'O momento deixa de constar como pulado. Essa ação não pode ser desfeita.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir',
        style: 'destructive',
        onPress: async () => {
          try {
            await useSkipsStore.getState().undo(target.id);
            toast.success('Medição pulada excluída.');
            setTarget(null);
          } catch (error) {
            logError('skips.delete', error);
            toast.error('Não foi possível excluir. Tente de novo em instantes.');
          }
        },
      },
    ]);
  };

  return {
    momentLabel: target ? READING_CONTEXTS[target.context].label : undefined,
    note,
    setNote,
    // O erro só aparece depois da primeira tentativa.
    error: submitted ? error : undefined,
    saving,
    open,
    close,
    save: () => void save(),
    confirmDelete,
  };
}

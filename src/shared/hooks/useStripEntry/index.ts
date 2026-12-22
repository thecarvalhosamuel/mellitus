import { useState } from 'react';
import { Alert } from 'react-native';

import { logError } from '@/services/errorLog';
import { DEFAULT_LOSS_QUANTITY, DEFAULT_PACK_QUANTITY } from '@/shared/constants/strips';
import { useToast } from '@/shared/hooks/useToast';
import type { StripEntry, StripEntryInput } from '@/shared/types/strips';
import { addDays, toDateKey } from '@/shared/utils/date';
import { formatDateKey, formatDayHeader } from '@/shared/utils/format';
import { formatExpiryInput, parseExpiry, validateExpiry } from '@/shared/utils/stripExpiry';
import { formatStripCount, getFirstPackDate, validateStripQuantity } from '@/shared/utils/strips';
import { useStripsStore } from '@/stores/strips';

/** Até quantos dias atrás uma caixa pode ser cadastrada. */
const PACK_MAX_AGE_DAYS = 365;

type Draft = {
  id?: string;
  kind: StripEntryInput['kind'];
  quantity: number | undefined;
  dateKey: string;
  /** Validade como digitada; vazia em perdas. */
  expiry: string;
};

/** Primeiro dia aceito: perdas só contam depois da primeira caixa. */
function getMinDate(draft: Draft, today: string): string {
  const oldest = addDays(today, -PACK_MAX_AGE_DAYS);
  const start = draft.kind === 'pack' ? oldest : (getFirstPackDate(useStripsStore.getState().entries) ?? oldest);
  return draft.dateKey < start ? draft.dateKey : start;
}

/** Fluxo do sheet de fitas: adicionar caixa, registrar perda, editar e excluir. */
export function useStripEntry() {
  const toast = useToast();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);

  const today = toDateKey(new Date());
  const error = draft ? validateStripQuantity(draft.quantity) : undefined;
  const expiryError = draft ? validateExpiry(draft.expiry, draft.dateKey) : undefined;
  const patch = (changes: Partial<Draft>) =>
    setDraft(
      (d) => d && { ...d, ...changes, ...(changes.expiry !== undefined && { expiry: formatExpiryInput(changes.expiry) }) },
    );

  const save = async () => {
    if (!draft || draft.quantity === undefined || error || expiryError || saving) return;
    const input: StripEntryInput = {
      kind: draft.kind,
      quantity: draft.quantity,
      dateKey: draft.dateKey,
      expiresOn: parseExpiry(draft.expiry) ?? undefined,
    };
    setSaving(true);
    try {
      if (draft.id) {
        await useStripsStore.getState().update(draft.id, input);
        toast.success('Registro de fitas atualizado.');
      } else {
        await useStripsStore.getState().add(input);
        const balance = useStripsStore.getState().balance ?? 0;
        const action = input.kind === 'pack' ? 'Fitas adicionadas.' : 'Perda registrada.';
        toast.success(`${action} Saldo: ${formatStripCount(balance)}.`);
      }
      setDraft(null);
    } catch (error) {
      logError('strips.save', error);
      toast.error('Não foi possível salvar. Tente de novo em instantes.');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: string) => {
    try {
      await useStripsStore.getState().remove(id);
      toast.success('Registro de fitas excluído.');
      setDraft(null);
    } catch (error) {
      logError('strips.delete', error);
      toast.error('Não foi possível excluir. Tente de novo em instantes.');
    }
  };

  const confirmDelete = (id: string) =>
    Alert.alert('Excluir este registro de fitas?', 'O saldo será recalculado. Essa ação não pode ser desfeita.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Excluir', style: 'destructive', onPress: () => void remove(id) },
    ]);

  return {
    openPack: () => setDraft({ kind: 'pack', quantity: DEFAULT_PACK_QUANTITY, dateKey: today, expiry: '' }),
    openLoss: () => setDraft({ kind: 'lost', quantity: DEFAULT_LOSS_QUANTITY, dateKey: today, expiry: '' }),
    openEdit: ({ id, kind, quantity, dateKey, expiresOn }: StripEntry) =>
      setDraft({ id, kind, quantity, dateKey, expiry: expiresOn ? formatDateKey(expiresOn) : '' }),
    /** Props do StripEntrySheet. */
    sheet: {
      draft: draft && {
        ...draft,
        dayLabel: formatDayHeader(`${draft.dateKey}T12:00:00`),
        minDate: getMinDate(draft, today),
        maxDate: today,
      },
      error,
      expiryError,
      saving,
      onChange: patch,
      onSave: () => void save(),
      onDelete: draft?.id ? () => confirmDelete(draft.id as string) : undefined,
      onClose: () => {
        if (!saving) setDraft(null);
      },
    },
  };
}

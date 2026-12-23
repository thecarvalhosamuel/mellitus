import { useState } from 'react';
import { Alert } from 'react-native';

import { logError } from '@/services/errorLog';
import { DEFAULT_LOSS_QUANTITY, DEFAULT_PACK_QUANTITY } from '@/shared/constants/strips';
import { useToast } from '@/shared/hooks/useToast';
import { useTodayKey } from '@/shared/hooks/useTodayKey';
import type { StripEntry, StripEntryInput } from '@/shared/types/strips';
import { addDays, toDateKey } from '@/shared/utils/date';
import { formatDateKey, formatDayHeader } from '@/shared/utils/format';
import { toTimeString } from '@/shared/utils/readingTime';
import { formatExpiryInput, parseExpiry, validateExpiry } from '@/shared/utils/stripExpiry';
import {
  formatStripCount,
  getFirstPackDate,
  getShownTime,
  isMomentChanged,
  validateStripMoment,
  validateStripQuantity,
} from '@/shared/utils/strips';
import { useStripsStore } from '@/stores/strips';

/** Até quantos dias atrás uma caixa pode ser cadastrada. */
const PACK_MAX_AGE_DAYS = 365;

type Draft = {
  /** Registro em edição. */
  original?: StripEntry;
  kind: StripEntryInput['kind'];
  quantity: number | undefined;
  dateKey: string;
  /** "HH:mm" */
  time: string;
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

  const today = useTodayKey();
  const error = draft ? validateStripQuantity(draft.quantity) : undefined;
  const expiryError = draft ? validateExpiry(draft.expiry, draft.dateKey) : undefined;
  const momentError =
    draft && isMomentChanged(draft, draft.original)
      ? validateStripMoment(draft, useStripsStore.getState().entries.filter((e) => e.id !== draft.original?.id))
      : undefined;
  const patch = (changes: Partial<Draft>) =>
    setDraft(
      (d) => d && { ...d, ...changes, ...(changes.expiry !== undefined && { expiry: formatExpiryInput(changes.expiry) }) },
    );

  const save = async () => {
    if (!draft || draft.quantity === undefined || error || expiryError || momentError || saving) return;
    const input: StripEntryInput = {
      kind: draft.kind,
      quantity: draft.quantity,
      dateKey: draft.dateKey,
      time: isMomentChanged(draft, draft.original) ? draft.time : draft.original?.time,
      expiresOn: parseExpiry(draft.expiry) ?? undefined,
    };
    setSaving(true);
    try {
      if (draft.original) {
        await useStripsStore.getState().update(draft.original.id, input);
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

  /** Registro novo: começa em "agora". */
  const openNew = (kind: Draft['kind'], quantity: number) => {
    const now = new Date();
    setDraft({ kind, quantity, dateKey: toDateKey(now), time: toTimeString(now), expiry: '' });
  };

  return {
    openPack: () => openNew('pack', DEFAULT_PACK_QUANTITY),
    openLoss: () => openNew('lost', DEFAULT_LOSS_QUANTITY),
    openEdit: (entry: StripEntry) => {
      const { kind, quantity, dateKey, expiresOn } = entry;
      const expiry = expiresOn ? formatDateKey(expiresOn) : '';
      setDraft({ original: entry, kind, quantity, dateKey, time: getShownTime(entry), expiry });
    },
    /** Props do StripEntrySheet. */
    sheet: {
      draft: draft && {
        ...draft,
        id: draft.original?.id,
        dayLabel: formatDayHeader(`${draft.dateKey}T12:00:00`),
        minDate: getMinDate(draft, today),
        maxDate: today,
      },
      error,
      expiryError,
      momentError,
      saving,
      onChange: patch,
      onSave: () => void save(),
      onDelete: draft?.original ? () => confirmDelete(draft.original!.id) : undefined,
      onClose: () => {
        if (!saving) setDraft(null);
      },
    },
  };
}

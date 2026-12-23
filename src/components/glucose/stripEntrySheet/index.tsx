import { useState } from 'react';
import { Keyboard, Text, View } from 'react-native';

import { BottomSheet } from '@/components/ui/bottomSheet';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { DateField } from '@/components/ui/dateField';
import { SegmentedControl } from '@/components/ui/segmentedControl';
import { Stepper } from '@/components/ui/stepper';
import { TextField } from '@/components/ui/textField';
import { STRIP_KIND_LABELS, STRIP_QUANTITY_MAX, STRIP_QUANTITY_MIN } from '@/shared/constants/strips';
import type { StripEntryKind } from '@/shared/types/strips';

export type StripEntryDraft = {
  /** Presente na edição. */
  id?: string;
  kind: StripEntryKind;
  quantity: number | undefined;
  /** "YYYY-MM-DD" */
  dateKey: string;
  /** Validade como digitada: "", "08/2027" ou "15/08/2027". */
  expiry: string;
  dayLabel: string;
  minDate: string;
  maxDate: string;
};

type StripEntrySheetProps = {
  /** `null` fecha o sheet. */
  draft: StripEntryDraft | null;
  error?: string;
  expiryError?: string;
  saving: boolean;
  onChange: (changes: Partial<Pick<StripEntryDraft, 'kind' | 'quantity' | 'dateKey' | 'expiry'>>) => void;
  onSave: () => void;
  onClose: () => void;
  /** Só na edição. */
  onDelete?: () => void;
};

const LOSS_OPTIONS = (['lost', 'error'] as const).map((value) => ({ value, label: STRIP_KIND_LABELS[value] }));

const getTitle = ({ id, kind }: StripEntryDraft) => {
  if (kind === 'pack') return id ? 'Editar fitas' : 'Adicionar fitas';
  return id ? 'Editar perda' : 'Registrar perda ou erro';
};

/** Cadastro de fitas (quantidade, data e validade) ou de fitas perdidas / com erro. */
export function StripEntrySheet({ draft, onClose, ...form }: StripEntrySheetProps) {
  return (
    <BottomSheet visible={draft !== null} onClose={onClose} title={draft ? getTitle(draft) : undefined}>
      {draft && <StripEntryForm draft={draft} {...form} />}
    </BottomSheet>
  );
}

type StripEntryFormProps = Omit<StripEntrySheetProps, 'draft' | 'onClose'> & { draft: StripEntryDraft };

function StripEntryForm({ draft, error, expiryError, saving, onChange, onSave, onDelete }: StripEntryFormProps) {
  // O calendário toma o lugar do formulário, em vez de abrir um sheet sobre o outro.
  const [pickingDate, setPickingDate] = useState(false);
  const isPack = draft.kind === 'pack';

  if (pickingDate) {
    return (
      <View className="gap-sm">
        <Calendar
          value={draft.dateKey}
          minDate={draft.minDate}
          maxDate={draft.maxDate}
          onChange={(dateKey) => {
            onChange({ dateKey });
            setPickingDate(false);
          }}
        />
        <Button label="Voltar" variant="ghost" onPress={() => setPickingDate(false)} fullWidth />
      </View>
    );
  }

  return (
    <>
      {!isPack && (
        <SegmentedControl
          options={LOSS_OPTIONS}
          value={draft.kind === 'error' ? 'error' : 'lost'}
          onChange={(kind) => onChange({ kind })}
          accessibilityLabel="O que aconteceu com a fita"
        />
      )}
      <View className="gap-sm">
        <Text className="font-bold text-label-sm uppercase text-text-muted">Quantidade</Text>
        <Stepper
          value={draft.quantity}
          onChange={(quantity) => onChange({ quantity })}
          min={STRIP_QUANTITY_MIN}
          max={STRIP_QUANTITY_MAX}
          unit={draft.quantity === 1 ? 'fita' : 'fitas'}
          accessibilityLabel="Quantidade de fitas"
        />
        {error && (
          <Text accessibilityLiveRegion="polite" className="text-center font-medium text-body-sm text-status-danger-fg">
            {error}
          </Text>
        )}
      </View>
      <View className="gap-sm">
        <Text className="font-bold text-label-sm uppercase text-text-muted">Data</Text>
        <DateField
          label={isPack ? 'Data das fitas' : 'Data da perda'}
          dayLabel={draft.dayLabel}
          onPress={() => {
            Keyboard.dismiss();
            setPickingDate(true);
          }}
        />
        {isPack && (
          <Text className="font-regular text-body-sm text-text-secondary">
            Só as medições feitas depois do cadastro são descontadas. Com uma data anterior, conta desde o começo do dia.
          </Text>
        )}
      </View>
      {isPack && (
        <TextField
          label="Validade (opcional)"
          value={draft.expiry}
          onChangeText={(expiry) => onChange({ expiry })}
          placeholder="08/2027"
          keyboardType="number-pad"
          maxLength={10}
          error={expiryError}
          helper="Como está na caixa: mês e ano ou a data completa."
        />
      )}
      <View className="gap-sm">
        <Button label="Salvar" icon="save" onPress={onSave} loading={saving} disabled={error !== undefined || expiryError !== undefined} fullWidth />
        {onDelete && (
          <Button label="Excluir registro" variant="ghost" icon="delete-outline" onPress={onDelete} disabled={saving} fullWidth />
        )}
      </View>
    </>
  );
}

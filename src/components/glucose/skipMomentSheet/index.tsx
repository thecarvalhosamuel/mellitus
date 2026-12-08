import { Text, View } from 'react-native';

import { BottomSheet } from '@/components/ui/bottomSheet';
import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/textField';
import { SKIP_NOTE_MAX } from '@/shared/utils/skip';

type SkipMomentSheetProps = {
  /** Rótulo do momento; `undefined` fecha o sheet. */
  momentLabel?: string;
  /** `skip` pula um momento de hoje; `edit` ajusta a nota de uma medição já pulada. */
  mode?: 'skip' | 'edit';
  note: string;
  onChangeNote: (note: string) => void;
  error?: string;
  saving: boolean;
  onConfirm: () => void;
  onClose: () => void;
  /** Só no modo `edit`: excluir a medição pulada. */
  onDelete?: () => void;
};

const COPY = {
  skip: {
    title: (label: string) => `Pular ${label}`,
    intro: 'Tudo bem não medir agora. Anote o motivo para você e sua equipe de saúde entenderem a rotina depois.',
    confirm: 'Pular medição',
    icon: 'skip-next',
    hint: 'Grava a nota e tira este momento das pendências de hoje',
  },
  edit: {
    title: (label: string) => `${label} pulada`,
    intro: 'Ajuste o motivo anotado. Se você acabou medindo, pode excluir este registro.',
    confirm: 'Salvar nota',
    icon: 'save',
    hint: 'Grava a nova nota desta medição pulada',
  },
} as const;

/** Nota obrigatória de uma medição pulada: ao pular (Início) ou ao editar (Histórico). */
export function SkipMomentSheet({
  momentLabel,
  mode = 'skip',
  note,
  onChangeNote,
  error,
  saving,
  onConfirm,
  onClose,
  onDelete,
}: SkipMomentSheetProps) {
  const copy = COPY[mode];

  return (
    <BottomSheet visible={momentLabel !== undefined} onClose={onClose} title={copy.title(momentLabel ?? '')}>
      <Text className="font-regular text-body-md text-text-secondary">{copy.intro}</Text>
      <TextField
        label="Nota (obrigatória)"
        value={note}
        onChangeText={onChangeNote}
        placeholder="Ex.: sem fitas, estava em viagem, orientação médica"
        multiline
        maxLength={SKIP_NOTE_MAX}
        error={error}
      />
      <View className="gap-sm">
        <Button
          label={copy.confirm}
          icon={copy.icon}
          onPress={onConfirm}
          loading={saving}
          disabled={note.trim().length === 0}
          accessibilityHint={copy.hint}
          fullWidth
        />
        {onDelete ? (
          <Button label="Excluir registro" variant="ghost" icon="delete-outline" onPress={onDelete} disabled={saving} fullWidth />
        ) : (
          <Button label="Cancelar" variant="ghost" onPress={onClose} disabled={saving} fullWidth />
        )}
      </View>
    </BottomSheet>
  );
}

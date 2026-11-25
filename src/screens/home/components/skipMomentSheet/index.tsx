import { Text, View } from 'react-native';

import { BottomSheet } from '@/components/ui/bottomSheet';
import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/textField';
import { SKIP_NOTE_MAX } from '@/shared/utils/skip';

type SkipMomentSheetProps = {
  /** Rótulo do momento a pular; `undefined` fecha o sheet. */
  momentLabel?: string;
  note: string;
  onChangeNote: (note: string) => void;
  error?: string;
  saving: boolean;
  onConfirm: () => void;
  onClose: () => void;
};

/** Pular a medição de um momento da rotina: a nota com o motivo é obrigatória. */
export function SkipMomentSheet({
  momentLabel,
  note,
  onChangeNote,
  error,
  saving,
  onConfirm,
  onClose,
}: SkipMomentSheetProps) {
  return (
    <BottomSheet visible={momentLabel !== undefined} onClose={onClose} title={`Pular ${momentLabel ?? ''}`}>
      <Text className="font-regular text-body-md text-text-secondary">
        Tudo bem não medir agora. Anote o motivo para você e sua equipe de saúde entenderem a rotina depois.
      </Text>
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
          label="Pular medição"
          icon="skip-next"
          onPress={onConfirm}
          loading={saving}
          disabled={note.trim().length === 0}
          accessibilityHint="Grava a nota e tira este momento das pendências de hoje"
          fullWidth
        />
        <Button label="Cancelar" variant="ghost" onPress={onClose} disabled={saving} fullWidth />
      </View>
    </BottomSheet>
  );
}

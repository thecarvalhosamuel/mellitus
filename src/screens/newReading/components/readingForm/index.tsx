import { ScrollView, Text, useWindowDimensions, View } from 'react-native';

import { ReadingContextPicker } from '@/components/glucose/readingContextPicker';
import { Button } from '@/components/ui/button';
import { GradientButton } from '@/components/ui/gradientButton';
import type { GlucoseReading } from '@/shared/types/reading';
import type { GlucoseEvent } from '@/shared/utils/guidance';

import { useReadingForm } from '../../useReadingForm';
import { GlucoseValueInput } from '../glucoseValueInput';
import { ReadingDateTimeField } from '../readingDateTimeField';
import { ReadingDetails } from '../readingDetails';

type ReadingFormProps = {
  existing?: GlucoseReading;
  onSaved: (message: string, event?: GlucoseEvent) => Promise<void>;
  /** Só no registro novo: hipo sem valor medido. */
  onUnmeasured?: () => void;
};

/** Conteúdo do sheet: valor, momento, detalhes e ações (salvar; na edição, excluir). */
export function ReadingForm({ existing, onSaved, onUnmeasured }: ReadingFormProps) {
  const form = useReadingForm(onSaved, existing);
  const { height } = useWindowDimensions();

  return (
    <>
      {/* Encolhe junto com o sheet quando o teclado abre; o campo focado é rolado para a vista. */}
      <ScrollView
        style={{ maxHeight: height * 0.6, flexShrink: 1 }}
        contentContainerClassName="gap-lg pb-sm"
        keyboardShouldPersistTaps="handled">
        <ReadingDateTimeField {...form.moment} />
        <GlucoseValueInput value={form.value} onChange={form.setValue} preview={form.preview} error={form.valueError} />
        {onUnmeasured && (
          <Button label="Tive uma hipo e não consegui medir" variant="ghost" icon="edit-note" onPress={onUnmeasured} disabled={form.saving} />
        )}
        <View className="gap-sm">
          <Text className="font-bold text-label-sm uppercase text-text-muted">Momento da leitura</Text>
          <ReadingContextPicker value={form.context} onChange={form.setContext} />
        </View>
        <ReadingDetails
          note={form.note}
          onNoteChange={form.setNote}
          insulinUnits={form.insulinUnits}
          onInsulinChange={form.setInsulinUnits}
          isCorrection={form.isCorrection}
          onCorrectionChange={form.setIsCorrection}
        />
      </ScrollView>
      <GradientButton
        label={form.isEdit ? 'Salvar Alterações' : 'Salvar Medição'}
        icon="save"
        onPress={form.save}
        disabled={!form.canSave}
        loading={form.saving}
      />
      {form.isEdit && <Button label="Excluir registro" variant="ghost" icon="delete-outline" onPress={form.confirmDelete} />}
    </>
  );
}

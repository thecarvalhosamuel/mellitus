import { ScrollView, Text, useWindowDimensions, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { GradientButton } from '@/components/ui/gradientButton';
import { TextField } from '@/components/ui/textField';
import { ToggleRow } from '@/components/ui/toggleRow';
import { HYPO_NOTE_MAX } from '@/shared/constants/hypoSymptoms';
import type { HypoEpisode } from '@/shared/types/hypoEpisode';
import type { GlucoseEvent } from '@/shared/utils/guidance';

import { useEpisodeForm } from '../../useEpisodeForm';
import { ReadingDateTimeField } from '../readingDateTimeField';
import { SymptomPicker } from '../symptomPicker';

type EpisodeFormProps = {
  existing?: HypoEpisode;
  onSaved: (message: string, event?: GlucoseEvent) => Promise<void>;
  /** Só no registro novo: volta para informar o valor. */
  onBack?: () => void;
};

/** Hipo sem valor medido: quando foi, sintomas, gravidade e nota. */
export function EpisodeForm({ existing, onSaved, onBack }: EpisodeFormProps) {
  const form = useEpisodeForm(onSaved, existing);
  const { height } = useWindowDimensions();

  return (
    <>
      <ScrollView
        style={{ maxHeight: height * 0.6, flexShrink: 1 }}
        contentContainerClassName="gap-lg pb-sm"
        keyboardShouldPersistTaps="handled">
        <Text className="font-regular text-body-md text-text-secondary">
          Sentiu uma hipo e não tem o valor? Registre o que aconteceu. Se ainda não se sente bem, peça ajuda primeiro.
        </Text>
        <ReadingDateTimeField {...form.moment} subject="hipo" />
        <View className="gap-sm">
          <Text className="font-bold text-label-sm uppercase text-text-muted">O que você sentiu</Text>
          <SymptomPicker value={form.symptoms} onChange={form.setSymptoms} />
        </View>
        <View>
          <ToggleRow
            title="Precisei de ajuda de outra pessoa"
            value={form.neededHelp}
            onValueChange={form.setNeededHelp}
          />
          <ToggleRow
            title="O aparelho mostrou “Lo”"
            description="A glicemia estava abaixo do que ele consegue medir."
            value={form.meterLow}
            onValueChange={form.setMeterLow}
          />
        </View>
        <TextField
          label="Nota (opcional)"
          value={form.note}
          onChangeText={form.setNote}
          placeholder="Ex.: estava caminhando, sem o aparelho"
          maxLength={HYPO_NOTE_MAX}
          multiline
        />
      </ScrollView>
      <GradientButton
        label={existing ? 'Salvar Alterações' : 'Salvar Hipo'}
        icon="save"
        onPress={form.save}
        disabled={!form.canSave}
        loading={form.saving}
      />
      {existing ? (
        <Button label="Excluir registro" variant="ghost" icon="delete-outline" onPress={form.confirmDelete} disabled={form.saving} />
      ) : (
        onBack && <Button label="Tenho o valor medido" variant="ghost" icon="arrow-back" onPress={onBack} disabled={form.saving} />
      )}
    </>
  );
}

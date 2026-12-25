import { router } from 'expo-router';

import { ScreenContainer } from '@/components/layout/screenContainer';
import { BackButton } from '@/components/ui/backButton';
import { GradientButton } from '@/components/ui/gradientButton';
import { FLOATING_BUTTON_INSET } from '@/shared/constants/layout';

import { FrequencySection } from './components/frequencySection';
import { useFrequencyForm } from './useFrequencyForm';

export function FrequencyScreen() {
  const form = useFrequencyForm();

  return (
    <ScreenContainer
      bottomInset={form.dirty ? FLOATING_BUTTON_INSET : 0}
      floating={
        form.dirty && <GradientButton label="Salvar alterações" icon="save" onPress={form.save} loading={form.saving} />
      }>
      <BackButton label="Voltar para Ajustes" onPress={() => router.back()} />
      <FrequencySection
        frequency={form.frequency}
        onModeChange={form.setMode}
        onChange={form.setFrequency}
        onCyclePositionChange={form.setCyclePosition}
      />
    </ScreenContainer>
  );
}

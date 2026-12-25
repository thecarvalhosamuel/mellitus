import { router } from 'expo-router';

import { ScreenContainer } from '@/components/layout/screenContainer';
import { BackButton } from '@/components/ui/backButton';
import { GradientButton } from '@/components/ui/gradientButton';
import { FLOATING_BUTTON_INSET } from '@/shared/constants/layout';

import { ProfileSection } from './components/profileSection';
import { useProfileForm } from './useProfileForm';

export function ProfileScreen() {
  const form = useProfileForm();

  return (
    <ScreenContainer
      bottomInset={form.dirty ? FLOATING_BUTTON_INSET : 0}
      floating={
        form.dirty && <GradientButton label="Salvar alterações" icon="save" onPress={form.save} loading={form.saving} />
      }>
      <BackButton label="Voltar para Ajustes" onPress={() => router.back()} />
      <ProfileSection name={form.name} onNameChange={form.setName} details={form.details} />
    </ScreenContainer>
  );
}

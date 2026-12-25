import { router } from 'expo-router';

import { ScreenContainer } from '@/components/layout/screenContainer';
import { BackButton } from '@/components/ui/backButton';

import { BackupSection } from './components/backupSection';
import { EraseDataSection } from './components/eraseDataSection';
import { useBackup } from './useBackup';
import { useEraseData } from './useEraseData';

export function BackupScreen() {
  const backup = useBackup();
  const eraser = useEraseData();

  return (
    <ScreenContainer>
      <BackButton label="Voltar para Ajustes" onPress={() => router.back()} />
      <BackupSection {...backup} />
      <EraseDataSection erasing={eraser.erasing} onErase={eraser.confirm} />
    </ScreenContainer>
  );
}

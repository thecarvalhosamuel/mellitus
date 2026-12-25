import { router } from 'expo-router';

import { StripEntrySheet } from '@/components/glucose/stripEntrySheet';
import { ScreenContainer } from '@/components/layout/screenContainer';
import { BackButton } from '@/components/ui/backButton';
import { useStripEntry } from '@/shared/hooks/useStripEntry';
import { useStripForecast } from '@/shared/hooks/useStripForecast';
import { useStripsStore } from '@/stores/strips';

import { StripEntryList } from './components/stripEntryList';
import { StripsCard } from './components/stripsCard';

export function StripsScreen() {
  const strips = useStripEntry();
  const forecast = useStripForecast();
  const entries = useStripsStore((s) => s.entries);
  const balance = useStripsStore((s) => s.balance);

  return (
    <ScreenContainer>
      <BackButton label="Voltar para Ajustes" onPress={() => router.back()} />
      <StripsCard balance={balance} {...forecast} onAddPack={strips.openPack} onAddLoss={strips.openLoss}>
        <StripEntryList entries={entries} onEdit={strips.openEdit} />
      </StripsCard>
      <StripEntrySheet {...strips.sheet} />
    </ScreenContainer>
  );
}

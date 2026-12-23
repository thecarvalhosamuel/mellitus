import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Text } from 'react-native';

import { BottomSheet } from '@/components/ui/bottomSheet';
import { useTheme } from '@/shared/hooks/useTheme';

import { EpisodeForm } from './components/episodeForm';
import { GuidancePanel } from './components/guidancePanel';
import { ReadingForm } from './components/readingForm';
import { useExistingRecord } from './useExistingRecord';
import { useGuidance } from './useGuidance';

/**
 * `/newReading` registra; `?id=…` edita uma leitura e `?episodeId=…`, uma hipo sem medição.
 * A orientação após hipo ou hiper aparece no mesmo sheet: dois modais seguidos falham no iOS.
 */
export function NewReadingScreen() {
  const { record, editing, isEpisode } = useExistingRecord();
  const guidance = useGuidance();
  const { colors } = useTheme();
  const [unmeasured, setUnmeasured] = useState(isEpisode);

  const close = () => router.back();
  const title =
    guidance.view?.guidance.title ??
    (unmeasured ? 'Hipo sem medição' : editing ? 'Editar Registro' : 'Registrar Glicemia');

  const renderContent = () => {
    if (guidance.view) {
      return (
        <GuidancePanel
          {...guidance.view}
          onCallEmergency={guidance.callEmergency}
          onEnableNotifications={guidance.enableNotifications}
          onClose={close}
        />
      );
    }
    switch (record.state) {
      case 'loading':
        return <ActivityIndicator color={colors.primary} className="py-lg" />;
      case 'missing':
        return (
          <Text className="pb-md font-regular text-body-md text-text-secondary">
            Não encontramos esse registro. Ele pode ter sido excluído.
          </Text>
        );
      case 'episode':
        return <EpisodeForm existing={record.episode} onSaved={guidance.finish} />;
      case 'reading':
        return <ReadingForm existing={record.reading} onSaved={guidance.finish} />;
      default:
        return unmeasured ? (
          <EpisodeForm onSaved={guidance.finish} onBack={() => setUnmeasured(false)} />
        ) : (
          <ReadingForm onSaved={guidance.finish} onUnmeasured={() => setUnmeasured(true)} />
        );
    }
  };

  return (
    <BottomSheet visible onClose={close} title={title}>
      {renderContent()}
    </BottomSheet>
  );
}

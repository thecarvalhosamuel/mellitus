import { router } from 'expo-router';

import { ScreenContainer } from '@/components/layout/screenContainer';
import { BackButton } from '@/components/ui/backButton';
import { NotificationPermissionBanner } from '@/components/ui/notificationPermissionBanner';
import { useNotificationNotice } from '@/shared/hooks/useNotificationNotice';

import { ExportSection } from './components/exportSection';
import { RemindersSection } from './components/remindersSection';
import { useReminders } from './useReminders';

export function RemindersScreen() {
  const { reminders, setReminders, exportReminders, setExportReminders, showRestDay } = useReminders();
  const notice = useNotificationNotice();

  return (
    <ScreenContainer>
      <BackButton label="Voltar para Ajustes" onPress={() => router.back()} />
      {notice && <NotificationPermissionBanner {...notice} />}
      <RemindersSection reminders={reminders} onChange={setReminders} showRestDay={showRestDay} />
      <ExportSection value={exportReminders} onChange={setExportReminders} />
    </ScreenContainer>
  );
}

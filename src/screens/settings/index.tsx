import { StripEntrySheet } from '@/components/glucose/stripEntrySheet';
import { StripsCard } from '@/components/glucose/stripsCard';
import { ScreenContainer } from '@/components/layout/screenContainer';
import { GradientButton } from '@/components/ui/gradientButton';
import { InfoBanner } from '@/components/ui/infoBanner';
import { useNotificationPermission } from '@/shared/hooks/useNotificationPermission';
import { useStripEntry } from '@/shared/hooks/useStripEntry';
import { useStripForecast } from '@/shared/hooks/useStripForecast';
import { useSettingsStore } from '@/stores/settings';
import { useStripsStore } from '@/stores/strips';

import { AppLockSection } from './components/appLockSection';
import { AppearanceSection } from './components/appearanceSection';
import { BackupSection } from './components/backupSection';
import { ExportSection } from './components/exportSection';
import { FrequencySection } from './components/frequencySection';
import { HealthIntegrationTile } from './components/healthIntegrationTile';
import { NotificationPermissionBanner } from './components/notificationPermissionBanner';
import { ProfileSection } from './components/profileSection';
import { RemindersSection } from './components/remindersSection';
import { StripEntryList } from './components/stripEntryList';
import { EraseDataSection } from './components/eraseDataSection';
import { useAppLockSetting } from './useAppLockSetting';
import { useBackup } from './useBackup';
import { useEraseData } from './useEraseData';
import { useSettings } from './useSettings';

/** Recomeça o rascunho quando as configurações são recarregadas do banco (ex.: depois de apagar tudo). */
export function SettingsScreen() {
  const generation = useSettingsStore((s) => s.generation);
  return <SettingsContent key={generation} />;
}

function SettingsContent() {
  const settings = useSettings();
  const appLock = useAppLockSetting();
  const backup = useBackup();
  const eraser = useEraseData();
  const strips = useStripEntry();
  const stripForecast = useStripForecast();
  const stripEntries = useStripsStore((s) => s.entries);
  const stripBalance = useStripsStore((s) => s.balance);
  const permission = useNotificationPermission();
  const showPermission =
    (settings.wantsNotifications || backup.monthlyReminder) && permission.status !== null && permission.status !== 'granted';

  return (
    <ScreenContainer>
      <ProfileSection name={settings.name} onNameChange={settings.setName} />
      <InfoBanner
        icon="notifications-active"
        title="Rotina e Alertas"
        description="Lembretes gentis no seu ritmo, combinados com a rotina que você e seu médico definiram."
      />
      {showPermission && (
        <NotificationPermissionBanner
          blocked={permission.status === 'blocked'}
          onRequest={() => void permission.request()}
        />
      )}
      <FrequencySection
        frequency={settings.frequency}
        onModeChange={settings.setMode}
        onChange={settings.setFrequency}
        onCyclePositionChange={settings.setCyclePosition}
      />
      <RemindersSection
        reminders={settings.reminders}
        onChange={settings.setReminders}
        showRestDay={settings.frequency.mode === 'alternating'}
      />
      <ExportSection value={settings.exportReminders} onChange={settings.setExportReminders}>
        <HealthIntegrationTile />
      </ExportSection>
      <AppearanceSection value={settings.appearance} onChange={settings.setAppearance} />
      <InfoBanner
        icon="verified"
        title="Salvo neste aparelho"
        description="Suas configurações entram em vigor assim que você salvar."
      />
      <GradientButton
        label="Salvar Preferências"
        icon="save"
        onPress={settings.save}
        disabled={!settings.dirty}
        loading={settings.saving}
      />
      {/* Fitas, bloqueio e backup são gravados na hora: ficam fora do que depende de "Salvar Preferências". */}
      <StripsCard balance={stripBalance} {...stripForecast} onAddPack={strips.openPack} onAddLoss={strips.openLoss}>
        <StripEntryList entries={stripEntries} onEdit={strips.openEdit} />
      </StripsCard>
      <AppLockSection {...appLock} />
      <BackupSection {...backup} />
      <EraseDataSection erasing={eraser.erasing} onErase={eraser.confirm} />
      <StripEntrySheet {...strips.sheet} />
    </ScreenContainer>
  );
}

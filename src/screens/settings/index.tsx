import { router } from 'expo-router';

import { StripEntrySheet } from '@/components/glucose/stripEntrySheet';
import { ScreenContainer } from '@/components/layout/screenContainer';
import { SectionGroup } from '@/components/layout/sectionGroup';
import { GradientButton } from '@/components/ui/gradientButton';
import { useErrorReport } from '@/shared/hooks/useErrorReport';
import { useNotificationPermission } from '@/shared/hooks/useNotificationPermission';
import { useStripEntry } from '@/shared/hooks/useStripEntry';
import { useStripForecast } from '@/shared/hooks/useStripForecast';
import { usePatternsStore } from '@/stores/patterns';
import { useSettingsStore } from '@/stores/settings';
import { useStripsStore } from '@/stores/strips';

import { AppLockSection } from './components/appLockSection';
import { AppearanceSection } from './components/appearanceSection';
import { BackupSection } from './components/backupSection';
import { EraseDataSection } from './components/eraseDataSection';
import { ExportSection } from './components/exportSection';
import { FrequencySection } from './components/frequencySection';
import { GoalsCard } from './components/goalsCard';
import { HealthIntegrationTile } from './components/healthIntegrationTile';
import { NotificationPermissionBanner } from './components/notificationPermissionBanner';
import { ProfileSection } from './components/profileSection';
import { RemindersSection } from './components/remindersSection';
import { StripEntryList } from './components/stripEntryList';
import { StripsCard } from './components/stripsCard';
import { SupportSection } from './components/supportSection';
import { useAppLockSetting } from './useAppLockSetting';
import { useBackup } from './useBackup';
import { useEraseData } from './useEraseData';
import { useSettings } from './useSettings';

/** Espaço no fim da lista para o botão de salvar flutuante não cobrir o último card. */
const SAVE_BUTTON_INSET = 64;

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
  const errorReport = useErrorReport();
  const strips = useStripEntry();
  const stripForecast = useStripForecast();
  const stripEntries = useStripsStore((s) => s.entries);
  const stripBalance = useStripsStore((s) => s.balance);
  const activePattern = usePatternsStore((s) => s.active);
  const permission = useNotificationPermission();
  const showPermission =
    (settings.wantsNotifications || backup.monthlyReminder) && permission.status !== null && permission.status !== 'granted';

  return (
    <ScreenContainer
      bottomInset={settings.dirty ? SAVE_BUTTON_INSET : 0}
      floating={
        settings.dirty && (
          <GradientButton label="Salvar alterações" icon="save" onPress={settings.save} loading={settings.saving} />
        )
      }>
      {/* No topo: vale para os lembretes de medição, de relatórios e de backup. */}
      {showPermission && (
        <NotificationPermissionBanner
          blocked={permission.status === 'blocked'}
          onRequest={() => void permission.request()}
        />
      )}
      <SectionGroup title="Perfil e aparência">
        <ProfileSection name={settings.name} onNameChange={settings.setName} details={settings.details} />
        <AppearanceSection value={settings.appearance} onChange={settings.setAppearance} />
      </SectionGroup>
      <SectionGroup title="Monitoramento" description="Suas metas, quando você mede e quantas fitas ainda tem.">
        <GoalsCard pattern={activePattern} onPress={() => router.push('/settings/goals')} />
        <FrequencySection
          frequency={settings.frequency}
          onModeChange={settings.setMode}
          onChange={settings.setFrequency}
          onCyclePositionChange={settings.setCyclePosition}
        />
        <StripsCard balance={stripBalance} {...stripForecast} onAddPack={strips.openPack} onAddLoss={strips.openLoss}>
          <StripEntryList entries={stripEntries} onEdit={strips.openEdit} />
        </StripsCard>
      </SectionGroup>
      <SectionGroup title="Lembretes" description="Avisos gentis para medir e para compartilhar seus relatórios.">
        <RemindersSection
          reminders={settings.reminders}
          onChange={settings.setReminders}
          showRestDay={settings.frequency.mode === 'alternating'}
        />
        <ExportSection value={settings.exportReminders} onChange={settings.setExportReminders} />
      </SectionGroup>
      <SectionGroup title="Dados e privacidade" description="Tudo o que você registra fica só neste aparelho.">
        <AppLockSection {...appLock} />
        <BackupSection {...backup} />
        <HealthIntegrationTile />
        <EraseDataSection erasing={eraser.erasing} onErase={eraser.confirm} />
      </SectionGroup>
      {errorReport.available && (
        <SectionGroup title="Ajuda">
          <SupportSection sending={errorReport.sending} onSend={errorReport.onSend} />
        </SectionGroup>
      )}
      <StripEntrySheet {...strips.sheet} />
    </ScreenContainer>
  );
}

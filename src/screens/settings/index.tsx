import { router } from 'expo-router';

import { ScreenContainer } from '@/components/layout/screenContainer';
import { SectionGroup } from '@/components/layout/sectionGroup';
import { Badge } from '@/components/ui/badge';
import { NotificationPermissionBanner } from '@/components/ui/notificationPermissionBanner';
import { ToggleRow } from '@/components/ui/toggleRow';
import { useErrorReport } from '@/shared/hooks/useErrorReport';
import { useNotificationNotice } from '@/shared/hooks/useNotificationNotice';

import { AppearanceRow } from './components/appearanceRow';
import { RowGroup } from './components/rowGroup';
import { SettingsRow } from './components/settingsRow';
import { useAppearanceSetting } from './useAppearanceSetting';
import { useAppLockSetting } from './useAppLockSetting';
import { useSettingsSummary } from './useSettingsSummary';

/** Índice de Ajustes: cada linha mostra o valor atual e abre a página de edição (DESIGN.md §5.5). */
export function SettingsScreen() {
  const summary = useSettingsSummary();
  const appearance = useAppearanceSetting();
  const appLock = useAppLockSetting();
  const errorReport = useErrorReport();
  const notice = useNotificationNotice();

  return (
    <ScreenContainer>
      {/* No topo: vale para os lembretes de medição, de relatórios e de backup. */}
      {notice && <NotificationPermissionBanner {...notice} />}
      <SectionGroup>
        <RowGroup>
          <SettingsRow
            icon="person-outline"
            title={summary.name}
            description={summary.profile}
            onPress={() => router.push('/settings/profile')}
            accessibilityHint="Abre a edição do perfil"
          />
        </RowGroup>
      </SectionGroup>
      <SectionGroup title="Monitoramento">
        <RowGroup>
          <SettingsRow
            icon="track-changes"
            title="Metas e padrão"
            description={summary.pattern}
            onPress={() => router.push('/settings/goals')}
          />
          <SettingsRow
            icon="autorenew"
            title="Frequência de controle"
            description={summary.frequency}
            onPress={() => router.push('/settings/frequency')}
          />
          <SettingsRow
            icon="inventory-2"
            title="Fitas de glicemia"
            description={summary.strips}
            badge={summary.stripsAlert && <Badge label={summary.stripsAlert} tone="offTarget" icon="warning-amber" />}
            badgeLabel={summary.stripsAlert}
            onPress={() => router.push('/settings/strips')}
          />
          <SettingsRow
            icon="notifications-none"
            title="Lembretes"
            description={summary.reminders}
            onPress={() => router.push('/settings/reminders')}
          />
        </RowGroup>
      </SectionGroup>
      <SectionGroup title="Aplicativo">
        <RowGroup>
          <AppearanceRow {...appearance} />
          <ToggleRow
            icon="lock-outline"
            title="Bloquear o app"
            description="Pede digital, rosto ou senha ao abrir e depois de 1 minuto fora do app."
            value={appLock.enabled}
            onValueChange={appLock.onChange}
            disabled={appLock.changing}
          />
        </RowGroup>
      </SectionGroup>
      <SectionGroup title="Dados e ajuda" description="Tudo o que você registra fica só neste aparelho.">
        <RowGroup>
          <SettingsRow
            icon="save-alt"
            title="Backup e dados"
            description={summary.backup}
            onPress={() => router.push('/settings/backup')}
          />
          {errorReport.available && (
            <SettingsRow
              icon="outgoing-mail"
              title="Relatório de erros"
              description="Envia ao suporte só detalhes técnicos, sem as suas leituras."
              onPress={errorReport.onSend}
              disabled={errorReport.sending}
              accessibilityHint="Abre o app de e-mail com o relatório anexado"
            />
          )}
          <SettingsRow
            icon="favorite-border"
            title="Apple Health / Health Connect"
            badge={<Badge label="Em breve" />}
            badgeLabel="Em breve"
          />
        </RowGroup>
      </SectionGroup>
    </ScreenContainer>
  );
}

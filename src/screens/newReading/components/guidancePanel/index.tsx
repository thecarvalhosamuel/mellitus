import { ScrollView, Text, useWindowDimensions, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { SubBlock } from '@/components/ui/subBlock';
import { EMERGENCY_PHONE } from '@/shared/constants/guidance';
import { useTheme } from '@/shared/hooks/useTheme';

import type { GuidanceReminder, GuidanceView } from '../../loadGuidance';

type GuidancePanelProps = GuidanceView & {
  savedMessage: string;
  onCallEmergency: () => void;
  onEnableNotifications: () => void;
  onClose: () => void;
};

const REMINDER_TEXT: Record<GuidanceReminder, string | undefined> = {
  none: undefined,
  scheduled: 'Vamos enviar uma notificação para lembrar você de medir.',
  'alarms-off': 'Os lembretes estão desligados em Ajustes, então o app não vai avisar.',
  undetermined: 'Ligue as notificações para receber o lembrete de medir.',
  blocked: 'As notificações estão desligadas. Ligue nos ajustes do aparelho para receber o lembrete.',
};

/** Orientação depois de salvar uma hipo ou hiper: sinais de alerta, próximos passos e conduta do médico. */
export function GuidancePanel(props: GuidancePanelProps) {
  const { guidance, doctor, reminder } = props;
  const { colors } = useTheme();
  const { height } = useWindowDimensions();
  const reminderText = REMINDER_TEXT[reminder];

  const warning = guidance.emergency ? (
    <View
      accessible
      accessibilityRole="alert"
      className="flex-row gap-sm rounded-card border border-status-danger-border bg-status-danger-bg p-md">
      <Icon name="emergency" size={20} color={colors.status.danger.fg} />
      <Text className="flex-1 font-semibold text-body-md text-status-danger-fg">{guidance.warning}</Text>
    </View>
  ) : (
    <Text className="font-regular text-body-md text-text-secondary">{guidance.warning}</Text>
  );

  return (
    <>
      <ScrollView style={{ maxHeight: height * 0.55, flexShrink: 1 }} contentContainerClassName="gap-md pb-sm">
        <Text className="font-regular text-body-sm text-text-muted">{props.savedMessage}</Text>
        {guidance.emergency && warning}
        <View className="gap-sm">
          <Text className="font-bold text-label-sm uppercase text-text-muted">O que fazer agora</Text>
          {guidance.steps.map((step) => (
            <View key={step} className="flex-row gap-sm">
              <Icon name="check-circle-outline" size={20} color={colors.primary} />
              <Text className="flex-1 font-semibold text-body-md tabular-nums text-text-strong">{step}</Text>
            </View>
          ))}
          {!guidance.emergency && warning}
        </View>
        <SubBlock>
          <Text className="font-bold text-label-lg text-text-strong">
            {doctor?.name ? `Conduta combinada com ${doctor.name}` : 'Conduta combinada com sua equipe'}
          </Text>
          <Text className="font-regular text-body-md text-text-secondary">
            {doctor?.notes ??
              'Siga o que você combinou com sua equipe de saúde. Se ainda não combinou, pergunte na próxima consulta e anote em Ajustes > Metas e padrão, num padrão personalizado.'}
          </Text>
        </SubBlock>
        {guidance.doctorAdvice && (
          <View className="flex-row gap-sm">
            <Icon name="medical-services" size={20} color={colors.primary} />
            <Text className="flex-1 font-regular text-body-md text-text-secondary">{guidance.doctorAdvice}</Text>
          </View>
        )}
        {reminderText && <Text className="font-regular text-body-sm text-text-muted">{reminderText}</Text>}
      </ScrollView>
      <View className="gap-sm">
        {guidance.emergency && (
          <Button
            label={`Ligar para o ${EMERGENCY_PHONE}`}
            variant="danger"
            icon="call"
            fullWidth
            onPress={props.onCallEmergency}
            accessibilityHint="Abre o telefone com o número do SAMU"
          />
        )}
        {(reminder === 'undetermined' || reminder === 'blocked') && (
          <Button label="Ligar notificações" variant="secondary" icon="notifications-active" fullWidth onPress={props.onEnableNotifications} />
        )}
        <Button label="Entendi" variant={guidance.emergency ? 'secondary' : 'primary'} fullWidth onPress={props.onClose} />
      </View>
    </>
  );
}

import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Icon, type IconName } from '@/components/ui/icon';
import { useTheme } from '@/shared/hooks/useTheme';

type SettingsRowProps = {
  icon: IconName;
  title: string;
  /** Valor atual ou explicação curta. */
  description?: string;
  /** Etiqueta à direita (ex.: "Acabando"), lida junto com `badgeLabel`. */
  badge?: ReactNode;
  badgeLabel?: string;
  /** Sem ação: linha só informativa. */
  onPress?: () => void;
  accessibilityHint?: string;
  disabled?: boolean;
};

/** Linha de Ajustes: ícone, título com o valor atual e seta para a página de edição (DESIGN.md §5.5). */
export function SettingsRow({
  icon,
  title,
  description,
  badge,
  badgeLabel,
  onPress,
  accessibilityHint,
  disabled = false,
}: SettingsRowProps) {
  const { colors } = useTheme();

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || !onPress}
      accessible
      accessibilityRole={onPress ? 'button' : 'text'}
      accessibilityLabel={[title, description, badgeLabel].filter(Boolean).join('. ')}
      accessibilityHint={accessibilityHint}
      accessibilityState={onPress ? { disabled } : undefined}
      className="min-h-control flex-row items-center gap-md py-sm active:opacity-70">
      <Icon name={icon} size={22} color={onPress ? colors.primary : colors.textMuted} />
      <View className="flex-1 gap-xs">
        <Text className="font-semibold text-label-lg text-text-strong">{title}</Text>
        {description && <Text className="font-regular text-body-sm tabular-nums text-text-muted">{description}</Text>}
      </View>
      {badge && <View>{badge}</View>}
      {onPress && <Icon name="chevron-right" size={22} color={colors.textMuted} />}
    </Pressable>
  );
}

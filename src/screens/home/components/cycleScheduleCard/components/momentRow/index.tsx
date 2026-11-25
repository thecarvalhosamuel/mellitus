import { Pressable, Text, View } from 'react-native';

import { Icon, type IconName } from '@/components/ui/icon';
import { useTheme } from '@/shared/hooks/useTheme';
import { cn } from '@/shared/utils/cn';

import type { ScheduleMoment } from '../../types';

type MomentRowProps = {
  moment: ScheduleMoment;
  onSkip: () => void;
  onUndoSkip: (id: string) => void;
};

const STATUS_TEXT = { done: 'Feito', pending: 'Pendente', skipped: 'Pulado' } as const;

/** Um momento do dia: feito, pendente (com "Pular") ou pulado (com a nota e "Desfazer"). */
export function MomentRow({ moment, onSkip, onUndoSkip }: MomentRowProps) {
  const { colors } = useTheme();
  const icon: IconName =
    moment.status === 'done' ? 'check-circle' : moment.status === 'skipped' ? 'skip-next' : 'radio-button-unchecked';
  const skip = moment.skip;

  return (
    <View className="gap-xs">
      <View className="flex-row items-center gap-xs">
        <Icon name={icon} size={16} color={moment.status === 'done' ? colors.status.inRange.fg : colors.textMuted} />
        <Text
          className={cn(
            'flex-1 font-medium text-body-sm',
            moment.status === 'done' ? 'text-status-in-range-fg' : 'text-text-secondary',
          )}>
          {moment.label}
          {moment.time ? ` · ${moment.time}` : ''} ({STATUS_TEXT[moment.status]})
        </Text>
        {moment.status === 'pending' && (
          <LinkAction label="Pular" hint={`Pular a medição de ${moment.label} com uma nota`} onPress={onSkip} />
        )}
        {skip && (
          <LinkAction
            label="Desfazer"
            hint={`Volta ${moment.label} para as medições pendentes`}
            onPress={() => onUndoSkip(skip.id)}
          />
        )}
      </View>
      {skip && (
        <Text numberOfLines={2} className="pl-[20px] font-regular text-body-sm text-text-muted">
          Nota: {skip.note}
        </Text>
      )}
    </View>
  );
}

/** Ação em texto com alvo de toque de 44 px. */
function LinkAction({ label, hint, onPress }: { label: string; hint: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      hitSlop={8}
      className="min-h-[44px] justify-center rounded-button px-sm active:bg-control">
      <Text className="font-semibold text-label-md text-primary">{label}</Text>
    </Pressable>
  );
}

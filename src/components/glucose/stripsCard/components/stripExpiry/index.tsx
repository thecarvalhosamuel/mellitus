import { Text, View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { SubBlock } from '@/components/ui/subBlock';
import { useTheme } from '@/shared/hooks/useTheme';
import type { StripExpiryNotice } from '@/shared/types/strips';

type StripExpiryProps = { notice: StripExpiryNotice };

/** Validade de uma caixa: vencida, perto de vencer ou com fitas que devem sobrar. */
export function StripExpiry({ notice }: StripExpiryProps) {
  const { colors } = useTheme();

  return (
    <SubBlock>
      <View accessible className="flex-row gap-sm">
        <Icon
          name={notice.attention ? 'event-busy' : 'event-available'}
          size={20}
          color={notice.attention ? colors.status.offTarget.fg : colors.primary}
        />
        <View className="flex-1 gap-xs">
          <Text className="font-bold text-label-lg text-text-strong" style={{ fontVariant: ['tabular-nums'] }}>
            {notice.title}
          </Text>
          {notice.detail !== '' && (
            <Text className="font-regular text-body-sm text-text-secondary">{notice.detail}</Text>
          )}
        </View>
      </View>
    </SubBlock>
  );
}

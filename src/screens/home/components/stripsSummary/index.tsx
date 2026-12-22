import { Text, View } from 'react-native';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { STRIP_LEVEL_LABELS } from '@/shared/constants/strips';
import { useTheme } from '@/shared/hooks/useTheme';
import type { StripExpiryNotice } from '@/shared/types/strips';
import { formatStripCount, getStripLevel } from '@/shared/utils/strips';

type StripsSummaryProps = {
  /** Fitas restantes; `null` sem nenhuma caixa cadastrada. */
  balance: number | null;
  /** Quando a última fita deve ser usada. */
  forecast?: { day: string; moment: string; daysLeft: string };
  expiryNotices: StripExpiryNotice[];
  onAddPack: () => void;
};

/** Fitas em uma linha, junto da última leitura (DESIGN.md §5.1). O controle completo fica em Ajustes. */
export function StripsSummary({ balance, forecast, expiryNotices, onAddPack }: StripsSummaryProps) {
  const { colors } = useTheme();
  const level = balance === null ? 'ok' : getStripLevel(balance);
  const running = level !== 'ok';
  const needsAttention = running || expiryNotices.some((n) => n.attention);

  return (
    <Card status={needsAttention ? 'offTarget' : undefined} className="gap-sm">
      <View className="flex-row items-center gap-sm">
        <Icon name="inventory-2" size={20} color={colors.primary} />
        <View accessible className="flex-1 gap-xs">
          <Text className="font-bold text-label-lg text-text-strong" style={{ fontVariant: ['tabular-nums'] }}>
            {balance === null
              ? 'Fitas de glicemia'
              : `${formatStripCount(balance)} ${balance === 1 ? 'restante' : 'restantes'}`}
          </Text>
          {balance === null && (
            <Text className="font-regular text-body-sm text-text-secondary">
              Cadastre suas fitas para acompanhar quantas ainda restam.
            </Text>
          )}
          {forecast && (
            <Text className="font-regular text-body-sm text-text-secondary">
              Última fita {forecast.daysLeft}: {forecast.day} • {forecast.moment}
            </Text>
          )}
        </View>
        {level !== 'ok' && <Badge label={STRIP_LEVEL_LABELS[level]} tone="offTarget" icon="warning-amber" />}
      </View>
      {expiryNotices.map((notice) => (
        <View key={notice.id} accessible className="flex-row items-center gap-sm">
          <Icon
            name={notice.attention ? 'event-busy' : 'event-available'}
            size={20}
            color={notice.attention ? colors.status.offTarget.fg : colors.primary}
          />
          <Text className="flex-1 font-regular text-body-sm text-text-secondary">{notice.title}</Text>
        </View>
      ))}
      {/* Só quando faz falta: com fitas suficientes, o resumo é apenas informativo. */}
      {(balance === null || running) && (
        <Button label="Adicionar fitas" icon="add" variant="secondary" onPress={onAddPack} fullWidth />
      )}
    </Card>
  );
}

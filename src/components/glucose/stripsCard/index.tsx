import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { useTheme } from '@/shared/hooks/useTheme';
import type { StripExpiryNotice, StripLevel } from '@/shared/types/strips';
import { getStripLevel } from '@/shared/utils/strips';

import { StripExpiry } from './components/stripExpiry';
import { StripForecast, type StripForecastProps } from './components/stripForecast';

type StripsCardProps = {
  /** Fitas restantes; `null` sem nenhuma caixa cadastrada. */
  balance: number | null;
  /** Quando as fitas devem acabar. */
  forecast?: StripForecastProps;
  /** Caixas vencidas, perto de vencer ou que devem sobrar. */
  expiryNotices?: StripExpiryNotice[];
  onAddPack: () => void;
  onAddLoss: () => void;
  /** Conteúdo extra (ex.: lista de registros em Ajustes). */
  children?: ReactNode;
};

const NOTICES: Record<Exclude<StripLevel, 'ok'>, { badge: string; message: string }> = {
  low: { badge: 'Acabando', message: 'Suas fitas estão acabando. Que tal já providenciar a próxima caixa?' },
  empty: { badge: 'Sem fitas', message: 'Pelo seu registro, as fitas acabaram. Ao receber novas, adicione aqui.' },
};

/** Saldo de fitas com aviso de que estão acabando e atalhos para adicionar ou registrar perda. */
export function StripsCard({ balance, forecast, expiryNotices = [], onAddPack, onAddLoss, children }: StripsCardProps) {
  const { colors } = useTheme();
  const level = balance === null ? 'ok' : getStripLevel(balance);
  const notice = level === 'ok' ? undefined : NOTICES[level];

  const needsAttention = notice !== undefined || expiryNotices.some((n) => n.attention);

  return (
    <Card status={needsAttention ? 'offTarget' : undefined}>
      <View className="flex-row items-center justify-between gap-sm">
        <View className="flex-1 flex-row items-center gap-xs">
          <Icon name="inventory-2" size={20} color={colors.primary} />
          <Text accessibilityRole="header" className="flex-1 font-bold text-headline-sm text-text-strong">
            Fitas de glicemia
          </Text>
        </View>
        {notice && <Badge label={notice.badge} tone="offTarget" icon="warning-amber" />}
      </View>
      {balance === null ? (
        <Text className="font-regular text-body-md text-text-secondary">
          Cadastre suas fitas para acompanhar quantas ainda restam.
        </Text>
      ) : (
        <View className="gap-xs">
          <View accessible className="flex-row items-baseline gap-xs">
            <Text className="font-bold text-display-numeric text-text-strong" style={{ fontVariant: ['tabular-nums'] }}>
              {balance}
            </Text>
            <Text className="font-medium text-body-md text-text-muted">
              {balance === 1 ? 'fita restante' : 'fitas restantes'}
            </Text>
          </View>
          {notice && <Text className="font-regular text-body-sm text-text-secondary">{notice.message}</Text>}
        </View>
      )}
      {forecast && <StripForecast {...forecast} />}
      {expiryNotices.map((expiry) => (
        <StripExpiry key={expiry.id} notice={expiry} />
      ))}
      <View className="gap-sm">
        <Button label="Adicionar fitas" icon="add" variant="secondary" onPress={onAddPack} fullWidth />
        {balance !== null && (
          <Button label="Registrar perda ou erro" icon="remove-circle-outline" variant="ghost" onPress={onAddLoss} fullWidth />
        )}
      </View>
      {children}
    </Card>
  );
}

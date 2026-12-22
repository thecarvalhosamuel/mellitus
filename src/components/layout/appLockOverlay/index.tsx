import { type ReactNode, useEffect } from 'react';
import { BackHandler, Platform, Text, View } from 'react-native';
import { FullWindowOverlay } from 'react-native-screens';

import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { useTheme } from '@/shared/hooks/useTheme';

type AppLockOverlayProps = {
  /** `false`: só esconde o conteúdo, enquanto o app está em segundo plano. */
  locked: boolean;
  unlocking: boolean;
  onUnlock: () => void;
};

/** No iOS, telas modais são nativas e cobririam uma view comum. */
function TopLayer({ children }: { children: ReactNode }) {
  return Platform.OS === 'ios' ? <FullWindowOverlay>{children}</FullWindowOverlay> : children;
}

/** Cobre o app inteiro enquanto ele está bloqueado ou em segundo plano. */
export function AppLockOverlay({ locked, unlocking, onUnlock }: AppLockOverlayProps) {
  const { colors } = useTheme();

  useEffect(() => {
    // "Voltar" sai do app em vez de navegar nas telas escondidas.
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      BackHandler.exitApp();
      return true;
    });
    return () => subscription.remove();
  }, []);

  return (
    <TopLayer>
      <View
        accessibilityViewIsModal
        className="absolute inset-0 items-center justify-center gap-md px-margin"
        style={{ backgroundColor: colors.bg }}>
        <View className="h-16 w-16 items-center justify-center rounded-full" style={{ backgroundColor: colors.primaryTint }}>
          <Icon name="lock-outline" size={32} color={colors.onPrimaryTint} />
        </View>
        {locked && (
          <>
            <View className="gap-xs">
              <Text
                accessibilityRole="header"
                className="text-center font-bold text-headline-sm"
                style={{ color: colors.textStrong }}>
                Mellitus bloqueado
              </Text>
              <Text className="text-center font-regular text-body-md" style={{ color: colors.textSecondary }}>
                Seus registros estão guardados. Confirme que é você para continuar.
              </Text>
            </View>
            <Button
              label="Desbloquear"
              icon="lock-open"
              onPress={onUnlock}
              loading={unlocking}
              loadingLabel="Confirmando…"
              fullWidth
            />
          </>
        )}
      </View>
    </TopLayer>
  );
}

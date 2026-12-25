import { Stack } from 'expo-router';

import { useTheme } from '@/shared/hooks/useTheme';

// Ajustes → Metas → Novo Padrão Personalizado empilham dentro da aba (DESIGN.md §5.3 e §5.4).
export default function SettingsLayout() {
  const { colors } = useTheme();
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }} />;
}

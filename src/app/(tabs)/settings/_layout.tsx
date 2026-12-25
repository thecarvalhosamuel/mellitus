import { Stack } from 'expo-router';

import { useTheme } from '@/shared/hooks/useTheme';

// Páginas de edição de Ajustes empilham dentro da aba (DESIGN.md §5.3 a §5.5).
export default function SettingsLayout() {
  const { colors } = useTheme();
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }} />;
}

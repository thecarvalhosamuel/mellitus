import { Text, View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { SegmentedControl } from '@/components/ui/segmentedControl';
import { useTheme } from '@/shared/hooks/useTheme';
import type { Appearance } from '@/shared/types/settings';

type AppearanceRowProps = { value: Appearance; onChange: (value: Appearance) => void };

const OPTIONS = [
  { value: 'system' as const, label: 'Automático' },
  { value: 'light' as const, label: 'Claro' },
  { value: 'dark' as const, label: 'Escuro' },
];

/** Automático (sistema) · Claro · Escuro, aplicado na hora (DESIGN.md §10.6). */
export function AppearanceRow({ value, onChange }: AppearanceRowProps) {
  const { colors } = useTheme();

  return (
    <View className="gap-sm py-sm">
      <View className="flex-row items-center gap-md">
        <Icon name="brightness-6" size={22} color={colors.primary} />
        <Text className="flex-1 font-semibold text-label-lg text-text-strong">Aparência</Text>
      </View>
      <SegmentedControl accessibilityLabel="Aparência" options={OPTIONS} value={value} onChange={onChange} />
    </View>
  );
}

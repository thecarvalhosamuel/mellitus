import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

type SettingsGroupProps = { title: string; description?: string; children: ReactNode };

/** Grupo de Ajustes por assunto: título, descrição curta e os cards relacionados (DESIGN.md §5.5). */
export function SettingsGroup({ title, description, children }: SettingsGroupProps) {
  return (
    <View className="gap-md pb-md">
      <View className="gap-xs">
        <Text accessibilityRole="header" className="font-bold text-headline-lg text-text-strong">
          {title}
        </Text>
        {description && <Text className="font-regular text-body-sm text-text-secondary">{description}</Text>}
      </View>
      {children}
    </View>
  );
}

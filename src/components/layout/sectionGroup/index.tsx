import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

type SectionGroupProps = { title: string; description?: string; children: ReactNode };

/** Grupo de cards por assunto: título, descrição curta e os cards relacionados (DESIGN.md §5.1 e §5.5). */
export function SectionGroup({ title, description, children }: SectionGroupProps) {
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

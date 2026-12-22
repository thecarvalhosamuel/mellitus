import { Text, View } from 'react-native';

type StepIntroProps = { title: string; description: string };

/** Título e explicação no topo de cada passo. */
export function StepIntro({ title, description }: StepIntroProps) {
  return (
    <View className="gap-xs">
      <Text accessibilityRole="header" className="font-bold text-headline-lg text-text-strong">
        {title}
      </Text>
      <Text className="font-regular text-body-md text-text-secondary">{description}</Text>
    </View>
  );
}

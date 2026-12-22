import { Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { InfoBanner } from '@/components/ui/infoBanner';
import { TextField } from '@/components/ui/textField';

type WelcomeStepProps = {
  name: string;
  onNameChange: (name: string) => void;
  maxLength: number;
  restoring: boolean;
  onRestore: () => void;
};

/** Boas-vindas, privacidade, o nome (opcional) usado no avatar e na saudação, e a volta de um backup. */
export function WelcomeStep({ name, onNameChange, maxLength, restoring, onRestore }: WelcomeStepProps) {
  return (
    <View className="gap-md">
      <View className="gap-xs">
        <Text accessibilityRole="header" className="font-bold text-headline-lg text-text-strong">
          Boas-vindas ao Mellitus
        </Text>
        <Text className="font-regular text-body-md text-text-secondary">
          Registre suas glicemias, acompanhe as metas combinadas com seu médico e leve um histórico organizado para a
          consulta.
        </Text>
      </View>
      <InfoBanner
        icon="smartphone"
        title="Seus dados ficam neste aparelho"
        description="Sem conta, sem nuvem. Nada sai daqui sem você pedir."
      />
      <TextField
        label="Como podemos te chamar?"
        value={name}
        onChangeText={onNameChange}
        placeholder="Seu nome (opcional)"
        maxLength={maxLength}
        autoCapitalize="words"
        helper="Aparece na saudação e no laudo em PDF. Você pode mudar depois em Ajustes."
      />
      <Button
        label="Já tenho um backup"
        icon="restore"
        variant="secondary"
        fullWidth
        onPress={onRestore}
        loading={restoring}
        loadingLabel="Abrindo…"
        accessibilityHint="Escolhe o arquivo de backup e traz seus dados de volta"
      />
    </View>
  );
}

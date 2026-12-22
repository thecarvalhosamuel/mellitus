import { Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

type SupportSectionProps = { sending: boolean; onSend: () => void };

/** Relatório de erros por e-mail. O endereço do suporte não aparece aqui. */
export function SupportSection({ sending, onSend }: SupportSectionProps) {
  return (
    <Card>
      <View className="gap-xs">
        <Text accessibilityRole="header" className="font-bold text-headline-sm text-text-strong">
          Relatório de erros
        </Text>
        <Text className="font-regular text-body-sm text-text-secondary">
          Se algo não funcionou bem, envie o relatório por e-mail para o suporte do Mellitus. Ele leva só detalhes técnicos
          das falhas, a versão do app e o modelo do aparelho, sem as suas leituras. Você confere tudo antes de enviar.
        </Text>
      </View>
      <Button
        label="Enviar para o suporte"
        icon="outgoing-mail"
        variant="secondary"
        fullWidth
        onPress={onSend}
        loading={sending}
        loadingLabel="Abrindo…"
        accessibilityHint="Abre o app de e-mail com o relatório anexado"
      />
    </Card>
  );
}

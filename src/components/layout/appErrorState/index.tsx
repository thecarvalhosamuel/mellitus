import { Text, View } from 'react-native';

import { Button } from '@/components/ui/button';

type AppErrorStateProps = {
  title: string;
  description: string;
  /** Detalhe técnico: só aparece em desenvolvimento. */
  error?: Error;
  onRetry?: () => void;
  /** Envio do relatório de erros ao suporte; sem ele, o botão não aparece. */
  report?: { sending: boolean; onSend: () => void };
};

/** Falha que impede a tela de abrir: mensagem calma, dados preservados, opção de tentar de novo. */
export function AppErrorState({ title, description, error, onRetry, report }: AppErrorStateProps) {
  return (
    <View className="flex-1 items-center justify-center gap-sm bg-bg px-margin">
      <Text accessibilityRole="header" className="text-center font-bold text-headline-sm text-text-strong">
        {title}
      </Text>
      <Text className="text-center font-regular text-body-md text-text-secondary">{description}</Text>
      {onRetry && (
        <View className="mt-md self-stretch">
          <Button label="Tentar de novo" icon="refresh" variant="secondary" fullWidth onPress={onRetry} />
        </View>
      )}
      {report && (
        <View className="mt-md gap-sm self-stretch">
          <Button
            label="Enviar erro para o suporte"
            icon="outgoing-mail"
            variant="ghost"
            fullWidth
            onPress={report.onSend}
            loading={report.sending}
            loadingLabel="Abrindo…"
            accessibilityHint="Abre o app de e-mail com o relatório anexado"
          />
          <Text className="text-center font-regular text-body-sm text-text-muted">
            O relatório vai por e-mail, só com detalhes técnicos, sem as suas leituras.
          </Text>
        </View>
      )}
      {__DEV__ && error && (
        <Text selectable className="mt-md font-regular text-body-sm text-status-danger-fg">
          {error.message}
        </Text>
      )}
    </View>
  );
}

import { useState } from 'react';
import { Alert } from 'react-native';

import { logError } from '@/services/errorLog';
import { composeErrorReport } from '@/services/support';
import { SUPPORT_EMAIL } from '@/shared/constants/support';

/**
 * Envio do relatório de erros ao suporte. Usa Alert, e não toast, porque também
 * roda nas telas de falha, onde o toast não está montado.
 */
export function useErrorReport() {
  const [sending, setSending] = useState(false);

  const send = async () => {
    setSending(true);
    try {
      const result = await composeErrorReport();
      if (result === 'empty') {
        Alert.alert('Nenhum erro registrado', 'Está tudo certo por aqui: não há nada para enviar.');
      } else if (result === 'unavailable') {
        Alert.alert('E-mail não configurado', 'Configure um app de e-mail neste aparelho e tente de novo.');
      }
    } catch (error) {
      logError('support.report', error);
      Alert.alert('Não foi possível abrir o e-mail', 'Tente de novo em instantes.');
    } finally {
      setSending(false);
    }
  };

  return { available: SUPPORT_EMAIL !== null, sending, onSend: () => void send() };
}

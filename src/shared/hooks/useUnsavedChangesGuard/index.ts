import { useNavigation, usePreventRemove } from 'expo-router';
import { Alert } from 'react-native';

/** Ao sair com mudanças não salvas (botão, gesto ou aba), pergunta antes de descartar. */
export function useUnsavedChangesGuard(dirty: boolean): void {
  const navigation = useNavigation();

  usePreventRemove(dirty, ({ data }) =>
    Alert.alert('Descartar as mudanças?', 'O que você mudou nesta página ainda não foi salvo.', [
      { text: 'Continuar editando', style: 'cancel' },
      { text: 'Descartar', style: 'destructive', onPress: () => navigation.dispatch(data.action) },
    ]),
  );
}

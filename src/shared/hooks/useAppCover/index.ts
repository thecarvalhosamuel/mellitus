import { createContext, type ReactNode, useContext } from 'react';

/**
 * Tela de bloqueio enquanto o app está escondido; `null` com ele liberado. No
 * Android, sheets abrem numa janela acima de tudo e precisam desenhá-la por dentro.
 */
export const AppCoverContext = createContext<ReactNode>(null);

export const useAppCover = () => useContext(AppCoverContext);

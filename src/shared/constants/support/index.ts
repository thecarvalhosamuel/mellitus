/** Destino do relatório de erros (`.env.local`). Nunca aparece nas telas do app; sem valor, o envio fica escondido. */
export const SUPPORT_EMAIL: string | null = process.env.EXPO_PUBLIC_SUPPORT_EMAIL?.trim() || null;

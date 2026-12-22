import { File, Paths } from 'expo-file-system';

import type { ErrorLogEntry } from '@/shared/types/errorLog';
import { appendEntry, createEntry, parseEntries } from '@/shared/utils/errorLog';

// Log de erros em arquivo, e não no SQLite: precisa funcionar quando o banco não abre.
// Fica só no aparelho até a pessoa escolher enviar (DESIGN.md §13.8).

const logFile = () => new File(Paths.document, 'error-log.json');

export function readErrorLog(): ErrorLogEntry[] {
  const file = logFile();
  return file.exists ? parseEntries(file.textSync()) : [];
}

/** Registra uma falha. Síncrono, para dar tempo de gravar antes de o app fechar; nunca lança. */
export function logError(scope: string, error: unknown): void {
  try {
    logFile().writeSync(JSON.stringify(appendEntry(readErrorLog(), createEntry(scope, error, new Date()))));
  } catch {
    // O log não pode causar outra falha.
  }
}

/** Para falhas que não interrompem a pessoa: `tarefa().catch(logFailure('reminders.sync'))`. */
export const logFailure = (scope: string) => (error: unknown) => logError(scope, error);

export function clearErrorLog(): void {
  const file = logFile();
  if (file.exists) file.delete();
}

type HermesInternal = {
  enablePromiseRejectionTracker?: (options: {
    allRejections: boolean;
    onUnhandled: (id: number, rejection: unknown) => void;
  }) => void;
};

let installed = false;

/** Registra também as falhas que ninguém tratou, sem mudar o que o React Native já faz com elas. */
export function installErrorLogging(): void {
  if (installed) return;
  installed = true;

  const previous = ErrorUtils.getGlobalHandler();
  ErrorUtils.setGlobalHandler((error, isFatal) => {
    logError(isFatal ? 'app.fatal' : 'app.uncaught', error);
    previous(error, isFatal);
  });

  // Em desenvolvimento, o React Native já usa este rastreador para mostrar o aviso na tela.
  if (!__DEV__) {
    const hermes = (globalThis as { HermesInternal?: HermesInternal }).HermesInternal;
    hermes?.enablePromiseRejectionTracker?.({
      allRejections: true,
      onUnhandled: (_id, rejection) => logError('app.unhandledRejection', rejection),
    });
  }
}

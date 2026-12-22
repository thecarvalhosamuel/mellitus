import { randomUUID } from 'expo-crypto';
import { useState } from 'react';
import { Alert } from 'react-native';

import { backupRepository } from '@/database/repositories/backup';
import { deleteAttachmentFile, writeAttachmentBase64 } from '@/services/attachments';
import { pickBackupFile } from '@/services/backup';
import { logError, logFailure } from '@/services/errorLog';
import { cancelAllNotifications } from '@/services/notifications';
import { reloadAppData } from '@/shared/hooks/reloadAppData';
import { syncReminders } from '@/shared/hooks/useReminderSync';
import { toast } from '@/shared/hooks/useToast';
import type { BackupFile } from '@/shared/types/backup';
import { type BackupErrorReason, BackupFormatError, formatBackupDate, parseBackup } from '@/shared/utils/backup';
import { formatReadingCount } from '@/shared/utils/format';
import { useSettingsStore } from '@/stores/settings';

const ERROR_MESSAGES: Record<BackupErrorReason, string> = {
  'not-backup': 'Este arquivo não é um backup do Mellitus. Procure por "mellitus-backup" no nome.',
  'newer-version': 'Este backup foi feito por uma versão mais nova. Atualize o Mellitus e tente de novo.',
  damaged: 'Este backup está incompleto ou danificado. Seus dados atuais não mudaram.',
};

const removeFiles = (uris: string[]) => {
  for (const uri of uris) {
    try {
      deleteAttachmentFile(uri);
    } catch {
      // Sobra de arquivo não atrapalha os dados.
    }
  }
};

/**
 * Troca os dados do aparelho pelos do backup. Os anexos são gravados antes, com
 * nomes novos, e os antigos só saem depois do banco: uma falha não perde nada.
 */
export async function restoreBackup({ attachments, ...backup }: BackupFile): Promise<void> {
  const previous = (await backupRepository.listAttachments()).map((a) => a.fileUri);
  const written: string[] = [];
  try {
    const restored = [];
    for (const { base64, ...attachment } of attachments) {
      const fileUri = await writeAttachmentBase64(base64, attachment.mimeType, randomUUID());
      written.push(fileUri);
      restored.push({ ...attachment, fileUri });
    }
    // O bloqueio é uma escolha deste aparelho: restaurar não liga nem desliga.
    const appLock = useSettingsStore.getState().settings.appLock ?? { enabled: false };
    await backupRepository.replaceAll({ ...backup, settings: { ...backup.settings, appLock } }, restored);
  } catch (error) {
    removeFiles(written);
    throw error;
  }
  removeFiles(previous);
  await cancelAllNotifications().catch(() => undefined);
  await reloadAppData();
  await syncReminders().catch(logFailure('reminders.sync'));
}

/** Escolher o arquivo → conferir → confirmar → restaurar. */
export function useBackupRestore() {
  const [restoring, setRestoring] = useState(false);

  const restore = async (backup: BackupFile) => {
    setRestoring(true);
    try {
      await restoreBackup(backup);
      toast.success('Seus registros estão de volta.', 'Backup restaurado');
    } catch (error) {
      logError('backup.restore', error);
      toast.error('Não foi possível restaurar o backup. Tente de novo.');
    } finally {
      setRestoring(false);
    }
  };

  const pick = async () => {
    setRestoring(true);
    try {
      const text = await pickBackupFile();
      if (text === null) return;
      const backup = parseBackup(text, await backupRepository.getDatabaseVersion());
      Alert.alert(
        'Restaurar este backup?',
        `Backup de ${formatBackupDate(backup.exportedAt)}, com ${formatReadingCount(backup.readings.length)}. Isso substituirá os dados atuais deste aparelho.`,
        [
          { text: 'Cancelar', style: 'cancel' },
          { text: 'Restaurar', style: 'destructive', onPress: () => void restore(backup) },
        ],
      );
    } catch (error) {
      if (!(error instanceof BackupFormatError)) logError('backup.read', error);
      toast.error(
        error instanceof BackupFormatError ? ERROR_MESSAGES[error.reason] : 'Não conseguimos ler este arquivo. Tente de novo.',
      );
    } finally {
      setRestoring(false);
    }
  };

  return { restoring, pick };
}

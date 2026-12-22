import { useState } from 'react';

import { backupRepository } from '@/database/repositories/backup';
import { settingsRepository } from '@/database/repositories/settings';
import { readAttachmentBase64 } from '@/services/attachments';
import { shareBackupFile } from '@/services/backup';
import { logError } from '@/services/errorLog';
import { SharingUnavailableError } from '@/services/export/share';
import { toast } from '@/shared/hooks/useToast';
import type { BackupAttachment, BackupFile } from '@/shared/types/backup';
import { BACKUP_SCHEMA_VERSION, backupFileName } from '@/shared/utils/backup';
import { useSettingsStore } from '@/stores/settings';

/** Monta o backup completo. `missingFiles`: anexos cujo arquivo não está mais no aparelho. */
export async function buildBackup(now: Date): Promise<{ backup: BackupFile; missingFiles: number }> {
  const [databaseVersion, tables, settings, stored] = [
    await backupRepository.getDatabaseVersion(),
    await backupRepository.dumpTables(),
    await settingsRepository.getAll(),
    await backupRepository.listAttachments(),
  ];

  const attachments: BackupAttachment[] = [];
  for (const { fileUri, ...attachment } of stored) {
    const base64 = await readAttachmentBase64(fileUri);
    if (base64 !== null) attachments.push({ ...attachment, base64 });
  }

  const backup: BackupFile = {
    app: 'mellitus',
    schemaVersion: BACKUP_SCHEMA_VERSION,
    databaseVersion,
    exportedAt: now.toISOString(),
    ...tables,
    settings,
    attachments,
  };
  return { backup, missingFiles: stored.length - attachments.length };
}

/** Gera o arquivo, abre o compartilhamento e guarda a data. Usado pelos botões e pelo lembrete mensal. */
export async function exportBackup(now: Date = new Date()): Promise<void> {
  try {
    const { backup, missingFiles } = await buildBackup(now);
    await shareBackupFile(JSON.stringify(backup), backupFileName(now));
    const { settings, update } = useSettingsStore.getState();
    // O sistema não informa se a pessoa salvou ou só fechou a folha: vale a data em que o arquivo foi gerado.
    await update('backup', { monthlyReminder: false, ...settings.backup, lastBackupAt: backup.exportedAt });
    if (missingFiles > 0) {
      toast.error('Backup gerado, mas algum anexo não foi encontrado no aparelho e ficou de fora.');
    }
  } catch (error) {
    logError('backup.export', error);
    toast.error(
      error instanceof SharingUnavailableError
        ? 'Este aparelho não permite compartilhar arquivos.'
        : 'Não foi possível gerar o backup. Tente de novo.',
    );
  }
}

/** Estado "gerando…" para botões, em volta de `exportBackup`. */
export function useBackupExport() {
  const [exporting, setExporting] = useState(false);
  const run = async () => {
    setExporting(true);
    await exportBackup();
    setExporting(false);
  };
  return { exporting, run };
}

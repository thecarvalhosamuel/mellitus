import { wipeDatabase } from '@/database/wipe';
import { deleteAllAttachmentFiles } from '@/services/attachments';
import { clearErrorLog } from '@/services/errorLog';
import { clearExportCache } from '@/services/export/share';
import { cancelAllNotifications } from '@/services/notifications';
import { reloadAppData } from '@/shared/hooks/reloadAppData';
import { syncReminders } from '@/shared/hooks/useReminderSync';

const bestEffort = async (task: () => unknown) => {
  try {
    await task();
  } catch {
    // Sobras de arquivo ou notificação não impedem o recomeço.
  }
};

/**
 * Apaga leituras, padrões próprios, anexos, perfil e configurações, e deixa o
 * app como recém-instalado (DESIGN.md §13.8). O banco vem primeiro: se ele
 * falhar, nada mais é tocado e o erro sobe para a tela.
 */
export async function eraseAllData(now: Date = new Date()): Promise<void> {
  await wipeDatabase(now);

  await bestEffort(cancelAllNotifications);
  await bestEffort(deleteAllAttachmentFiles);
  await bestEffort(clearExportCache);
  await bestEffort(clearErrorLog);

  await reloadAppData(now);

  // Lembretes de fábrica voltam a valer (se a permissão continuar concedida).
  await bestEffort(syncReminders);
}

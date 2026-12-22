import * as Device from 'expo-device';
import { composeAsync, isAvailableAsync } from 'expo-mail-composer';

import { readErrorLog } from '@/services/errorLog';
import { cacheFile } from '@/services/export/share';
import { currentAppVersion } from '@/services/updates';
import { SUPPORT_EMAIL } from '@/shared/constants/support';
import { toDateKey } from '@/shared/utils/date';
import { formatReport } from '@/shared/utils/errorLog';

export type ErrorReportResult = 'opened' | 'empty' | 'unavailable';

/** Abre o app de e-mail com o relatório anexado; quem envia é a pessoa. */
export async function composeErrorReport(now: Date = new Date()): Promise<ErrorReportResult> {
  const entries = readErrorLog();
  if (entries.length === 0) return 'empty';
  if (!SUPPORT_EMAIL || !(await isAvailableAsync())) return 'unavailable';

  const appVersion = currentAppVersion();
  const device = {
    appVersion,
    system: `${Device.osName ?? '?'} ${Device.osVersion ?? ''}`.trim(),
    model: [Device.manufacturer, Device.modelName].filter(Boolean).join(' ') || '?',
  };
  // Não é apagado ao voltar: no Android, o app de e-mail pode ler o anexo depois disso.
  // O próximo relatório do dia o substitui e "Apagar todos os dados" o remove.
  const file = cacheFile(`mellitus-erros-${toDateKey(now)}.txt`);
  file.writeSync(formatReport(entries, device, now));

  await composeAsync({
    recipients: [SUPPORT_EMAIL],
    subject: `Mellitus ${appVersion}: relatório de erros`,
    body: 'Se quiser, conte o que você estava fazendo quando o problema aconteceu:\n\n',
    attachments: [file.uri],
  });
  return 'opened';
}

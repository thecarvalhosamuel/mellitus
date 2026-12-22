import { getDocumentAsync } from 'expo-document-picker';
import { File } from 'expo-file-system';

import { assertSharingAvailable, cacheFile, shareAndCleanUp } from '@/services/export/share';

/** Grava o backup no cache, abre a folha de compartilhamento (Arquivos, Drive, e-mail…) e apaga o temporário. */
export async function shareBackupFile(content: string, fileName: string): Promise<void> {
  await assertSharingAvailable();
  const file = cacheFile(fileName);
  await file.write(content);
  await shareAndCleanUp(file, { mimeType: 'application/json', UTI: 'public.json', dialogTitle: 'Guardar backup' });
}

/** Texto do arquivo escolhido, ou `null` se a pessoa cancelar. */
export async function pickBackupFile(): Promise<string | null> {
  // Qualquer tipo: Drive e WhatsApp costumam entregar .json sem o tipo certo. O conteúdo é conferido depois.
  // Sem cópia, como na importação: no Expo Go a cópia do seletor não pode ser lida.
  const result = await getDocumentAsync({ type: '*/*', copyToCacheDirectory: false, multiple: false });
  if (result.canceled || !result.assets[0]) return null;
  return new File(result.assets[0].uri).text();
}

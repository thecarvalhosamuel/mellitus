import { File } from 'expo-file-system';
import { printToFileAsync } from 'expo-print';

import { assertSharingAvailable, cacheFile, shareAndCleanUp } from '../share';

export { SharingUnavailableError } from '../share';

/** A4 em pontos (72 dpi). */
const A4 = { width: 595, height: 842 };

/**
 * Gera o PDF a partir do HTML, abre a folha de compartilhamento e limpa o arquivo.
 * O conteúdo vem em base64 e é gravado num arquivo nosso: o PDF que o expo-print
 * cria fica fora das pastas que o expo-file-system libera (no Expo Go, mover ou
 * copiar esse arquivo é recusado por falta de permissão).
 */
export async function sharePdfReport(html: string, fileName: string): Promise<void> {
  await assertSharingAvailable();

  const { uri, base64 } = await printToFileAsync({ html, ...A4, base64: true });
  discardPrinted(uri);
  if (!base64) throw new Error('PDF gerado sem conteúdo.');

  const named = cacheFile(fileName);
  await named.write(base64, { encoding: 'base64' });
  await shareAndCleanUp(named, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: 'Compartilhar laudo' });
}

/** Apaga o PDF original do expo-print, se tivermos permissão; senão o sistema limpa o cache. */
function discardPrinted(uri: string): void {
  try {
    const printed = new File(uri);
    if (printed.exists) printed.delete();
  } catch {
    // Melhor esforço.
  }
}

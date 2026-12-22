import { isRunningInExpoGo } from 'expo';
import { getLinkingURL } from 'expo-linking';
import { Platform } from 'react-native';

/**
 * Android: se o sistema encerrou o processo e o app ainda está nos recentes, o link chega por
 * `onNewIntent` antes de o JS escutar, e a URL inicial vem vazia. O expo-linking guarda esse link.
 */
export function redirectSystemPath({ path, initial }: { path: string; initial: boolean }): string {
  if (!initial || Platform.OS !== 'android' || isRunningInExpoGo()) return path;
  return getLinkingURL() ?? path;
}

import { authenticateAsync, getEnrolledLevelAsync, SecurityLevel } from 'expo-local-authentication';

/** O aparelho tem digital, rosto ou ao menos uma senha/PIN configurados? */
export async function hasDeviceSecurity(): Promise<boolean> {
  return (await getEnrolledLevelAsync()) !== SecurityLevel.NONE;
}

/** Pede digital ou rosto, com a senha do aparelho como alternativa. */
export async function confirmIdentity(reason: string): Promise<boolean> {
  const result = await authenticateAsync({ promptMessage: reason, cancelLabel: 'Cancelar', disableDeviceFallback: false });
  return result.success;
}

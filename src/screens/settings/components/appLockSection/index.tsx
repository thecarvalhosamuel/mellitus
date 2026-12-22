import { Card } from '@/components/ui/card';
import { ToggleRow } from '@/components/ui/toggleRow';

type AppLockSectionProps = { enabled: boolean; changing: boolean; onChange: (enabled: boolean) => void };

/** Bloqueio do app com a biometria ou a senha do aparelho (DESIGN.md §13.8). */
export function AppLockSection({ enabled, changing, onChange }: AppLockSectionProps) {
  return (
    <Card>
      <ToggleRow
        icon="lock-outline"
        title="Bloquear o app"
        description="Pede digital, rosto ou a senha do aparelho ao abrir e depois de 1 minuto fora do app."
        value={enabled}
        onValueChange={onChange}
        disabled={changing}
      />
    </Card>
  );
}

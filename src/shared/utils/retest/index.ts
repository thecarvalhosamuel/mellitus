import { RETEST_KIND_BY_STATUS, RETEST_MINUTES, type RetestKind } from '@/shared/constants/retest';
import type { GlucoseReading } from '@/shared/types/reading';

/** `measured: false` = hipo registrada sem valor. */
type RetestSource = Pick<GlucoseReading, 'id' | 'status' | 'timestamp'> & { measured?: boolean };

export type RetestReminder = {
  id: string;
  kind: RetestKind;
  readingId: string;
  date: Date;
  title: string;
  body: string;
};

export function getRetestKind(reading: Pick<GlucoseReading, 'status'> | undefined): RetestKind | undefined {
  return reading && RETEST_KIND_BY_STATUS[reading.status];
}

const elapsedLabel = (minutes: number) => {
  if (minutes < 60) return `Já se passaram ${minutes} minutos`;
  return minutes === 60 ? 'Já se passou 1 hora' : `Já se passaram ${minutes / 60} horas`;
};

/**
 * Lembretes de nova medição do registro mais recente, contados do horário dela.
 * Os que já passaram (leitura registrada depois) ficam de fora. O texto não cita
 * hipo nem hiper: a notificação aparece na tela bloqueada.
 */
export function buildRetestReminders(latest: RetestSource | undefined, now: Date): RetestReminder[] {
  const kind = getRetestKind(latest);
  if (!latest || !kind) return [];
  return RETEST_MINUTES[kind]
    .map((minutes) => ({
      id: `retest-${latest.id}-${minutes}`,
      kind,
      readingId: latest.id,
      date: new Date(Date.parse(latest.timestamp) + minutes * 60_000),
      title: 'Hora de medir de novo',
      body: `${elapsedLabel(minutes)} ${latest.measured === false ? 'do seu último registro' : 'da sua última medição'}. Registre uma nova glicemia para acompanhar.`,
    }))
    .filter((item) => item.date.getTime() > now.getTime());
}

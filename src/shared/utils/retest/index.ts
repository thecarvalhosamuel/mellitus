import { RETEST_KIND_BY_STATUS, RETEST_MINUTES, type RetestKind } from '@/shared/constants/retest';
import type { GlucoseReading } from '@/shared/types/reading';
import { formatTime } from '@/shared/utils/format';

type RetestSource = Pick<GlucoseReading, 'id' | 'status' | 'timestamp'>;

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
 * Lembretes de nova medição da leitura mais recente, contados do horário dela.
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
      body: `${elapsedLabel(minutes)} da sua última medição. Registre uma nova glicemia para acompanhar.`,
    }))
    .filter((item) => item.date.getTime() > now.getTime());
}

/** Mensagem exibida ao salvar a leitura; `undefined` se não há nova medição a lembrar. */
export function buildRetestNotice(reminders: RetestReminder[]): { title: string; message: string } | undefined {
  if (reminders.length === 0) return undefined;
  const first = formatTime(reminders[0].date);
  const last = formatTime(reminders[reminders.length - 1].date);
  const care = 'Siga a orientação da sua equipe de saúde e, se não se sentir bem, procure ajuda.';
  if (reminders[0].kind === 'hypo') {
    return {
      title: 'Sua glicemia está baixa',
      message: `Meça de novo às ${first}, 15 minutos depois desta medição. ${care}`,
    };
  }
  const when = first === last ? `até ${last}` : `entre ${first} e ${last}`;
  return {
    title: 'Sua glicemia está alta',
    message: `Meça de novo ${when}, de 1 a 2 horas depois desta medição. ${care}`,
  };
}

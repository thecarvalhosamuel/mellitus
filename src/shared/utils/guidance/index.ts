import { FREQUENT_HYPOS, GUIDANCE_WINDOW_MINUTES, SAME_HYPO_MINUTES } from '@/shared/constants/guidance';
import { RETEST_MINUTES } from '@/shared/constants/retest';
import type { HypoEpisode } from '@/shared/types/hypoEpisode';
import type { GlucoseReading, GlucoseStatus } from '@/shared/types/reading';
import { formatTime } from '@/shared/utils/format';
import { isSevereEpisode } from '@/shared/utils/hypoEpisode';
import { getRetestKind } from '@/shared/utils/retest';

/** Leitura ou hipo sem medição, no que importa para orientar. */
export type GlucoseEvent = { id: string; timestamp: string; status: GlucoseStatus; measured: boolean };

export type GuidanceKind = 'hypo' | 'persistent-hypo' | 'severe-hypo' | 'severe-hyper';

export type Guidance = {
  kind: GuidanceKind;
  title: string;
  /** O que fazer agora, em ordem. */
  steps: string[];
  /** Quando procurar ajuda. */
  warning: string;
  /** Oferece a ligação para o SAMU. */
  emergency: boolean;
  /** Hipos frequentes ou severa: sugere conversar com o médico. */
  doctorAdvice?: string;
};

const MINUTE = 60_000;

export const readingToEvent = ({ id, timestamp, status }: Pick<GlucoseReading, 'id' | 'timestamp' | 'status'>): GlucoseEvent => ({
  id,
  timestamp,
  status,
  measured: true,
});

export const episodeToEvent = (episode: HypoEpisode): GlucoseEvent => ({
  id: episode.id,
  timestamp: episode.timestamp,
  status: isSevereEpisode(episode) ? 'severe-hypo' : 'hypo',
  measured: false,
});

/** O mais recente entre a última leitura e a última hipo sem medição. No empate, vale a leitura. */
export function getLatestEvent(reading?: GlucoseReading, episode?: HypoEpisode | null): GlucoseEvent | undefined {
  if (episode && (!reading || Date.parse(episode.timestamp) > Date.parse(reading.timestamp))) return episodeToEvent(episode);
  return reading && readingToEvent(reading);
}

const time = (event: GlucoseEvent) => Date.parse(event.timestamp);
const isHypo = (event: GlucoseEvent) => getRetestKind(event) === 'hypo';

/** Eventos até o atual, do mais antigo ao mais novo, com o atual no fim (versão gravada agora). */
function timeline(event: GlucoseEvent, history: GlucoseEvent[]): GlucoseEvent[] {
  const before = history.filter((e) => e.id !== event.id && time(e) <= time(event));
  return [...before.sort((a, b) => time(a) - time(b)), event];
}

/** Medições seguidas da mesma hipo contam uma vez só. */
function countHypoOccurrences(hypos: GlucoseEvent[]): number {
  return hypos.filter((e, i) => i === 0 || time(e) - time(hypos[i - 1]) > SAME_HYPO_MINUTES * MINUTE).length;
}

function getDoctorAdvice(events: GlucoseEvent[], current: GlucoseEvent): string | undefined {
  if (!isHypo(current)) return undefined;
  const from = time(current) - FREQUENT_HYPOS.days * 24 * 60 * MINUTE;
  const hypos = events.filter((e) => isHypo(e) && time(e) >= from);
  const count = countHypoOccurrences(hypos);
  if (count >= FREQUENT_HYPOS.count) {
    return `Foram ${count} hipos nos últimos ${FREQUENT_HYPOS.days} dias. Converse com seu médico: talvez seja preciso rever o tratamento.`;
  }
  if (current.status === 'severe-hypo') {
    return 'Conte ao seu médico sobre esta hipo severa, mesmo que você já esteja se sentindo bem.';
  }
  if (hypos.some((e) => e.status === 'severe-hypo')) {
    return 'Você teve uma hipo severa nos últimos dias. Conte ao seu médico, mesmo que já esteja se sentindo bem.';
  }
  return undefined;
}

function getRetestStep(event: GlucoseEvent, now: Date): string {
  if (!event.measured) return 'Meça a glicemia assim que conseguir, para saber como está.';
  const kind = getRetestKind(event) ?? 'hypo';
  const pending = RETEST_MINUTES[kind].map((m) => new Date(time(event) + m * MINUTE)).filter((d) => d > now);
  if (pending.length === 0) return 'Meça a glicemia de novo agora.';
  if (kind === 'hypo') return `Meça de novo às ${formatTime(pending[0])}, 15 minutos depois desta medição.`;
  return pending.length > 1
    ? `Meça de novo entre ${formatTime(pending[0])} e ${formatTime(pending[1])}.`
    : `Meça de novo até ${formatTime(pending[0])}.`;
}

const HYPO_SIGNS = 'Em caso de confusão, desmaio, convulsão ou dificuldade de engolir, ligue para o SAMU (192) ou vá ao pronto-socorro.';

const COPY: Record<GuidanceKind, { title: string; steps: string[]; warning: string; emergency: boolean }> = {
  hypo: {
    title: 'Sua glicemia está baixa',
    steps: [],
    warning: 'Se não melhorar ou não se sentir bem, procure ajuda.',
    emergency: false,
  },
  'persistent-hypo': {
    title: 'Sua glicemia continua baixa',
    steps: ['Fique com alguém por perto, se puder.'],
    warning: `Se não melhorar, procure atendimento. ${HYPO_SIGNS}`,
    emergency: true,
  },
  'severe-hypo': {
    title: 'Sua glicemia está muito baixa',
    steps: ['Fique com alguém por perto e não dirija.'],
    warning: HYPO_SIGNS,
    emergency: true,
  },
  'severe-hyper': {
    title: 'Sua glicemia está muito alta',
    steps: [],
    warning:
      'Em caso de vômito, falta de ar, sonolência ou confusão, vá ao pronto-socorro ou ligue para o SAMU (192). Se continuar alta, fale com sua equipe de saúde.',
    emergency: true,
  },
};

function getKind(events: GlucoseEvent[], event: GlucoseEvent): GuidanceKind | undefined {
  if (event.status === 'severe-hypo' || event.status === 'severe-hyper') return event.status;
  if (event.status !== 'hypo') return undefined;
  const previous = events[events.length - 2];
  const persists = previous && isHypo(previous) && time(event) - time(previous) <= SAME_HYPO_MINUTES * MINUTE;
  return persists ? 'persistent-hypo' : 'hypo';
}

/**
 * Orientação depois de salvar uma hipo ou hiper severa; `undefined` se não há o que
 * orientar ou se o registro é antigo. A conduta em si é a combinada com o médico:
 * o app não sugere dose nem alimento. `history` traz os últimos dias.
 */
export function buildGuidance(event: GlucoseEvent, history: GlucoseEvent[], now: Date): Guidance | undefined {
  if (now.getTime() - time(event) > GUIDANCE_WINDOW_MINUTES * MINUTE) return undefined;
  const events = timeline(event, history);
  const kind = getKind(events, event);
  if (!kind) return undefined;
  const copy = COPY[kind];
  const doctorAdvice = getDoctorAdvice(events, event);
  return {
    kind,
    title: event.measured ? copy.title : kind === 'severe-hypo' ? 'Essa hipo pede atenção' : 'Cuide-se agora',
    steps: [...copy.steps, getRetestStep(event, now)],
    warning: copy.warning,
    emergency: copy.emergency,
    ...(doctorAdvice && { doctorAdvice }),
  };
}

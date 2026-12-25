import { HYPO_SYMPTOMS } from '@/shared/constants/hypoSymptoms';
import type { HypoEpisode, HypoEpisodeInput } from '@/shared/types/hypoEpisode';
import { formatDayMonth, formatTime } from '@/shared/utils/format';

type Signs = Pick<HypoEpisode, 'symptoms' | 'neededHelp' | 'meterLow'>;

/** Severa: precisou de ajuda, aparelho em "Lo" ou sintoma que afeta a consciência. */
export const isSevereEpisode = ({ symptoms, neededHelp, meterLow }: Signs): boolean =>
  neededHelp || meterLow || symptoms.some((s) => HYPO_SYMPTOMS[s].severe);

/** Mensagem de erro se não há nada que descreva a hipo, ou `undefined` se pode salvar. */
export const validateEpisode = ({ symptoms, neededHelp, meterLow }: Signs): string | undefined =>
  symptoms.length > 0 || neededHelp || meterLow ? undefined : 'Marque pelo menos um sintoma ou uma das opções abaixo.';

export function buildEpisode(id: string, input: HypoEpisodeInput): HypoEpisode {
  const error = validateEpisode(input);
  if (error) throw new Error(error);
  const { timestamp, symptoms, neededHelp, meterLow } = input;
  const note = input.note?.trim();
  return { id, timestamp: new Date(timestamp).toISOString(), symptoms, neededHelp, meterLow, ...(note && { note }) };
}

/** "Tremor, Suor frio · Aparelho mostrou “Lo” · Precisou de ajuda" */
export function describeEpisode({ symptoms, neededHelp, meterLow }: Signs): string {
  return [
    symptoms.map((s) => HYPO_SYMPTOMS[s].label).join(', '),
    meterLow && 'Aparelho mostrou “Lo”',
    neededHelp && 'Precisou de ajuda',
  ]
    .filter(Boolean)
    .join(' · ');
}

export const episodeLabel = (episode: Signs) => (isSevereEpisode(episode) ? 'Hipo Severa' : 'Hipo');

/** "2 (1 severa)" */
export function formatEpisodeCount(episodes: Signs[]): string {
  const severe = episodes.filter(isSevereEpisode).length;
  return severe === 0 ? String(episodes.length) : `${episodes.length} (${severe} ${severe === 1 ? 'severa' : 'severas'})`;
}

/** "24 de Outubro às 14:30" (ou "24 de Outubro de 2024 às 14:30"): nos arquivos, sem "hoje" e "ontem". */
export const formatEpisodeMoment = ({ timestamp }: Pick<HypoEpisode, 'timestamp'>, withYear = false) =>
  `${formatDayMonth(timestamp)}${withYear ? ` de ${new Date(timestamp).getFullYear()}` : ''} às ${formatTime(timestamp)}`;

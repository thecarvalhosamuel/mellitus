import { logError } from '@/services/errorLog';
import { getNotificationPermission } from '@/services/notifications';
import { FREQUENT_HYPOS } from '@/shared/constants/guidance';
import {
  buildGuidance,
  episodeToEvent,
  getLatestEvent,
  readingToEvent,
  type GlucoseEvent,
  type Guidance,
} from '@/shared/utils/guidance';
import { buildRetestReminders } from '@/shared/utils/retest';
import { useHypoEpisodesStore } from '@/stores/hypoEpisodes';
import { usePatternsStore } from '@/stores/patterns';
import { useReadingsStore } from '@/stores/readings';
import { useSettingsStore } from '@/stores/settings';

/** `none`: não há mais aviso a enviar (o horário de medir de novo já passou). */
export type GuidanceReminder = 'none' | 'scheduled' | 'alarms-off' | 'undetermined' | 'blocked';

export type GuidanceView = {
  guidance: Guidance;
  /** Conduta anotada no padrão ativo, nas palavras da pessoa ou do médico. */
  doctor?: { name: string; notes: string };
  reminder: GuidanceReminder;
};

/** Últimos dias de leituras e hipos sem medição. Se a consulta falhar, orienta só pelo registro atual. */
async function loadHistory(event: GlucoseEvent): Promise<GlucoseEvent[]> {
  const at = Date.parse(event.timestamp);
  const from = new Date(at - FREQUENT_HYPOS.days * 86_400_000).toISOString();
  const to = new Date(at + 1).toISOString();
  try {
    const [readings, episodes] = await Promise.all([
      useReadingsStore.getState().listRange(from, to),
      useHypoEpisodesStore.getState().listRange(from, to),
    ]);
    return [...readings.map(readingToEvent), ...episodes.map(episodeToEvent)];
  } catch (error) {
    logError('guidance.history', error);
    return [];
  }
}

async function getReminder(event: GlucoseEvent, now: Date): Promise<GuidanceReminder> {
  if (buildRetestReminders(event, now).length === 0) return 'none';
  if (!useSettingsStore.getState().settings.reminders?.alarmsEnabled) return 'alarms-off';
  const permission = await getNotificationPermission().catch(() => 'undetermined' as const);
  return permission === 'granted' ? 'scheduled' : permission;
}

/**
 * O que mostrar depois de salvar uma hipo ou hiper. `undefined` se não há o que orientar
 * ou se já existe um registro mais novo. Nunca lança: o registro já está salvo.
 */
export async function loadGuidance(event: GlucoseEvent): Promise<GuidanceView | undefined> {
  const latest = getLatestEvent(useReadingsStore.getState().recent[0], useHypoEpisodesStore.getState().latest);
  if (latest && latest.id !== event.id && Date.parse(latest.timestamp) > Date.parse(event.timestamp)) return undefined;

  const now = new Date();
  const guidance = buildGuidance(event, await loadHistory(event), now);
  if (!guidance) return undefined;
  const team = usePatternsStore.getState().active?.medicalTeam;
  const notes = team?.notes?.trim();
  return {
    guidance,
    ...(notes && { doctor: { name: team?.name.trim() ?? '', notes } }),
    reminder: await getReminder(event, now),
  };
}

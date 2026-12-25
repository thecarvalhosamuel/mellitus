import { router } from 'expo-router';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { logFailure } from '@/services/errorLog';
import {
  configureNotifications,
  ensurePermission,
  onReminderResponse,
  replaceExportReminders,
  replaceReminderPlan,
  replaceRetestReminders,
  replaceStripExpiryReminders,
  schedulePostMealTimer,
  snoozeNotification,
  takeLaunchResponse,
  type ReminderResponse,
} from '@/services/notifications';
import { exportBackup } from '@/shared/hooks/useBackupExport';
import { runExport, sharePeriodReport, shareSpreadsheet } from '@/shared/hooks/useExportFlow';
import type { MealContext } from '@/shared/types/reading';
import { buildExportReminderPlan, type ExportReminderKind, previousMonth, previousWeekPeriod } from '@/shared/utils/exportReminders';
import { monthPeriod } from '@/shared/utils/exportPeriod';
import { getLatestEvent } from '@/shared/utils/guidance';
import { buildReminderPlan } from '@/shared/utils/reminders';
import { buildRetestReminders, getRetestKind } from '@/shared/utils/retest';
import { buildExpiryReminders } from '@/shared/utils/stripExpiry';
import { runWhenUnlocked } from '@/stores/appLock';
import { useHypoEpisodesStore } from '@/stores/hypoEpisodes';
import { useReadingsStore } from '@/stores/readings';
import { useSettingsStore } from '@/stores/settings';
import { useSkipsStore } from '@/stores/skips';
import { useStripsStore } from '@/stores/strips';

/** Momentos que disparam o timer pós-refeição ao serem registrados. */
const PRE_MEAL: MealContext[] = ['pre-meal', 'pre-dinner'];

async function applyRetestReminders(): Promise<void> {
  if (!(await ensurePermission(false))) return;
  await configureNotifications();
  const latest = getLatestEvent(useReadingsStore.getState().recent[0], useHypoEpisodesStore.getState().latest);
  const enabled = useSettingsStore.getState().settings.reminders?.alarmsEnabled;
  if (!enabled || !latest || !getRetestKind(latest)) return replaceRetestReminders([]);
  await replaceRetestReminders(buildRetestReminders(latest, new Date()), latest.id);
}

let retestQueue: Promise<void> = Promise.resolve();

/**
 * Lembretes de nova medição após hipo ou hiper, sempre pelo registro mais recente
 * (leitura ou hipo sem medição):
 * medir de novo, editar ou excluir já atualiza ou cancela. Uma execução por vez,
 * para uma gravação antiga não reagendar o que a nova cancelou.
 */
export function syncRetestReminders(): Promise<void> {
  const run = retestQueue.then(applyRetestReminders);
  retestQueue = run.catch(() => undefined);
  return run;
}

async function applyReminders(): Promise<void> {
  const { frequency, reminders, exportReminders, backup } = useSettingsStore.getState().settings;
  if (!(await ensurePermission(false))) return;
  await configureNotifications();
  await syncRetestReminders();
  if (frequency && reminders) {
    // Medições puladas (com nota) contam como resolvidas: não lembrar delas.
    const todayContexts = [
      ...useReadingsStore.getState().today.map((r) => r.context),
      ...useSkipsStore.getState().today.map((s) => s.context),
    ];
    await replaceReminderPlan(buildReminderPlan({ frequency, reminders, now: new Date(), todayContexts }));
  }
  // Segue o interruptor geral de lembretes.
  await replaceStripExpiryReminders(
    reminders?.alarmsEnabled ? buildExpiryReminders(useStripsStore.getState().lots, new Date()) : [],
  );
  if (exportReminders) await replaceExportReminders(buildExportReminderPlan(exportReminders, backup));
}

let reminderQueue: Promise<void> = Promise.resolve();

/**
 * Recalcula e reagenda os lembretes dos próximos 7 dias com as configurações e
 * as leituras de hoje, e os lembretes de exportação (repetidos).
 * Não pede permissão: sem permissão, não faz nada. Uma execução por vez: ligar e
 * desligar rápido um lembrete não deixa avisos antigos agendados.
 */
export function syncReminders(): Promise<void> {
  const run = reminderQueue.then(applyReminders);
  reminderQueue = run.catch(() => undefined);
  return run;
}

/** Lembrete de exportação tocado: gera o arquivo do período que fechou e abre o compartilhamento. */
function runExportReminder(kind: ExportReminderKind): Promise<void> {
  router.navigate('/history');
  if (kind === 'backup-monthly') return exportBackup();
  const now = new Date();
  if (kind === 'export-weekly') {
    const period = previousWeekPeriod(now);
    return runExport(() => shareSpreadsheet(period), {
      empty: `Não há medições de ${period.label} para a planilha.`,
      failed: 'Não foi possível gerar a planilha. Tente pelo Histórico.',
    });
  }
  const month = previousMonth(now);
  return runExport(() => sharePeriodReport(monthPeriod(month)), {
    empty: `Não há medições em ${month.label} para o laudo.`,
    failed: 'Não foi possível gerar o laudo. Tente pelo Histórico.',
  });
}

/** Cada toque é tratado uma vez, mesmo se chegar pelo listener e pela abertura do app. */
const handled = new Set<string>();

function handleResponse(response: ReminderResponse): void {
  if (handled.has(response.id)) return;
  handled.add(response.id);
  // Só "Adiar" funciona com o app bloqueado: o resto mostra ou exporta dados.
  if (response.action === 'export') {
    runWhenUnlocked(() => void runExportReminder(response.kind));
  } else if (response.action === 'strips') {
    runWhenUnlocked(() => router.navigate('/'));
  } else if (response.action === 'snooze') {
    const minutes = useSettingsStore.getState().settings.reminders?.snoozeMinutes ?? 10;
    void snoozeNotification(response.content, minutes).catch(logFailure('reminders.snooze'));
  } else {
    runWhenUnlocked(() => router.push('/newReading'));
  }
}

/**
 * Mantém as notificações em dia (início do app, nova leitura, mudança de rotina)
 * e trata os toques: "Registrar" abre o registro; "Adiar" reagenda em 10 min;
 * depois de hipo ou hiper, lembra de medir de novo; lembrete de exportação gera e compartilha o arquivo.
 */
export function useReminderSync(): void {
  useEffect(() => {
    const run = () => void syncReminders().catch(logFailure('reminders.sync'));
    const runRetest = () => void syncRetestReminders().catch(logFailure('reminders.retest'));
    run();

    const offReadings = useReadingsStore.subscribe((state, prev) => {
      if (state.recent[0] !== prev.recent[0]) runRetest();
      if (state.today === prev.today) return;
      run();
      // Leitura nova antes da refeição → timer pós-refeição, se os alarmes estiverem ligados.
      const known = new Set(prev.today.map((r) => r.id));
      const added = state.today.find((r) => !known.has(r.id));
      const reminders = useSettingsStore.getState().settings.reminders;
      if (added && PRE_MEAL.includes(added.context) && reminders?.alarmsEnabled) {
        void ensurePermission(false)
          .then((granted) => (granted ? schedulePostMealTimer(reminders.postMealTimerHours) : undefined))
          .catch(logFailure('reminders.postMeal'));
      }
    });

    const offEpisodes = useHypoEpisodesStore.subscribe((state, prev) => {
      if (state.latest !== prev.latest) runRetest();
    });

    const offSkips = useSkipsStore.subscribe((state, prev) => {
      if (state.today !== prev.today) run();
    });

    // O saldo muda a cada medição; só reagenda quando muda alguma validade em estoque.
    const expiries = (lots: { expiresOn?: string }[]) => lots.map((lot) => lot.expiresOn ?? '').join();
    const offStrips = useStripsStore.subscribe((state, prev) => {
      if (expiries(state.lots) !== expiries(prev.lots)) run();
    });

    const offSettings = useSettingsStore.subscribe((state, prev) => {
      const s = state.settings;
      const p = prev.settings;
      if (
        s.frequency !== p.frequency ||
        s.reminders !== p.reminders ||
        s.exportReminders !== p.exportReminders ||
        s.backup?.monthlyReminder !== p.backup?.monthlyReminder
      )
        run();
    });

    // A permissão pode ter sido ligada nos ajustes do aparelho.
    const appState = AppState.addEventListener('change', (state) => {
      if (state === 'active') runRetest();
    });

    const offResponses = onReminderResponse(handleResponse);
    // App aberto pelo toque numa notificação (antes de o listener existir).
    void takeLaunchResponse()
      .then((response) => response && handleResponse(response))
      .catch(logFailure('reminders.open'));

    return () => {
      offReadings();
      offEpisodes();
      offSkips();
      offStrips();
      offSettings();
      appState.remove();
      offResponses();
    };
  }, []);
}

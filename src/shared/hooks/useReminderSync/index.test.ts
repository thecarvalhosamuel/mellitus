import { ensurePermission, replaceReminderPlan, replaceRetestReminders } from '@/services/notifications';
import { DEFAULT_SETTINGS } from '@/shared/constants/defaultSettings';
import type { GlucoseReading, GlucoseStatus } from '@/shared/types/reading';
import { useHypoEpisodesStore } from '@/stores/hypoEpisodes';
import { useReadingsStore } from '@/stores/readings';
import { useSettingsStore } from '@/stores/settings';

import { syncReminders, syncRetestReminders } from '.';

jest.mock('expo-router', () => ({ router: {} }));
jest.mock('expo-sqlite', () => ({ openDatabaseAsync: jest.fn() }));
jest.mock('expo-crypto', () => ({ randomUUID: () => 'id' }));
jest.mock('@/services/errorLog', () => ({ logFailure: () => () => undefined, logError: jest.fn() }));
jest.mock('@/shared/hooks/useBackupExport', () => ({}));
jest.mock('@/shared/hooks/useExportFlow', () => ({}));
jest.mock('@/services/notifications', () => ({
  configureNotifications: jest.fn(async () => undefined),
  ensurePermission: jest.fn(async () => true),
  replaceExportReminders: jest.fn(async () => undefined),
  replaceReminderPlan: jest.fn(async () => undefined),
  replaceRetestReminders: jest.fn(async () => undefined),
  replaceStripExpiryReminders: jest.fn(async () => undefined),
}));

const replace = replaceRetestReminders as jest.Mock;

const setLatest = (status: GlucoseStatus, id = 'r1') =>
  useReadingsStore.setState({ recent: [{ id, status, timestamp: new Date().toISOString() } as GlucoseReading] });

const setAlarms = (alarmsEnabled: boolean) =>
  useSettingsStore.setState((s) => ({
    settings: { ...s.settings, reminders: { ...DEFAULT_SETTINGS.reminders, alarmsEnabled } },
  }));

beforeEach(() => {
  replace.mockReset().mockResolvedValue(undefined);
  setAlarms(true);
  useHypoEpisodesStore.setState({ latest: null });
});

describe('syncRetestReminders', () => {
  it('hipo agenda um aviso; hiper agenda dois', async () => {
    setLatest('hypo');
    await syncRetestReminders();
    expect(replace).toHaveBeenLastCalledWith([expect.objectContaining({ id: 'retest-r1-15' })], 'r1');

    setLatest('severe-hyper', 'r2');
    await syncRetestReminders();
    expect(replace.mock.lastCall?.[0]).toHaveLength(2);
  });

  it('nova medição fora do perigo cancela os avisos', async () => {
    setLatest('in-range');
    await syncRetestReminders();
    expect(replace).toHaveBeenLastCalledWith([]);
  });

  it('hipo sem medição mais nova que a leitura também agenda; medir depois cancela', async () => {
    const timestamp = new Date(Date.now() + 1000).toISOString();
    setLatest('in-range');
    useHypoEpisodesStore.setState({ latest: { id: 'h1', timestamp, symptoms: ['tremor'], neededHelp: false, meterLow: false } });
    await syncRetestReminders();
    expect(replace).toHaveBeenLastCalledWith([expect.objectContaining({ id: 'retest-h1-15' })], 'h1');

    useReadingsStore.setState({
      recent: [{ id: 'r2', status: 'in-range', timestamp: new Date(Date.now() + 2000).toISOString() } as GlucoseReading],
    });
    await syncRetestReminders();
    expect(replace).toHaveBeenLastCalledWith([]);
  });

  it('lembretes desligados: não agenda', async () => {
    setAlarms(false);
    setLatest('hypo');
    await syncRetestReminders();
    expect(replace).toHaveBeenLastCalledWith([]);
  });

  it('sem permissão: não chama o sistema', async () => {
    (ensurePermission as jest.Mock).mockResolvedValueOnce(false);
    setLatest('hypo');
    await syncRetestReminders();
    expect(replace).not.toHaveBeenCalled();
  });

  it('execuções seguidas não se sobrepõem, mesmo se uma falhar', async () => {
    const events: string[] = [];
    replace.mockImplementation(async (plan: unknown[]) => {
      events.push(`start ${plan.length}`);
      await new Promise((resolve) => setTimeout(resolve, 5));
      events.push(`end ${plan.length}`);
      if (plan.length) throw new Error('falhou');
    });
    setLatest('hypo');
    const first = syncRetestReminders().catch(() => undefined);
    await new Promise((resolve) => setTimeout(resolve, 1));
    setLatest('in-range');
    await Promise.all([first, syncRetestReminders()]);
    expect(events).toEqual(['start 1', 'end 1', 'start 0', 'end 0']);
  });
});

describe('syncReminders', () => {
  it('desligar logo depois de ligar: a última configuração é a que fica agendada', async () => {
    const events: string[] = [];
    (replaceReminderPlan as jest.Mock).mockImplementation(async (plan: unknown[]) => {
      const label = plan.length ? 'ligado' : 'desligado';
      events.push(`início ${label}`);
      await new Promise((resolve) => setTimeout(resolve, 5));
      events.push(`fim ${label}`);
    });
    useReadingsStore.setState({ recent: [], today: [] });
    useSettingsStore.setState((s) => ({
      settings: { ...s.settings, frequency: { ...DEFAULT_SETTINGS.frequency, cycleStart: '2026-01-01' } },
    }));
    const first = syncReminders();
    while (events.length === 0) await new Promise((resolve) => setTimeout(resolve, 1));
    setAlarms(false);
    await Promise.all([first, syncReminders()]);
    expect(events).toEqual(['início ligado', 'fim ligado', 'início desligado', 'fim desligado']);
  });
});

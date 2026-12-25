import { DEFAULT_SETTINGS } from '@/shared/constants/defaultSettings';
import type { ClinicalPattern } from '@/shared/types/pattern';
import type { FrequencySchedule } from '@/shared/types/schedule';

import {
  describeFrequency,
  describePattern,
  describeProfile,
  describeReminders,
  describeStrips,
  wantsNotifications,
} from '.';

const TODAY = '2026-12-25';
const { reminders, exportReminders } = DEFAULT_SETTINGS;
const silent = { ...reminders, alarmsEnabled: false };
const schedule = (mode: FrequencySchedule['mode'], cycleStart = TODAY): FrequencySchedule => ({ mode, cycleStart });

describe('describeFrequency', () => {
  it('sem ciclo, mostra só o rótulo', () => {
    expect(describeFrequency(schedule('3x'), TODAY)).toBe('3x ao dia');
  });

  it('no alternado, diz o dia do ciclo', () => {
    expect(describeFrequency(schedule('alternating'), TODAY)).toBe('Ciclo Alternado • Hoje é Dia A');
    expect(describeFrequency(schedule('alternating', '2026-12-24'), TODAY)).toBe('Ciclo Alternado • Hoje é Dia B');
  });

  it('nos espaçados, diz quando é a próxima medição', () => {
    expect(describeFrequency(schedule('every-other-day', '2026-12-24'), TODAY)).toMatch(/Próxima medição amanhã$/);
    expect(describeFrequency(schedule('every-72h'), TODAY)).toMatch(/Próxima medição hoje$/);
    expect(describeFrequency(schedule('every-72h', '2026-12-24'), TODAY)).toMatch(/Próxima medição em 2 dias$/);
    expect(describeFrequency(schedule('every-72h', '2026-12-23'), TODAY)).toMatch(/Próxima medição amanhã$/);
  });
});

describe('describeReminders', () => {
  it('lista o que está ligado', () => {
    expect(describeReminders(reminders, exportReminders)).toBe('Medições');
    expect(
      describeReminders(reminders, {
        weeklyXlsx: { ...exportReminders.weeklyXlsx, enabled: true },
        monthlyPdf: { enabled: true },
      }),
    ).toBe('Medições, planilha semanal e laudo mensal');
  });

  it('sem nada ligado', () => {
    expect(describeReminders(silent, exportReminders)).toBe('Desligados');
  });
});

describe('demais linhas', () => {
  it('fitas', () => {
    expect(describeStrips(null)).toMatch(/Cadastre/);
    expect(describeStrips(1)).toBe('1 fita restante');
    expect(describeStrips(26)).toBe('26 fitas restantes');
  });

  it('padrão ativo com a meta de jejum', () => {
    const pattern = { name: 'Meu padrão', fasting: { min: 80, max: 130 } } as ClinicalPattern;
    expect(describePattern(pattern)).toBe('Meu padrão • Jejum 80–130');
    expect(describePattern(null)).toBe('Escolha seu padrão');
  });

  it('perfil mostra a gestação em curso', () => {
    expect(describeProfile({ name: 'Ana' }, TODAY)).toBe('Nome e dados pessoais');
    expect(
      describeProfile(
        { name: 'Ana', sex: 'female', diabetesType: 'gestational', pregnancy: { weeks: { count: 24, informedOn: TODAY } } },
        TODAY,
      ),
    ).toBe('Gestação: 24 semanas');
  });
});

it('wantsNotifications considera medições, relatórios e backup', () => {
  expect(wantsNotifications({})).toBe(false);
  expect(wantsNotifications({ reminders: silent, exportReminders, backup: { monthlyReminder: false } })).toBe(false);
  expect(wantsNotifications({ reminders })).toBe(true);
  expect(wantsNotifications({ reminders: silent, backup: { monthlyReminder: true } })).toBe(true);
});

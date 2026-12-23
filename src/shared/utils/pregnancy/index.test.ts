import type { Profile } from '@/shared/types/settings';

import {
  asksPregnancy,
  describePregnancy,
  getDueDate,
  getInformedWeeks,
  getPregnancyStatus,
  getProfilePregnancy,
  isDueDatePossible,
} from '.';

const today = '2026-12-23';

it('só pergunta com sexo feminino e diabetes gestacional', () => {
  expect(asksPregnancy('female', 'gestational')).toBe(true);
  expect(asksPregnancy('female', 'type-1')).toBe(false);
  expect(asksPregnancy('male', 'gestational')).toBe(false);
  expect(asksPregnancy('other', 'gestational')).toBe(false);
  expect(asksPregnancy(undefined, 'gestational')).toBe(false);
});

it('as semanas avançam a cada 7 dias e param em 42', () => {
  const at = (day: string) => getInformedWeeks({ weeks: { count: 24, informedOn: today } }, day);
  expect(at(today)).toBe(24);
  expect(at('2026-12-29')).toBe(24);
  expect(at('2026-12-30')).toBe(25);
  expect(at('2027-04-28')).toBe(42);
  expect(at('2027-05-05')).toBeUndefined();
  // Relógio do aparelho atrasado não faz as semanas voltarem.
  expect(at('2026-12-01')).toBe(24);
});

it('estima a DPP pelas semanas, e a DPP informada prevalece', () => {
  const weeks = { count: 40, informedOn: today };
  expect(getDueDate({ weeks })).toBe(today);
  expect(getDueDate({ weeks: { count: 24, informedOn: today } })).toBe('2027-04-14');
  expect(getDueDate({ weeks, dueDate: '2027-01-10' })).toBe('2027-01-10');
  expect(getDueDate({})).toBeUndefined();
});

it('aceita DPP de 0 a 42 semanas', () => {
  expect(isDueDatePossible('2027-09-29', today)).toBe(true); // 0 semanas
  expect(isDueDatePossible('2027-09-30', today)).toBe(false);
  expect(isDueDatePossible('2026-12-09', today)).toBe(true); // 42 semanas
  expect(isDueDatePossible('2026-12-08', today)).toBe(false);
});

it('descreve só o que falta', () => {
  expect(describePregnancy({ weeks: { count: 24, informedOn: today } }, today)).toBe('DPP estimada pelas semanas: 14/04/2027.');
  expect(describePregnancy({ dueDate: '2027-04-14' }, today)).toBe('Pela DPP, a gestação está com 24 semanas.');
  expect(describePregnancy({ dueDate: '2027-04-13' }, today)).toBe('Pela DPP, a gestação está com 24 semanas e 1 dia.');
  expect(describePregnancy({ dueDate: '2026-01-01' }, today)).toBeNull();
  expect(describePregnancy({}, today)).toBeNull();
});

it('com DPP estimada, mostra só semanas completas e avança com os dias', () => {
  const pregnancy = { weeks: { count: 24, informedOn: today } };
  const status = { age: '24 semanas', dueDate: '14/04/2027', estimated: true };
  expect(getPregnancyStatus(pregnancy, today)).toEqual(status);
  expect(getPregnancyStatus(pregnancy, '2026-12-29')).toEqual(status);
  expect(getPregnancyStatus(pregnancy, '2026-12-30')).toEqual({ ...status, age: '25 semanas' });
});

it('no Início, só com sexo feminino, diabetes gestacional e gestação em curso', () => {
  const profile: Profile = {
    name: 'Ana',
    sex: 'female',
    diabetesType: 'gestational',
    pregnancy: { dueDate: '2027-04-10', weeks: { count: 20, informedOn: today } },
  };
  // A DPP prevalece sobre as semanas.
  expect(getProfilePregnancy(profile, today)).toEqual({ age: '24 semanas e 4 dias', dueDate: '10/04/2027', estimated: false });
  expect(getProfilePregnancy({ ...profile, diabetesType: 'type-2' }, today)).toBeNull();
  expect(getProfilePregnancy({ ...profile, sex: undefined }, today)).toBeNull();
  expect(getProfilePregnancy({ ...profile, pregnancy: undefined }, today)).toBeNull();
  expect(getProfilePregnancy(undefined, today)).toBeNull();
  expect(getProfilePregnancy(profile, '2027-04-24')?.age).toBe('42 semanas');
  expect(getProfilePregnancy(profile, '2027-04-25')).toBeNull();
});

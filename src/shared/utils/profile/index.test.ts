import type { Profile } from '@/shared/types/settings';

import { applyProfileDraft, changeProfileDraft, toProfileDraft, validateProfileDraft } from '.';

const today = '2026-12-23';
const empty = toProfileDraft(undefined, today);
const gestational: Profile = { name: 'Ana', diabetesType: 'gestational' };
const saved: Profile = {
  ...gestational,
  birthDate: '1995-03-02',
  sex: 'female',
  pregnancy: { weeks: { count: 24, informedOn: '2026-12-10' } },
};

it('tudo em branco é válido e não grava nada além do nome e do tipo', () => {
  expect(validateProfileDraft(empty, empty, today)).toEqual({});
  expect(applyProfileDraft(gestational, empty, undefined, today)).toEqual(gestational);
});

it('valida o nascimento', () => {
  const error = (birthDate: string) => validateProfileDraft({ ...empty, birthDate }, empty, today).birthDate;
  expect(error('23/12/2026')).toBeUndefined();
  expect(error('24/12/2026')).toContain('ano de nascimento');
  expect(error('01/01/1890')).toContain('ano de nascimento');
  expect(error('31/02/1990')).toContain('não existe');
  expect(error('31/02')).toContain('Complete');
});

it('valida semanas e DPP', () => {
  const errors = (changes: object) => validateProfileDraft({ ...empty, ...changes }, empty, today);
  expect(errors({ weeks: 42 }).weeks).toBeUndefined();
  expect(errors({ weeks: 43 }).weeks).toContain('0 a 42');
  expect(errors({ dueDate: '14/04/2027' }).dueDate).toBeUndefined();
  expect(errors({ dueDate: '14/04/2026' }).dueDate).toContain('não combina');
});

it('DPP já gravada que passou não impede salvar o resto', () => {
  const old = toProfileDraft({ ...gestational, pregnancy: { dueDate: '2026-01-10' } }, today);
  expect(validateProfileDraft(old, old, today).dueDate).toBeUndefined();
});

it('guarda as semanas com o dia em que foram informadas', () => {
  const draft = { ...empty, sex: 'female' as const, weeks: 0, dueDate: '' };
  expect(applyProfileDraft(gestational, draft, undefined, today).pregnancy).toEqual({
    weeks: { count: 0, informedOn: today },
  });
});

it('mudar outro dado não reinicia a contagem das semanas', () => {
  const draft = toProfileDraft(saved, today);
  expect(draft).toEqual({ birthDate: '02/03/1995', sex: 'female', weeks: 25, dueDate: '' });
  expect(applyProfileDraft(saved, draft, saved.pregnancy, today)).toEqual(saved);
  expect(applyProfileDraft(saved, { ...draft, dueDate: '10/04/2027' }, saved.pregnancy, today).pregnancy).toEqual({
    dueDate: '2027-04-10',
    weeks: { count: 24, informedOn: '2026-12-10' },
  });
});

it('apagar os campos ou deixar de cumprir as condições remove a gestação', () => {
  const draft = toProfileDraft(saved, today);
  const apply = (changes: object, profile = saved) =>
    applyProfileDraft(profile, { ...draft, ...changes }, saved.pregnancy, today);
  expect(apply({ weeks: undefined })).not.toHaveProperty('pregnancy');
  expect(apply({ sex: 'other' })).not.toHaveProperty('pregnancy');
  expect(apply({}, { ...saved, diabetesType: 'type-2' })).not.toHaveProperty('pregnancy');
  expect(apply({ sex: undefined, birthDate: '' })).toEqual(gestational);
});

it('põe as barras nas datas e mantém o sexo desmarcado', () => {
  expect(changeProfileDraft({ birthDate: '02031995' })).toEqual({ birthDate: '02/03/1995' });
  expect(changeProfileDraft({ sex: undefined })).toHaveProperty('sex', undefined);
});

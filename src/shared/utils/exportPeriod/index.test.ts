import { changeExportDay, getDaysExportPeriod, getMonthDays, getOldestExportDay, monthPeriod } from '.';

const today = '2026-12-25';

describe('período da exportação', () => {
  it('mês encerrado vai até o último dia; mês em andamento, até hoje', () => {
    expect(getMonthDays({ year: 2024, month: 2 }, today)).toEqual({ from: '2024-02-01', to: '2024-02-29' });
    expect(getMonthDays({ year: 2026, month: 12 }, today)).toEqual({ from: '2026-12-01', to: today });
  });

  it('datas que se cruzam: a outra acompanha a que foi escolhida', () => {
    const days = { from: '2026-12-01', to: '2026-12-25' };
    expect(changeExportDay(days, 'from', '2026-03-10')).toEqual({ from: '2026-03-10', to: '2026-12-25' });
    expect(changeExportDay(days, 'to', '2026-03-10')).toEqual({ from: '2026-03-10', to: '2026-03-10' });
    expect(changeExportDay({ from: '2026-03-01', to: '2026-03-10' }, 'from', '2026-05-02')).toEqual({
      from: '2026-05-02',
      to: '2026-05-02',
    });
  });

  it('o calendário volta até o primeiro mês com registros', () => {
    expect(getOldestExportDay(['2026-12', '2025-08', '2026-01'], { year: 2026, month: 12 })).toBe('2025-08-01');
    expect(getOldestExportDay([], { year: 2026, month: 12 })).toBe('2026-12-01');
  });

  it('inclui o último dia inteiro e mostra as datas no rótulo e no arquivo', () => {
    expect(getDaysExportPeriod({ from: '2025-11-10', to: '2026-02-05' }, today)).toEqual({
      range: { kind: 'rolling', from: new Date(2025, 10, 10), to: new Date(2026, 1, 6) },
      label: '10 Nov 2025 a 5 Fev 2026',
      fileKey: '2025-11-10_2026-02-05',
    });
  });

  it('datas que formam um mês inteiro saem como mês', () => {
    expect(getDaysExportPeriod({ from: '2026-10-01', to: '2026-10-31' }, today)).toEqual(monthPeriod({ year: 2026, month: 10 }));
    expect(getDaysExportPeriod({ from: '2026-12-01', to: today }, today)).toEqual(monthPeriod({ year: 2026, month: 12 }));
  });
});

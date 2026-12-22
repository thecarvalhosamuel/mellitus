import { getMonthLimits, getMonthWeeks, monthOfDateKey, shiftMonth } from '.';

describe('calendário', () => {
  it('monta as semanas do mês a partir do domingo', () => {
    const weeks = getMonthWeeks({ year: 2026, month: 12 }); // 01/12/2026 = terça-feira
    expect(weeks).toHaveLength(6);
    expect(weeks[0]).toEqual([null, null, '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05']);
    expect(weeks.flat().filter(Boolean)).toHaveLength(31);
  });

  it('considera ano bissexto', () => {
    expect(getMonthWeeks({ year: 2028, month: 2 }).flat().filter(Boolean)).toHaveLength(29);
    expect(getMonthWeeks({ year: 2027, month: 2 }).flat().filter(Boolean)).toHaveLength(28);
  });

  it('troca de mês virando o ano', () => {
    expect(shiftMonth({ year: 2026, month: 12 }, 1)).toEqual({ year: 2027, month: 1 });
    expect(shiftMonth({ year: 2027, month: 1 }, -1)).toEqual({ year: 2026, month: 12 });
  });

  it('só navega até os meses com dias permitidos', () => {
    const [min, max] = ['2026-11-21', '2026-12-21'];
    expect(getMonthLimits(monthOfDateKey(max), min, max)).toEqual({ canGoBack: true, canGoForward: false });
    expect(getMonthLimits(monthOfDateKey(min), min, max)).toEqual({ canGoBack: false, canGoForward: true });
    expect(getMonthLimits({ year: 2026, month: 12 }, '2026-12-01', '2026-12-31')).toEqual({
      canGoBack: false,
      canGoForward: false,
    });
  });
});

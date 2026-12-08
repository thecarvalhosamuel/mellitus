import {
  combineDateAndTime,
  getDateStepLimits,
  MAX_BACKDATE_DAYS,
  stepDateKey,
  toTimeString,
  validateReadingMoment,
} from '.';

const now = new Date(2026, 10, 25, 14, 30); // 25/11/2026 14:30 local

describe('data e hora do registro', () => {
  it('combina dia e horário em um instante local', () => {
    const when = combineDateAndTime('2026-11-24', '07:05');
    expect([when.getFullYear(), when.getMonth(), when.getDate(), when.getHours(), when.getMinutes()]).toEqual([
      2026, 10, 24, 7, 5,
    ]);
    expect(toTimeString(when)).toBe('07:05');
  });

  it('não aceita horário no futuro', () => {
    expect(validateReadingMoment('2026-11-25', '14:30', now)).toBeUndefined();
    expect(validateReadingMoment('2026-11-25', '15:00', now)).toBeDefined();
    expect(validateReadingMoment('2026-11-26', '06:00', now)).toBeDefined();
  });

  it('aceita dias anteriores até o limite', () => {
    expect(validateReadingMoment('2026-11-24', '23:59', now)).toBeUndefined();
    expect(validateReadingMoment('2026-10-26', '08:00', now)).toBeUndefined(); // 30 dias
    expect(validateReadingMoment('2026-10-25', '08:00', now)).toBeDefined(); // 31 dias
  });

  it('o seletor de dia não passa de hoje nem do limite', () => {
    expect(getDateStepLimits('2026-11-25', now)).toEqual({ canGoBack: true, canGoForward: false });
    expect(stepDateKey('2026-11-25', 1, now)).toBe('2026-11-25');
    expect(stepDateKey('2026-11-25', -1, now)).toBe('2026-11-24');
    const oldest = '2026-10-26';
    expect(MAX_BACKDATE_DAYS).toBe(30);
    expect(getDateStepLimits(oldest, now)).toEqual({ canGoBack: false, canGoForward: true });
    expect(stepDateKey(oldest, -1, now)).toBe(oldest);
  });

  it('na edição, uma leitura mais antiga que o limite mantém o próprio dia', () => {
    const original = '2026-09-10';
    expect(validateReadingMoment(original, '08:00', now, original)).toBeUndefined();
    expect(validateReadingMoment('2026-09-09', '08:00', now, original)).toBeDefined();
    expect(getDateStepLimits(original, now, original)).toEqual({ canGoBack: false, canGoForward: true });
    expect(stepDateKey(original, -1, now, original)).toBe(original);
    expect(stepDateKey(original, 1, now, original)).toBe('2026-09-11');
  });
});

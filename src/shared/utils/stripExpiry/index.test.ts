import { buildExpiryReminders, formatExpiryInput, getExpiryNotices, parseExpiry, validateExpiry } from '.';

const TODAY = '2026-12-22';

describe('campo de validade', () => {
  it('põe as barras ao digitar e aceita apagar', () => {
    expect(['0', '08', '082', '08/2027', '08/20271', '15082027'].map(formatExpiryInput)).toEqual([
      '0', '08', '08/2', '08/2027', '08/20/271', '15/08/2027',
    ]);
    expect(formatExpiryInput('08/')).toBe('08');
  });

  it('mês e ano valem até o último dia do mês', () => {
    expect(['02/2028', '02/2027', '15/08/2027'].map(parseExpiry)).toEqual(['2028-02-29', '2027-02-28', '2027-08-15']);
  });

  it('recusa datas que não existem', () => {
    for (const text of ['13/2027', '31/02/2027', '00/08/2027', '08/27', '08/1999', '']) expect(parseExpiry(text)).toBeNull();
  });

  it('é opcional e não pode ser antes da caixa', () => {
    expect(validateExpiry('', TODAY)).toBeUndefined();
    expect(validateExpiry('12/2026', TODAY)).toBeUndefined();
    expect(validateExpiry('11/2026', TODAY)).toContain('anterior');
    expect(validateExpiry('08/2', TODAY)).toContain('08/2027');
  });
});

describe('getExpiryNotices', () => {
  const base = { lots: [], expired: [], wasted: [], todayKey: TODAY };

  it('longe do vencimento e sem sobra, não avisa', () => {
    expect(getExpiryNotices({ ...base, lots: [{ quantity: 30, expiresOn: '2027-08-31' }, { quantity: 5 }] })).toEqual([]);
  });

  it('perto de vencer, mas usadas a tempo: só informa', () => {
    expect(getExpiryNotices({ ...base, lots: [{ quantity: 30, expiresOn: '2027-01-03' }] })).toMatchObject([
      { attention: false, title: '30 fitas vencem em 12 dias', detail: 'No seu ritmo, devem ser usadas antes disso.' },
    ]);
  });

  it('avisa a sobra mesmo com prazo longo e soma caixas de mesma validade', () => {
    const lots = [{ quantity: 50, expiresOn: '2027-03-31' }, { quantity: 50, expiresOn: '2027-03-31' }];
    expect(getExpiryNotices({ ...base, lots, wasted: [{ quantity: 8, expiresOn: '2027-03-31' }] })).toMatchObject([
      {
        attention: true,
        title: '100 fitas vencem em 31/03/2027',
        detail: 'No seu ritmo, cerca de 8 fitas devem vencer antes do uso. Use estas primeiro.',
      },
    ]);
  });

  it('sem dados de ritmo, não promete nada', () => {
    expect(getExpiryNotices({ ...base, wasted: null, lots: [{ quantity: 1, expiresOn: TODAY }] })).toMatchObject([
      { title: '1 fita vence hoje', detail: '' },
    ]);
  });

  it('vencidas aparecem por 30 dias', () => {
    const expired = [{ quantity: 6, expiresOn: '2026-12-20' }, { quantity: 9, expiresOn: '2026-11-01' }];
    expect(getExpiryNotices({ ...base, expired }).map((n) => n.title)).toEqual(['6 fitas venceram em 20/12/2026']);
  });
});

it('lembra 15 dias antes, uma vez por validade, se o dia ainda não passou', () => {
  const lots = [
    { quantity: 5, expiresOn: '2027-01-01' },
    { quantity: 5, expiresOn: '2027-01-31' },
    { quantity: 9, expiresOn: '2027-01-31' },
    { quantity: 9 },
  ];
  expect(buildExpiryReminders(lots, new Date(2026, 11, 22, 10))).toMatchObject([
    { id: 'strip-expiry-2027-01-31', date: new Date(2027, 0, 16, 9, 0) },
  ]);
});

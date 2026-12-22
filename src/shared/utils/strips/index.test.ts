import type { StripEntry, StripEntryKind, StripUsage } from '@/shared/types/strips';

import { formatStripCount, getStripLevel, getStripStock, validateStripQuantity } from '.';

const entry = (kind: StripEntryKind, quantity: number, dateKey: string): StripEntry => ({
  id: `${kind}-${dateKey}`,
  kind,
  quantity,
  dateKey,
  createdAt: `${dateKey}T10:00:00.000Z`,
});

const getStripBalance = (entries: StripEntry[], usage: StripUsage[]) =>
  getStripStock(entries, usage, '2024-10-24')?.balance ?? null;

describe('getStripStock', () => {
  it('sem caixa cadastrada não há saldo, mesmo com perdas', () => {
    expect(getStripBalance([], [])).toBeNull();
    expect(getStripBalance([entry('lost', 1, '2024-10-01')], [])).toBeNull();
  });

  it('soma caixas e desconta medições, perdas e erros', () => {
    const entries = [
      entry('pack', 30, '2024-10-01'),
      entry('pack', 50, '2024-10-10'),
      entry('lost', 2, '2024-10-03'),
      entry('error', 1, '2024-10-04'),
    ];
    expect(getStripBalance(entries, [{ dateKey: '2024-10-01', total: 3 }, { dateKey: '2024-10-02', total: 1 }])).toBe(73);
  });

  it('ignora o que aconteceu antes da primeira caixa', () => {
    const entries = [entry('lost', 5, '2024-09-30'), entry('pack', 30, '2024-10-01')];
    expect(getStripBalance(entries, [{ dateKey: '2024-09-29', total: 4 }])).toBe(30);
  });

  it('não fica negativo nem cobra a diferença da próxima caixa', () => {
    const usage = [{ dateKey: '2024-10-02', total: 5 }];
    expect(getStripBalance([entry('pack', 3, '2024-10-01')], usage)).toBe(0);
    expect(getStripBalance([entry('pack', 30, '2024-10-05'), entry('pack', 3, '2024-10-01')], usage)).toBe(30);
  });
});

describe('getStripStock com validade', () => {
  const soon = { ...entry('pack', 10, '2024-10-01'), expiresOn: '2024-10-20' };
  const open = entry('pack', 30, '2024-10-01');
  const usage = [{ dateKey: '2024-10-20', total: 4 }];

  it('usa primeiro a caixa que vence antes, até o último dia', () => {
    expect(getStripStock([open, soon], usage, '2024-10-20')).toEqual({
      balance: 36,
      lots: [{ quantity: 6, expiresOn: '2024-10-20' }, { quantity: 30 }],
      expired: [],
    });
  });

  it('no dia seguinte, o que sobrou sai do saldo', () => {
    expect(getStripStock([open, soon], usage, '2024-10-21')).toEqual({
      balance: 30,
      lots: [{ quantity: 30 }],
      expired: [{ quantity: 6, expiresOn: '2024-10-20' }],
    });
  });

  it('medição depois do vencimento gasta da caixa válida', () => {
    const later = [{ dateKey: '2024-10-22', total: 2 }];
    expect(getStripStock([open, soon], later, '2024-10-24')).toMatchObject({ balance: 28, expired: [{ quantity: 10 }] });
  });
});

it('avisa com 10 fitas ou menos', () => {
  expect([11, 10, 1, 0].map(getStripLevel)).toEqual(['ok', 'low', 'low', 'empty']);
});

it('valida a quantidade', () => {
  expect(validateStripQuantity(30)).toBeUndefined();
  for (const invalid of [undefined, 0, 1000, 1.5]) expect(validateStripQuantity(invalid)).toBeDefined();
});

it('concorda o plural', () => {
  expect([0, 1, 2].map(formatStripCount)).toEqual(['0 fitas', '1 fita', '2 fitas']);
});

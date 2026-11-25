import { normalizeSkipNote, SKIP_NOTE_MAX, validateSkipNote } from '.';

describe('nota de medição pulada', () => {
  it('é obrigatória: vazia ou só espaços não vale', () => {
    expect(validateSkipNote('')).toBeDefined();
    expect(validateSkipNote('   ')).toBeDefined();
  });

  it('pede algumas letras, sem contar os espaços das pontas', () => {
    expect(validateSkipNote(' ok ')).toBeDefined();
    expect(validateSkipNote('  sem fita  ')).toBeUndefined();
    expect(normalizeSkipNote('  sem fita  ')).toBe('sem fita');
  });

  it('tem limite de tamanho', () => {
    expect(validateSkipNote('a'.repeat(SKIP_NOTE_MAX))).toBeUndefined();
    expect(validateSkipNote('a'.repeat(SKIP_NOTE_MAX + 1))).toBeDefined();
  });
});

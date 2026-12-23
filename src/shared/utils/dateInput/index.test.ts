import { formatDateInput, isPartialDate, parseDateInput } from '.';

it('põe as barras enquanto digita e ignora o que passa', () => {
  expect(['', '1', '15', '150', '1508', '15081', '15081990', '150819901'].map(formatDateInput)).toEqual([
    '', '1', '15', '15/0', '15/08', '15/08/1', '15/08/1990', '15/08/1990',
  ]);
  // Apagar logo depois da barra não trava o campo.
  expect(formatDateInput('15/')).toBe('15');
});

it('só aceita datas que existem', () => {
  expect(parseDateInput('15/08/1990')).toBe('1990-08-15');
  expect(parseDateInput('29/02/2024')).toBe('2024-02-29');
  expect(['', '15/08', '29/02/2023', '31/04/1990', '00/01/1990', '10/13/1990', '10/10/0090'].map(parseDateInput)).toEqual(
    Array(7).fill(null),
  );
});

it('distingue data incompleta de vazia e de completa', () => {
  expect(['', '15/08', '15/08/1990'].map(isPartialDate)).toEqual([false, true, false]);
});

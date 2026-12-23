// Data digitada como DD/MM/AAAA (nascimento, DPP).

const digitsOf = (text: string) => text.replace(/\D/g, '').slice(0, 8);

/** Põe as barras enquanto a pessoa digita: "1508" → "15/08"; "15081990" → "15/08/1990". */
export function formatDateInput(text: string): string {
  const digits = digitsOf(text);
  return [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)].filter(Boolean).join('/');
}

/** Começou a digitar e ainda falta parte da data. */
export function isPartialDate(text: string): boolean {
  const { length } = digitsOf(text);
  return length > 0 && length < 8;
}

/** "15/08/1990" → "1990-08-15"; `null` se está incompleta ou não existe no calendário. */
export function parseDateInput(text: string): string | null {
  const digits = digitsOf(text);
  if (digits.length !== 8) return null;
  const [day, month, year] = [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)];
  if (Number(year) < 1000 || Number(month) < 1 || Number(month) > 12) return null;
  const lastDay = new Date(Number(year), Number(month), 0).getDate();
  return Number(day) >= 1 && Number(day) <= lastDay ? `${year}-${month}-${day}` : null;
}

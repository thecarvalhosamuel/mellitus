/** Nota mínima para pular uma medição: algumas letras, não só um ponto ou espaço. */
export const SKIP_NOTE_MIN = 3;
export const SKIP_NOTE_MAX = 200;

/** Nota sem espaços sobrando nas pontas. */
export const normalizeSkipNote = (note: string): string => note.trim();

/** Mensagem de erro da nota de "pular medição", ou `undefined` se ela serve. */
export function validateSkipNote(note: string): string | undefined {
  const text = normalizeSkipNote(note);
  if (text.length === 0) return 'Conte em poucas palavras por que vai pular esta medição.';
  if (text.length < SKIP_NOTE_MIN) return `Escreva pelo menos ${SKIP_NOTE_MIN} letras.`;
  if (text.length > SKIP_NOTE_MAX) return `Use até ${SKIP_NOTE_MAX} caracteres.`;
  return undefined;
}

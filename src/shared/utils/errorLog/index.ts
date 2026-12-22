import type { DeviceInfo, ErrorLogEntry } from '@/shared/types/errorLog';

// Regras do log de erros local (DESIGN.md §13.8): só detalhes técnicos, tamanho limitado.

export const MAX_ENTRIES = 100;
const MAX_MESSAGE = 500;
const MAX_STACK = 2000;

/** Tira endereços de arquivos (podem ter o nome de um laudo) e e-mails. Mantém o bundle, que localiza a falha no código. */
export function sanitize(text: string): string {
  return text
    .replace(/(?:file|content):\/\/(?!\S*bundle)[^\s'")]+/g, '[arquivo]')
    .replace(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, '[e-mail]');
}

export function createEntry(scope: string, error: unknown, now: Date): ErrorLogEntry {
  const failure = error instanceof Error ? error : new Error(String(error));
  return {
    at: now.toISOString(),
    scope,
    name: failure.name,
    message: sanitize(failure.message).slice(0, MAX_MESSAGE),
    // Sem Error original, a pilha apontaria para este arquivo.
    stack: error instanceof Error && error.stack ? sanitize(error.stack).slice(0, MAX_STACK) : undefined,
    count: 1,
  };
}

/** Acrescenta no fim, juntando repetições seguidas e descartando os mais antigos. */
export function appendEntry(entries: ErrorLogEntry[], entry: ErrorLogEntry): ErrorLogEntry[] {
  const last = entries.at(-1);
  if (last && last.scope === entry.scope && last.name === entry.name && last.message === entry.message) {
    return [...entries.slice(0, -1), { ...entry, count: last.count + 1 }];
  }
  return [...entries, entry].slice(-MAX_ENTRIES);
}

/** Conteúdo do arquivo de log. Arquivo corrompido vale como log vazio. */
export function parseEntries(content: string): ErrorLogEntry[] {
  try {
    const parsed: unknown = JSON.parse(content);
    return Array.isArray(parsed) ? (parsed as ErrorLogEntry[]) : [];
  } catch {
    return [];
  }
}

/** Texto do arquivo enviado ao suporte, do erro mais recente para o mais antigo. */
export function formatReport(entries: ErrorLogEntry[], device: DeviceInfo, now: Date): string {
  const header = [
    'Mellitus: relatório de erros',
    `Gerado em: ${now.toISOString()}`,
    `Versão do app: ${device.appVersion}`,
    `Sistema: ${device.system}`,
    `Aparelho: ${device.model}`,
    `Erros: ${entries.length}`,
  ].join('\n');
  const blocks = [...entries].reverse().map((entry) => {
    const times = entry.count > 1 ? ` (${entry.count}x)` : '';
    const lines = [`[${entry.at}] ${entry.scope}${times}`, `${entry.name}: ${entry.message}`];
    if (entry.stack) lines.push(entry.stack);
    return lines.join('\n');
  });
  return `${[header, ...blocks].join('\n\n---\n\n')}\n`;
}

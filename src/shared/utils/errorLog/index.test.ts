import { MAX_ENTRIES, appendEntry, createEntry, formatReport, parseEntries, sanitize } from './index';

const now = new Date('2026-12-22T10:00:00.000Z');
const entry = (message: string) => createEntry('readings.save', new Error(message), now);

describe('errorLog', () => {
  it('remove endereços de arquivos e e-mails, e mantém o bundle', () => {
    expect(sanitize("Falha em 'content://docs/Laudo%20Ana.pdf' de ana@mail.com.br")).toBe("Falha em '[arquivo]' de [e-mail]");
    expect(sanitize('at f (file:///app/main.jsbundle:1:20)')).toBe('at f (file:///app/main.jsbundle:1:20)');
  });

  it('limpa também a pilha, que repete a mensagem', () => {
    expect(entry('file:///docs/laudo.pdf').stack).not.toContain('laudo.pdf');
  });

  it('aceita o que não é Error', () => {
    expect(createEntry('x', 'texto', now)).toMatchObject({ name: 'Error', message: 'texto', stack: undefined });
  });

  it('junta repetições seguidas', () => {
    const entries = [entry('a'), entry('a'), entry('b')].reduce(appendEntry, [] as ReturnType<typeof entry>[]);
    expect(entries.map((e) => [e.message, e.count])).toEqual([['a', 2], ['b', 1]]);
  });

  it('descarta os mais antigos acima do limite', () => {
    let entries: ReturnType<typeof entry>[] = [];
    for (let i = 0; i <= MAX_ENTRIES; i++) entries = appendEntry(entries, entry(`e${i}`));
    expect(entries).toHaveLength(MAX_ENTRIES);
    expect(entries[0].message).toBe('e1');
  });

  it('trata arquivo corrompido como log vazio', () => {
    expect(parseEntries('{quebrado')).toEqual([]);
    expect(parseEntries('{}')).toEqual([]);
    expect(parseEntries(JSON.stringify([entry('a')]))).toHaveLength(1);
  });

  it('gera o relatório do mais recente para o mais antigo', () => {
    const report = formatReport([entry('antigo'), entry('novo')], { appVersion: '1.0.0', system: 'Android 16', model: 'Pixel' }, now);
    expect(report).toContain('Versão do app: 1.0.0');
    expect(report.indexOf('Error: novo')).toBeLessThan(report.indexOf('Error: antigo'));
  });
});

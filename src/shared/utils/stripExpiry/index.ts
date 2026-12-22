import { STRIP_EXPIRY_NOTICE_DAYS, STRIP_EXPIRY_REMINDER } from '@/shared/constants/strips';
import type { StripExpiryNotice, StripExpiryReminder, StripLot } from '@/shared/types/strips';
import { addDays, daysBetween } from '@/shared/utils/date';
import { formatDateKey } from '@/shared/utils/format';
import { combineDateAndTime } from '@/shared/utils/readingTime';
import { formatDaysLeft } from '@/shared/utils/stripForecast';
import { formatStripCount } from '@/shared/utils/strips';

// Validade das fitas (DESIGN.md §6.1). A caixa traz mês/ano ou o dia completo.

const pad = (n: number) => String(n).padStart(2, '0');
const digitsOf = (text: string) => text.replace(/\D/g, '').slice(0, 8);

/** Põe as barras enquanto a pessoa digita: "082027" → "08/2027"; "15082027" → "15/08/2027". */
export function formatExpiryInput(text: string): string {
  const digits = digitsOf(text);
  if (digits.length <= 2) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

/** Último dia de uso ("YYYY-MM-DD"); só mês/ano vale até o fim do mês. `null` se a data não existe. */
export function parseExpiry(text: string): string | null {
  const digits = digitsOf(text);
  if (digits.length !== 6 && digits.length !== 8) return null;
  const year = Number(digits.slice(-4));
  const month = Number(digits.slice(-6, -4));
  if (year < 2000 || year > 2099 || month < 1 || month > 12) return null;
  const lastDay = new Date(year, month, 0).getDate();
  const day = digits.length === 8 ? Number(digits.slice(0, 2)) : lastDay;
  return day >= 1 && day <= lastDay ? `${year}-${pad(month)}-${pad(day)}` : null;
}

/** Mensagem de erro do campo (opcional), ou `undefined` se ele serve. */
export function validateExpiry(text: string, packDateKey: string): string | undefined {
  if (text === '') return undefined;
  const expiresOn = parseExpiry(text);
  if (expiresOn === null) return 'Use mês e ano (08/2027) ou a data completa (15/08/2027).';
  return expiresOn < packDateKey ? 'A validade é anterior à data das fitas. Confira o que está na caixa.' : undefined;
}

/** Junta caixas com a mesma validade, da mais próxima à mais distante. */
function groupByExpiry(lots: StripLot[]): { expiresOn: string; quantity: number }[] {
  const groups = new Map<string, number>();
  for (const { expiresOn, quantity } of lots) {
    if (expiresOn && quantity > 0) groups.set(expiresOn, (groups.get(expiresOn) ?? 0) + quantity);
  }
  return [...groups].map(([expiresOn, quantity]) => ({ expiresOn, quantity })).sort((a, b) => a.expiresOn.localeCompare(b.expiresOn));
}

type NoticeInput = {
  lots: StripLot[];
  expired: StripLot[];
  /** Fitas que devem vencer antes do uso; `null` sem dados para estimar. */
  wasted: StripLot[] | null;
  todayKey: string;
};

/** Avisos do card: vencidas há pouco, perto de vencer ou que não devem ser usadas a tempo. */
export function getExpiryNotices({ lots, expired, wasted, todayKey }: NoticeInput): StripExpiryNotice[] {
  const past = groupByExpiry(expired)
    .filter(({ expiresOn }) => daysBetween(expiresOn, todayKey) <= STRIP_EXPIRY_NOTICE_DAYS)
    .map(({ expiresOn, quantity }) => ({
      id: `expired-${expiresOn}`,
      attention: true,
      title: `${formatStripCount(quantity)} ${quantity === 1 ? 'venceu' : 'venceram'} em ${formatDateKey(expiresOn)}`,
      detail: 'Já saíram do saldo. Evite usar fitas vencidas: o resultado pode não ser confiável.',
    }));

  const wastedOn = new Map(groupByExpiry(wasted ?? []).map((g) => [g.expiresOn, g.quantity]));
  const upcoming = groupByExpiry(lots).flatMap(({ expiresOn, quantity }) => {
    const days = daysBetween(todayKey, expiresOn);
    const unused = wastedOn.get(expiresOn) ?? 0;
    if (days > STRIP_EXPIRY_NOTICE_DAYS && unused === 0) return [];
    const when = days <= STRIP_EXPIRY_NOTICE_DAYS ? formatDaysLeft(days) : `em ${formatDateKey(expiresOn)}`;
    const pace =
      unused > 0
        ? `No seu ritmo, cerca de ${formatStripCount(unused)} ${unused === 1 ? 'deve' : 'devem'} vencer antes do uso.`
        : wasted
          ? 'No seu ritmo, devem ser usadas antes disso.'
          : '';
    const order = lots.length > 1 ? 'Use estas primeiro.' : '';
    return {
      id: `expiring-${expiresOn}`,
      attention: unused > 0,
      title: `${formatStripCount(quantity)} ${quantity === 1 ? 'vence' : 'vencem'} ${when}`,
      detail: [pace, order].filter(Boolean).join(' '),
    };
  });
  return [...past, ...upcoming];
}

/** Um lembrete por validade, dias antes de vencer. Se o prazo já passou, o card avisa. */
export function buildExpiryReminders(lots: StripLot[], now: Date): StripExpiryReminder[] {
  return groupByExpiry(lots)
    .map(({ expiresOn }) => ({
      id: `strip-expiry-${expiresOn}`,
      date: combineDateAndTime(addDays(expiresOn, -STRIP_EXPIRY_REMINDER.daysBefore), STRIP_EXPIRY_REMINDER.time),
      title: 'Validade das fitas',
      body: `Uma caixa de fitas vence em ${formatDateKey(expiresOn)}. Que tal usar essas primeiro?`,
    }))
    .filter(({ date }) => date > now);
}

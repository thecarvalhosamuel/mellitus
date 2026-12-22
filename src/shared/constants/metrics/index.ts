import type { MetricsPeriod } from '@/shared/types/metrics';

/** Com menos medições que isso, médias e porcentagens dizem pouco e não são mostradas. */
export const MIN_SAMPLE = 3;

export const FEW_READINGS = 'poucas medições';

export const METRICS_PERIODS: { value: MetricsPeriod; label: string }[] = [
  { value: 'last-7', label: '7 dias' },
  { value: 'last-14', label: '14 dias' },
  { value: 'last-30', label: '30 dias' },
  { value: 'last-90', label: '90 dias' },
  { value: 'current-month', label: 'Este mês' },
];

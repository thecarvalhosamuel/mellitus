import type { MomentMetric } from '@/shared/types/metrics';
import { METRICS_NOTES } from '@/shared/utils/metrics/format';

import { MetricCard } from '../metricCard';
import { MomentMetricRow } from './components/momentMetricRow';

type MomentsCardProps = { moments: MomentMetric[] };

/** Cada momento do dia, começando pelos que mais saem da meta. */
export function MomentsCard({ moments }: MomentsCardProps) {
  return (
    <MetricCard
      title="Por momento do dia"
      description="Valores em mg/dL. Primeiro, os que mais saem da meta."
      note={METRICS_NOTES.sample}>
      {moments.map((moment) => (
        <MomentMetricRow key={moment.context} moment={moment} />
      ))}
    </MetricCard>
  );
}

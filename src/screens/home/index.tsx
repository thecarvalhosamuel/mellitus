import { router } from 'expo-router';
import { useState } from 'react';

import { SkipMomentSheet } from '@/components/glucose/skipMomentSheet';
import { StripEntrySheet } from '@/components/glucose/stripEntrySheet';
import { ScreenContainer } from '@/components/layout/screenContainer';
import { SectionGroup } from '@/components/layout/sectionGroup';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/emptyState';
import { useStripEntry } from '@/shared/hooks/useStripEntry';
import { useStripForecast } from '@/shared/hooks/useStripForecast';

import { CycleScheduleCard } from './components/cycleScheduleCard';
import { GlucoseCurveSection } from './components/glucoseCurveSection';
import { GreetingHeader } from './components/greetingHeader';
import { LastReadingCard } from './components/lastReadingCard';
import { NewReadingButton } from './components/newReadingButton';
import { RecentReadingsSection } from './components/recentReadingsSection';
import { StripsSummary } from './components/stripsSummary';
import { useHomeData } from './useHomeData';
import { useSkipMoment } from './useSkipMoment';

/** Rolou além disso: o CTA recolhe para o botão redondo. */
const SCROLL_COLLAPSE_THRESHOLD = 24;

export function HomeScreen() {
  const home = useHomeData();
  const skip = useSkipMoment();
  const strips = useStripEntry();
  const stripForecast = useStripForecast();
  const [scrolled, setScrolled] = useState(false);

  return (
    <ScreenContainer
      bottomInset={64}
      onScroll={(e) => setScrolled(e.nativeEvent.contentOffset.y > SCROLL_COLLAPSE_THRESHOLD)}
      floating={<NewReadingButton collapsed={scrolled} onPress={() => router.push('/newReading')} />}>
      <SectionGroup>
        <GreetingHeader
          name={home.profileName}
          todayKey={home.todayKey}
          pregnancy={home.pregnancy}
          patternName={home.patternName}
        />
        {home.lastReading ? (
          <LastReadingCard reading={home.lastReading} alerts={home.lastAlerts} monthStats={home.monthStats} />
        ) : (
          <EmptyState
            icon="water-drop"
            title="Nenhuma medição ainda"
            description="Registre sua primeira glicemia para acompanhar sua rotina por aqui."
          />
        )}
        <StripsSummary balance={home.stripBalance} {...stripForecast} onAddPack={strips.openPack} />
      </SectionGroup>
      {home.cycle && (
        <SectionGroup title="Monitoramento" description="As medições programadas para hoje.">
          <CycleScheduleCard {...home.cycle} onSkip={skip.open} onUndoSkip={skip.undo} />
        </SectionGroup>
      )}
      {home.lastReading && (
        <SectionGroup title="Evolução" description="Como sua glicemia vem se comportando.">
          <GlucoseCurveSection
            period={home.curve.period}
            periodOptions={home.curve.periodOptions}
            onChangePeriod={home.curve.setPeriod}
            range={home.curve.range}
            readings={home.curve.readings}
            stats={home.curve.stats}
            target={home.curve.target}
            onSeeMetrics={() => router.navigate('/metrics')}
          />
          <RecentReadingsSection readings={home.recentReadings} onSeeAll={() => router.navigate('/history')} />
        </SectionGroup>
      )}
      {__DEV__ && (
        <Button label="Catálogo de componentes" variant="ghost" icon="widgets" onPress={() => router.push('/dev')} />
      )}
      <SkipMomentSheet
        momentLabel={skip.target?.label}
        note={skip.note}
        onChangeNote={skip.setNote}
        error={skip.error}
        saving={skip.saving}
        onConfirm={skip.confirm}
        onClose={skip.close}
      />
      <StripEntrySheet {...strips.sheet} />
    </ScreenContainer>
  );
}

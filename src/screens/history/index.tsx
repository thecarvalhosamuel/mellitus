import { ActivityIndicator } from 'react-native';

import { SkipMomentSheet } from '@/components/glucose/skipMomentSheet';
import { ScreenContainer } from '@/components/layout/screenContainer';
import { FilterChips } from '@/components/ui/filterChips';
import { useTheme } from '@/shared/hooks/useTheme';

import { BackupNotice } from './components/backupNotice';
import { ClinicalReportFooter } from './components/clinicalReportFooter';
import { DataInfoCard } from './components/dataInfoCard';
import { ExportMenuSheet } from './components/exportMenuSheet';
import { HistoryEmptyState } from './components/historyEmptyState';
import { HistoryToolbar } from './components/historyToolbar';
import { ImportMenuSheet } from './components/importMenuSheet';
import { MonthPickerSheet } from './components/monthPickerSheet';
import { ReadingDayGroup } from './components/readingDayGroup';
import { useBackupNotice } from './useBackupNotice';
import { useEditSkip } from './useEditSkip';
import { useHistory } from './useHistory';
import { useImportPicker } from './useImportPicker';
import { useReportExport } from './useReportExport';

export function HistoryScreen() {
  const history = useHistory();
  const report = useReportExport();
  const backupNotice = useBackupNotice(report.exportBackup, report.exportingBackup);
  const importer = useImportPicker();
  const editSkip = useEditSkip();
  const { colors } = useTheme();

  return (
    <ScreenContainer>
      <DataInfoCard
        totalInMonth={history.totalInMonth}
        onExport={report.openMenu}
        exporting={report.exporting || report.exportingBackup}
        onImport={importer.openMenu}
        importing={importer.picking}
      />
      {backupNotice && <BackupNotice {...backupNotice} />}
      <HistoryToolbar
        monthLabel={history.monthLabel}
        onPressMonth={history.openMonthPicker}
        order={history.order}
        onToggleOrder={history.toggleOrder}
      />
      <FilterChips
        accessibilityLabel="Filtrar por momento"
        options={history.filterOptions}
        value={history.filter}
        onChange={history.setFilter}
      />

      {!history.loaded ? (
        <ActivityIndicator color={colors.primary} className="py-xl" />
      ) : history.groups.length === 0 ? (
        <HistoryEmptyState
          filtered={history.filter !== 'all'}
          firstUse={!history.hasAnyReading}
          onResetFilter={history.resetFilter}
          onImport={importer.openMenu}
        />
      ) : (
        <>
          {history.groups.map((group) => (
            <ReadingDayGroup
              key={group.dateKey}
              dateKey={group.dateKey}
              entries={group.entries}
              readingCount={group.readings.length}
              skippedCount={group.skips.length}
              episodeCount={group.episodes.length}
              onPressReading={history.editReading}
              onPressSkip={editSkip.open}
              onPressEpisode={history.editEpisode}
            />
          ))}
          <ClinicalReportFooter total={history.totalInMonth} monthLabel={history.monthLabel} />
        </>
      )}

      <ExportMenuSheet
        visible={report.menuOpen}
        periodLabel={report.periodLabel}
        periodField={report.periodField}
        onClose={report.closeMenu}
        version={report.version}
        onChangeVersion={report.setVersion}
        onExportPdf={report.exportPdf}
        onExportXlsx={report.exportXlsx}
        onExportBackup={report.exportBackup}
      />
      <ImportMenuSheet
        visible={importer.menuOpen}
        onClose={importer.closeMenu}
        onPickFile={importer.pick}
        onDownloadTemplate={importer.downloadTemplate}
      />
      <MonthPickerSheet
        visible={history.monthPickerOpen}
        options={history.monthOptions}
        selectedKey={history.monthKey}
        onSelect={history.selectMonth}
        onClose={history.closeMonthPicker}
      />
      <SkipMomentSheet
        mode="edit"
        momentLabel={editSkip.momentLabel}
        note={editSkip.note}
        onChangeNote={editSkip.setNote}
        error={editSkip.error}
        saving={editSkip.saving}
        onConfirm={editSkip.save}
        onClose={editSkip.close}
        onDelete={editSkip.confirmDelete}
      />
    </ScreenContainer>
  );
}

import { useState } from 'react';

import { useBackupExport } from '@/shared/hooks/useBackupExport';
import {
  type ExportVersion,
  monthPeriod,
  sharePeriodReport,
  shareSpreadsheet,
  useExportFlow,
} from '@/shared/hooks/useExportFlow';
import { useHistoryStore } from '@/stores/history';

/** Exportação do mês selecionado no histórico (DESIGN.md §5.2 e §13.7). */
export function useReportExport() {
  const flow = useExportFlow();
  const backup = useBackupExport();
  const [menuOpen, setMenuOpen] = useState(false);
  const [version, setVersion] = useState<ExportVersion>('complete');

  const exportPdf = () => {
    setMenuOpen(false);
    const { month, readings, skips, episodes } = useHistoryStore.getState();
    return flow.run(() => sharePeriodReport(monthPeriod(month), { readings, skips, episodes }, version), {
      empty: 'Não há medições neste mês para o laudo.',
      failed: 'Não foi possível gerar o laudo. Tente de novo.',
    });
  };

  const exportXlsx = () => {
    setMenuOpen(false);
    const { month, readings, skips, episodes } = useHistoryStore.getState();
    return flow.run(() => shareSpreadsheet(monthPeriod(month), { readings, skips, episodes }, version), {
      empty: 'Não há medições neste mês para a planilha.',
      failed: 'Não foi possível gerar a planilha. Tente de novo.',
    });
  };

  const exportBackup = () => {
    setMenuOpen(false);
    return backup.run();
  };

  return {
    menuOpen,
    openMenu: () => setMenuOpen(true),
    closeMenu: () => setMenuOpen(false),
    exporting: flow.exporting,
    version,
    setVersion,
    exportPdf,
    exportXlsx,
    exportBackup,
    exportingBackup: backup.exporting,
  };
}

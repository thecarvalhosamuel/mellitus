import { useState } from 'react';

import { useBackupExport } from '@/shared/hooks/useBackupExport';
import {
  type ExportVersion,
  sharePeriodReport,
  shareSpreadsheet,
  useExportFlow,
} from '@/shared/hooks/useExportFlow';

import { useExportPeriod } from './useExportPeriod';

/** Exportação do mês do histórico ou de outro período escolhido no menu (DESIGN.md §5.2 e §13.7). */
export function useReportExport() {
  const flow = useExportFlow();
  const backup = useBackupExport();
  const { period, field, reset } = useExportPeriod();
  const [menuOpen, setMenuOpen] = useState(false);
  const [version, setVersion] = useState<ExportVersion>('complete');

  const exportPdf = () => {
    setMenuOpen(false);
    return flow.run(() => sharePeriodReport(period, undefined, version), {
      empty: 'Não há medições neste período para o laudo.',
      failed: 'Não foi possível gerar o laudo. Tente de novo.',
    });
  };

  const exportXlsx = () => {
    setMenuOpen(false);
    return flow.run(() => shareSpreadsheet(period, undefined, version), {
      empty: 'Não há medições neste período para a planilha.',
      failed: 'Não foi possível gerar a planilha. Tente de novo.',
    });
  };

  const exportBackup = () => {
    setMenuOpen(false);
    return backup.run();
  };

  return {
    menuOpen,
    /** Abre sempre com o mês do histórico marcado. */
    openMenu: () => {
      reset();
      setMenuOpen(true);
    },
    closeMenu: () => setMenuOpen(false),
    exporting: flow.exporting,
    periodLabel: period.label,
    periodField: field,
    version,
    setVersion,
    exportPdf,
    exportXlsx,
    exportBackup,
    exportingBackup: backup.exporting,
  };
}

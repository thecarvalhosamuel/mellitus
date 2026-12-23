import { useState } from 'react';

import { sharePeriodReport, shareSpreadsheet, useExportFlow } from '@/shared/hooks/useExportFlow';
import { getRangeExportPeriod } from '@/shared/utils/comparison';
import { useMetricsStore } from '@/stores/metrics';

/** Exportação do período que está na tela, com os dados já carregados. */
export function useMetricsExport() {
  const flow = useExportFlow();
  const [menuOpen, setMenuOpen] = useState(false);

  const run = (share: typeof sharePeriodReport | typeof shareSpreadsheet, empty: string, failed: string) => {
    setMenuOpen(false);
    const { data } = useMetricsStore.getState();
    if (!data) return;
    const { range, readings, skips, episodes } = data;
    return flow.run(() => share(getRangeExportPeriod(range), { readings, skips, episodes }), { empty, failed });
  };

  return {
    menuOpen,
    openMenu: () => setMenuOpen(true),
    closeMenu: () => setMenuOpen(false),
    exporting: flow.exporting,
    exportPdf: () =>
      run(
        sharePeriodReport,
        'Não há medições neste período para o laudo.',
        'Não foi possível gerar o laudo. Tente de novo.',
      ),
    exportXlsx: () =>
      run(
        shareSpreadsheet,
        'Não há medições neste período para a planilha.',
        'Não foi possível gerar a planilha. Tente de novo.',
      ),
  };
}

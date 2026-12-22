import { Text, View } from 'react-native';

import { BottomSheet } from '@/components/ui/bottomSheet';
import { type SegmentOption, SegmentedControl } from '@/components/ui/segmentedControl';
import { SheetOption } from '@/components/ui/sheetOption';
import type { ExportVersion } from '@/shared/hooks/useExportFlow';

type ExportMenuSheetProps = {
  visible: boolean;
  monthLabel: string;
  version: ExportVersion;
  onChangeVersion: (version: ExportVersion) => void;
  onClose: () => void;
  onExportPdf: () => void;
  onExportXlsx: () => void;
  onExportBackup: () => void;
};

const VERSION_OPTIONS: SegmentOption<ExportVersion>[] = [
  { value: 'complete', label: 'Completa' },
  { value: 'summary', label: 'Resumida' },
];

const DESCRIPTIONS: Record<ExportVersion, { pdf: string; xlsx: string }> = {
  complete: { pdf: 'Com métricas, curva e leituras', xlsx: 'Leituras e métricas em abas separadas' },
  summary: { pdf: 'Um dia por linha, um momento por coluna', xlsx: 'Um dia por linha, um momento por coluna' },
};

/** Laudo PDF e planilha XLSX do mês (completos ou resumidos) e backup de tudo (DESIGN.md §5.2). */
export function ExportMenuSheet({
  visible,
  monthLabel,
  version,
  onChangeVersion,
  onClose,
  onExportPdf,
  onExportXlsx,
  onExportBackup,
}: ExportMenuSheetProps) {
  const descriptions = DESCRIPTIONS[version];

  return (
    <BottomSheet visible={visible} onClose={onClose} title="Exportar">
      <Text className="font-regular text-body-sm text-text-secondary">
        Registros de {monthLabel}. O arquivo é gerado no aparelho e você escolhe com quem compartilhar.
      </Text>
      <SegmentedControl
        accessibilityLabel="Versão do relatório"
        options={VERSION_OPTIONS}
        value={version}
        onChange={onChangeVersion}
      />
      <View className="gap-sm">
        <SheetOption
          icon="picture-as-pdf"
          title={version === 'complete' ? 'PDF Médico (Laudo de Consulta)' : 'PDF Resumido'}
          description={descriptions.pdf}
          onPress={onExportPdf}
        />
        <SheetOption
          icon="table-view"
          title={version === 'complete' ? 'Planilha XLSX (Excel)' : 'Planilha XLSX Resumida'}
          description={descriptions.xlsx}
          onPress={onExportXlsx}
        />
        <SheetOption
          icon="save-alt"
          title="Backup completo (.json)"
          description="Todos os meses, padrões, anexos e ajustes"
          onPress={onExportBackup}
        />
      </View>
    </BottomSheet>
  );
}

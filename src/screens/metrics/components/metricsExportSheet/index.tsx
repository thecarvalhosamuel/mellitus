import { Text, View } from 'react-native';

import { BottomSheet } from '@/components/ui/bottomSheet';
import { SheetOption } from '@/components/ui/sheetOption';

type MetricsExportSheetProps = {
  visible: boolean;
  periodLabel: string;
  onClose: () => void;
  onExportPdf: () => void;
  onExportXlsx: () => void;
};

/** Laudo PDF ou planilha do período escolhido na tab, sempre na versão completa. */
export function MetricsExportSheet({ visible, periodLabel, onClose, onExportPdf, onExportXlsx }: MetricsExportSheetProps) {
  return (
    <BottomSheet visible={visible} onClose={onClose} title="Exportar">
      <Text className="font-regular text-body-sm text-text-secondary">
        Período de {periodLabel}. O arquivo é gerado no aparelho e você escolhe com quem compartilhar.
      </Text>
      <View className="gap-sm">
        <SheetOption
          icon="picture-as-pdf"
          title="PDF Médico (Laudo de Consulta)"
          description="Com métricas, curva e leituras"
          onPress={onExportPdf}
        />
        <SheetOption
          icon="table-view"
          title="Planilha XLSX (Excel)"
          description="Leituras e métricas em abas separadas"
          onPress={onExportXlsx}
        />
      </View>
    </BottomSheet>
  );
}

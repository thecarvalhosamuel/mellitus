import type { ClinicalPattern } from '@/shared/types/pattern';

// ⚠️ Valores clínicos de EXEMPLO (DESIGN.md §5.3 e §13.4). Precisam de validação
// por profissional de saúde antes do lançamento. Não alterar sem pedido explícito.

export const STANDARD_PATTERN_ID = 'builtin-standard';
export const GESTATIONAL_PATTERN_ID = 'builtin-gestational';

const defaultAlerts = { hypo: 70, hyper: 250, hypoBypassDND: true };

export const DEFAULT_PATTERNS: ClinicalPattern[] = [
  {
    id: STANDARD_PATTERN_ID,
    name: 'Diabetes Comum',
    kind: 'standard',
    fasting: { min: 80, max: 130 },
    postprandial: { max: 180, windowHours: 2 },
    bedtime: { min: 90, max: 150 },
    alerts: defaultAlerts,
    status: 'active',
  },
  {
    id: GESTATIONAL_PATTERN_ID,
    name: 'Diabetes Gestacional',
    kind: 'gestational',
    condition: 'gestational',
    // Limites exclusivos no protocolo (acima de 65, abaixo de 95/140/120), gravados como inteiros inclusivos.
    fasting: { min: 66, max: 94 },
    postprandial: { max: 139, max2h: 119, windowHours: 1 },
    // Sem meta de rotina ao deitar ou de madrugada no protocolo: a leitura fica sem meta (ver getTargetForContext).
    bedtime: {},
    alerts: defaultAlerts,
    status: 'inactive',
  },
];

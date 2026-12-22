import { DEFAULT_PATTERNS } from '@/shared/constants/defaultPatterns';
import { getTargetForContext } from '@/shared/utils/glucose';

import { DIABETES_TYPE_OPTIONS, DIABETES_TYPES } from '.';

describe('sugestões por tipo de diabetes', () => {
  it.each(DIABETES_TYPE_OPTIONS)('%s: padrão existente e todos os momentos sugeridos com meta', (type) => {
    const { patternId, suggestedMoments } = DIABETES_TYPES[type];
    const pattern = DEFAULT_PATTERNS.find((p) => p.id === patternId)!;
    expect(pattern).toBeDefined();
    expect(suggestedMoments.length).toBeGreaterThan(0);
    suggestedMoments.forEach((context) => expect(getTargetForContext(pattern, context)).not.toEqual({}));
  });
});

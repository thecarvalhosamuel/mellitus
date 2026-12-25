import { useState } from 'react';

import { logError } from '@/services/errorLog';
import { useProfileDetails } from '@/shared/hooks/useProfileDetails';
import { useToast } from '@/shared/hooks/useToast';
import { useUnsavedChangesGuard } from '@/shared/hooks/useUnsavedChangesGuard';
import { useSettingsStore } from '@/stores/settings';

/** Rascunho do perfil até "Salvar alterações" (DESIGN.md §5.5). */
export function useProfileForm() {
  const toast = useToast();
  const stored = useSettingsStore((s) => s.settings.profile);
  const [name, setName] = useState(stored?.name ?? '');
  const details = useProfileDetails(stored, stored?.diabetesType);
  const [saving, setSaving] = useState(false);

  const dirty = name.trim() !== (stored?.name ?? '') || details.dirty;
  useUnsavedChangesGuard(dirty);

  const save = async () => {
    if (saving) return;
    if (!details.valid) {
      toast.error('Confira os dados do perfil antes de salvar.');
      return;
    }
    setSaving(true);
    try {
      await useSettingsStore.getState().update('profile', details.applyTo({ ...stored, name: name.trim() }));
      details.reset();
      toast.success('Perfil salvo com sucesso!');
    } catch (error) {
      logError('settings.profile', error);
      toast.error('Não foi possível salvar o perfil. Tente de novo.');
    } finally {
      setSaving(false);
    }
  };

  return { name, setName, details, dirty, saving, save };
}

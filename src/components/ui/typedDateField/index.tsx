import { TextField } from '@/components/ui/textField';
import { isPartialDate } from '@/shared/utils/dateInput';

type TypedDateFieldProps = {
  label: string;
  /** DD/MM/AAAA, com as barras já postas por quem controla o valor. */
  value: string;
  onChange: (text: string) => void;
  error?: string;
  helper?: string;
};

/** Data digitada no teclado numérico, para dias distantes de hoje. Perto de hoje, use `DateField`. */
export function TypedDateField({ label, value, onChange, error, helper }: TypedDateFieldProps) {
  // No meio da digitação, a mensagem orienta sem parecer erro.
  const typing = isPartialDate(value);

  return (
    <TextField
      label={label}
      value={value}
      onChangeText={onChange}
      placeholder="DD/MM/AAAA"
      keyboardType="number-pad"
      maxLength={10}
      error={typing ? undefined : error}
      helper={typing ? (error ?? helper) : helper}
    />
  );
}

'use client';

import { PasswordInput } from '@/components/tm-ui/PasswordInput';
import { Select } from '@/components/tm-ui/Select';
import type {
  ProviderDefinitionView,
  ProviderFieldDefinition,
} from '@/packages/contracts/types';

/** Field values for a definition: `defaultValues` merged with per-field defaults. */
export function defaultsFor(def?: ProviderDefinitionView): Record<string, string> {
  if (!def) return {};
  const values: Record<string, string> = { ...(def.defaultValues ?? {}) };
  for (const field of def.fields) {
    if (field.defaultValue !== undefined && values[field.key] === undefined) {
      values[field.key] = field.defaultValue;
    }
  }
  return values;
}

interface DynamicProviderFieldsProps {
  definition: ProviderDefinitionView;
  values: Record<string, string>;
  onChange: (key: string, value: string) => void;
  inputSize?: 'sm' | 'lg';
  disabled?: boolean;
}

/**
 * Renders a provider connection form from the catalog definition. No provider
 * gets a hand-written form: add/edit surfaces only feed `fields[]`.
 */
export function DynamicProviderFields({
  definition,
  values,
  onChange,
  inputSize = 'lg',
  disabled = false,
}: DynamicProviderFieldsProps) {
  return (
    <div className="space-y-3.5">
      {definition.fields.map((field: ProviderFieldDefinition) => {
        const value = values[field.key] ?? field.defaultValue ?? '';
        const label = (
          <span className="text-xs font-semibold text-strong">
            {field.label}
            {field.required ? ' *' : ''}
          </span>
        );

        return (
          <label key={field.key} className="block space-y-1.5">
            {label}
            {field.secret ? (
              <PasswordInput
                aria-label={field.label}
                value={value}
                disabled={disabled}
                onChange={(e) => onChange(field.key, e.target.value)}
                placeholder={field.placeholder ?? '••••••••••••'}
                autoComplete="new-password"
                inputSize={inputSize}
                showLabel="Show"
                hideLabel="Hide"
              />
            ) : field.type === 'select' ? (
              <Select
                size={inputSize}
                value={value}
                disabled={disabled}
                onChange={(next) => onChange(field.key, next)}
              >
                {(field.options ?? []).map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
            ) : (
              <input
                type={field.type === 'url' ? 'url' : 'text'}
                value={value}
                required={field.required}
                disabled={disabled}
                placeholder={field.placeholder}
                onChange={(e) => onChange(field.key, e.target.value)}
                className={`${inputSize === 'lg' ? 'field field-lg' : 'field field-sm'} disabled:opacity-60`}
              />
            )}
            {field.helpText && (
              <span className="block text-[11px] text-muted leading-relaxed">
                {field.helpText}
              </span>
            )}
          </label>
        );
      })}
    </div>
  );
}

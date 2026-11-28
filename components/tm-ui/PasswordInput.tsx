'use client';

import { useState, type InputHTMLAttributes } from 'react';
import { Eye, EyeOff } from 'lucide-react';

export type PasswordInputSize = 'sm' | 'md' | 'lg';

const SIZE_CLASS: Record<PasswordInputSize, string> = {
  sm: 'field-sm',
  md: '',
  lg: 'field-lg',
};

export interface PasswordInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  inputSize?: PasswordInputSize;
  showLabel?: string;
  hideLabel?: string;
}

/**
 * Password field with a show/hide toggle. Styling comes from the `.field`
 * primitive in app/globals.css, so heights, colours and focus states follow the
 * shared tokens in light and dark mode instead of per-page classes.
 */
export function PasswordInput({
  inputSize = 'md',
  showLabel = 'Show password',
  hideLabel = 'Hide password',
  className = '',
  ...rest
}: PasswordInputProps) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <input
        {...rest}
        type={visible ? 'text' : 'password'}
        className={['field', SIZE_CLASS[inputSize], 'pr-10', className]
          .filter(Boolean)
          .join(' ')}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? hideLabel : showLabel}
        aria-pressed={visible}
        tabIndex={rest.disabled ? -1 : 0}
        className="absolute right-1 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-subtle transition-colors hover:bg-accent-soft hover:text-strong focus-visible:outline-none"
      >
        {visible ? (
          <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
        ) : (
          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}

export default PasswordInput;

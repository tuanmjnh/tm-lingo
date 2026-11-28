'use client';

import type { ButtonHTMLAttributes, ReactNode } from 'react';

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'outline'
  | 'ghost'
  | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon' | 'square';

const VARIANT_CLASS: Record<ButtonVariant, string> = {
  primary: 'btn-accent',
  secondary: 'btn-glass',
  outline: 'btn-glass',
  ghost: 'btn-ghost',
  danger: 'btn-danger',
};

const SIZE_CLASS: Record<ButtonSize, string> = {
  sm: 'h-6 px-2 text-[11px]',
  md: 'h-7 px-2.5 text-[11.5px]',
  lg: 'h-8 px-3 text-xs',
  icon: 'h-6 w-6 p-0',
  square: 'h-9 w-9 p-0',
};

export interface ButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: ReactNode;
  iconRight?: ReactNode;
  block?: boolean;
  children?: ReactNode;
}

/**
 * Flat-glass button (tm-admin spec): translucent fill + 1px hairline +
 * 12px backdrop blur, rounded-md, font-normal. No shadow, gradient or inset
 * sheen, so nothing appears raised. Colours come from tokens in
 * app/globals.css, so accent presets and dark mode work automatically.
 */
export function Button({
  variant = 'secondary',
  size = 'md',
  icon,
  iconRight,
  block = false,
  type = 'button',
  className = '',
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={[
        'inline-flex items-center justify-center gap-1.5 rounded-md text-[11.5px] font-normal',
        'whitespace-nowrap transition-colors select-none cursor-pointer',
        'focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50',
        VARIANT_CLASS[variant],
        SIZE_CLASS[size],
        block ? 'w-full' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...rest}
    >
      {icon}
      {children}
      {iconRight}
    </button>
  );
}

export default Button;

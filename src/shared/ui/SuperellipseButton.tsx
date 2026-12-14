import type { ButtonHTMLAttributes, ReactNode } from 'react';
import styles from './SuperellipseButton.module.css';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'success';

interface SuperellipseButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  children: ReactNode;
}

export function SuperellipseButton({
  variant = 'primary',
  type = 'button',
  className = '',
  children,
  ...rest
}: SuperellipseButtonProps) {
  return (
    <button
      type={type}
      className={`squircle-btn ${styles.button} ${styles[variant]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}

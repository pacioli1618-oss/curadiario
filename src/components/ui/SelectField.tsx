'use client';

import {useId, type ComponentProps} from 'react';
import styles from './TextField.module.css';

type SelectFieldProps = Omit<ComponentProps<'select'>, 'id'> & {label: string};

/** Labeled select, styled like TextField so the two sit side by side. */
export function SelectField({label, className, children, ...rest}: SelectFieldProps) {
  const id = useId();
  return (
    <div className={[styles.field, className].filter(Boolean).join(' ')}>
      <label htmlFor={id} className={styles.label}>
        {label}
      </label>
      <select id={id} className={styles.input} {...rest}>
        {children}
      </select>
    </div>
  );
}

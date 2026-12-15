import { clsx } from 'clsx';
import type { FieldProps } from './Field.models';
import './Field.styles.css';

/** Labelled form field molecule pairing an entry atom with hint and error text. */
export function Field({ id, label, hint, error, children, className }: FieldProps) {
  return (
    <div className={clsx('wo-field', className)}>
      <label id={`${id}-label`} htmlFor={id} className="wo-field__label">
        {label}
      </label>
      {children}
      {hint && !error ? <p className="wo-field__hint">{hint}</p> : null}
      {error ? (
        <p role="alert" className="wo-field__error">
          {error}
        </p>
      ) : null}
    </div>
  );
}

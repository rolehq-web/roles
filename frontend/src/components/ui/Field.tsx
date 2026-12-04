'use client';
import { useId, type CSSProperties, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';

interface Wrap {
  label: ReactNode;
  hint?: ReactNode;
  style?: CSSProperties;
  className?: string;
}

/** Label + input, with the label linked to the input for screen readers. */
export function Field({ label, hint, style, className, id, ...input }: Wrap & InputHTMLAttributes<HTMLInputElement>) {
  const auto = useId();
  const fid = id || auto;
  return (
    <div className={className ? 'fld ' + className : 'fld'} style={style}>
      <label htmlFor={fid}>{label}</label>
      <input id={fid} {...input} />
      {hint && (
        <p className="muted" style={{ fontSize: 12.5, marginTop: 6 }}>
          {hint}
        </p>
      )}
    </div>
  );
}

export function TextAreaField({ label, hint, style, className, id, ...input }: Wrap & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const auto = useId();
  const fid = id || auto;
  return (
    <div className={className ? 'fld ' + className : 'fld'} style={style}>
      <label htmlFor={fid}>{label}</label>
      <textarea id={fid} {...input} />
      {hint && (
        <p className="muted" style={{ fontSize: 12.5, marginTop: 6 }}>
          {hint}
        </p>
      )}
    </div>
  );
}

export function SelectField({ label, hint, style, id, options, ...input }: Wrap & SelectHTMLAttributes<HTMLSelectElement> & { options: string[] }) {
  const auto = useId();
  const fid = id || auto;
  return (
    <div className="fld" style={style}>
      <label htmlFor={fid}>{label}</label>
      <select id={fid} {...input}>
        {options.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
      {hint && (
        <p className="muted" style={{ fontSize: 12.5, marginTop: 6 }}>
          {hint}
        </p>
      )}
    </div>
  );
}

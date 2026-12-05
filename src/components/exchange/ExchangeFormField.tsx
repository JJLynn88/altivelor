import { useId } from 'react';

interface BaseProps {
  label: string;
  required?: boolean;
  note?: string;
  error?: string;
  className?: string;
}

interface InputProps extends BaseProps {
  type?: 'text' | 'email' | 'tel' | 'number' | 'password';
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  prefix?: string;
  suffix?: string;
}

interface TextareaProps extends BaseProps {
  type: 'textarea';
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  rows?: number;
}

interface SelectProps extends BaseProps {
  type: 'select';
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
}

interface CheckboxProps extends BaseProps {
  type: 'checkbox';
  checked: boolean;
  onChange: (v: boolean) => void;
}

type Props = InputProps | TextareaProps | SelectProps | CheckboxProps;

const fieldBase =
  'w-full border border-[hsl(var(--gold)/0.4)] bg-white px-3 py-2 text-sm text-[hsl(var(--navy))] focus:outline-none focus:border-[hsl(var(--navy))] placeholder:text-[hsl(var(--navy)/0.3)] transition-colors';

export default function ExchangeFormField(props: Props) {
  const { label, required, note, error, className = '' } = props;
  const fieldId = useId();

  return (
    <div className={className}>
      {props.type !== 'checkbox' && (
        <label
          htmlFor={fieldId}
          className="block text-[10px] tracking-[0.12em] uppercase text-[hsl(var(--navy)/0.5)] mb-1.5"
          style={{ fontFamily: 'var(--font-sans)' }}
        >
          {label}
          {required && <span className="text-[hsl(var(--destructive))] ml-0.5">*</span>}
        </label>
      )}

      {(!props.type || props.type === 'text' || props.type === 'email' || props.type === 'tel' || props.type === 'number' || props.type === 'password') && (
        <div className="flex items-center border border-[hsl(var(--gold)/0.4)] bg-white focus-within:border-[hsl(var(--navy))] transition-colors" style={{ borderRadius: '1px' }}>
          {(props as InputProps).prefix && (
            <span className="px-2.5 text-xs text-[hsl(var(--navy)/0.4)] border-r border-[hsl(var(--gold)/0.3)] select-none" style={{ fontFamily: 'var(--font-sans)' }}>
              {(props as InputProps).prefix}
            </span>
          )}
          <input
            id={fieldId}
            type={props.type ?? 'text'}
            required={required}
            value={(props as InputProps).value}
            onChange={(e) => (props as InputProps).onChange(e.target.value)}
            placeholder={(props as InputProps).placeholder}
            className="flex-1 px-3 py-2 text-sm text-[hsl(var(--navy))] bg-transparent focus:outline-none placeholder:text-[hsl(var(--navy)/0.3)]"
            style={{ fontFamily: 'var(--font-sans)' }}
          />
          {(props as InputProps).suffix && (
            <span className="px-2.5 text-xs text-[hsl(var(--navy)/0.4)] border-l border-[hsl(var(--gold)/0.3)] select-none" style={{ fontFamily: 'var(--font-sans)' }}>
              {(props as InputProps).suffix}
            </span>
          )}
        </div>
      )}

      {props.type === 'textarea' && (
        <textarea
          id={fieldId}
          required={required}
          value={(props as TextareaProps).value}
          onChange={(e) => (props as TextareaProps).onChange(e.target.value)}
          placeholder={(props as TextareaProps).placeholder}
          rows={(props as TextareaProps).rows ?? 3}
          className={`${fieldBase} resize-none`}
          style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
        />
      )}

      {props.type === 'select' && (
        <select
          id={fieldId}
          required={required}
          value={(props as SelectProps).value}
          onChange={(e) => (props as SelectProps).onChange(e.target.value)}
          className={fieldBase}
          style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
        >
          <option value="">Select…</option>
          {(props as SelectProps).options.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      )}

      {props.type === 'checkbox' && (
        <label className="flex items-start gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={(props as CheckboxProps).checked}
            onChange={(e) => (props as CheckboxProps).onChange(e.target.checked)}
            className="mt-0.5 w-4 h-4 accent-[hsl(var(--navy))] flex-shrink-0"
          />
          <span className="text-sm text-[hsl(var(--navy)/0.7)] leading-snug" style={{ fontFamily: 'var(--font-sans)' }}>
            {label}
            {required && <span className="text-[hsl(var(--destructive))] ml-0.5">*</span>}
          </span>
        </label>
      )}

      {error && (
        <p className="mt-1 text-[10px] text-[hsl(var(--destructive))]" style={{ fontFamily: 'var(--font-sans)' }}>{error}</p>
      )}
      {note && !error && (
        <p className="mt-1 text-[10px] italic text-[hsl(var(--navy)/0.4)]" style={{ fontFamily: 'var(--font-sans)' }}>{note}</p>
      )}
    </div>
  );
}

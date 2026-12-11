import {
  useId,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react';

interface BaseFieldProps {
  label?: string;
  helperText?: string;
  error?: string;
  required?: boolean;
}

const BASE_INPUT_CLASSES =
  'w-full rounded-lg bg-[#090F1D] border text-sm text-slate-100 placeholder:text-slate-500 transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-[#22D3EE]/35 disabled:opacity-50 disabled:cursor-not-allowed';

function FieldWrapper({
  id,
  label,
  helperText,
  error,
  required,
  children,
}: BaseFieldProps & { id: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5 w-full">
      {label && (
        <label
          htmlFor={id}
          className="block text-xs font-medium text-slate-300 tracking-wide"
        >
          {label}
          {required && <span className="text-[#22D3EE] ml-1">*</span>}
        </label>
      )}
      {children}
      {error ? (
        <p className="text-xs text-rose-400">{error}</p>
      ) : (
        helperText && <p className="text-xs text-slate-500">{helperText}</p>
      )}
    </div>
  );
}

export interface InputProps
  extends InputHTMLAttributes<HTMLInputElement>,
    BaseFieldProps {
  leftIcon?: ReactNode;
  rightElement?: ReactNode;
}

export function Input({
  label,
  helperText,
  error,
  required,
  leftIcon,
  rightElement,
  className = '',
  id,
  ...props
}: InputProps) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;

  return (
    <FieldWrapper
      id={fieldId}
      label={label}
      helperText={helperText}
      error={error}
      required={required}
    >
      <div className="relative flex items-center">
        {leftIcon && (
          <span className="absolute left-3 text-slate-400 pointer-events-none inline-flex">
            {leftIcon}
          </span>
        )}
        <input
          id={fieldId}
          required={required}
          className={`${BASE_INPUT_CLASSES} h-10 ${leftIcon ? 'pl-9' : 'px-3.5'} ${rightElement ? 'pr-10' : 'pr-3.5'} ${
            error
              ? 'border-rose-500/60 focus:border-rose-400'
              : 'border-slate-700/80 hover:border-slate-600 focus:border-[#22D3EE]/70'
          } ${className}`}
          {...props}
        />
        {rightElement && (
          <span className="absolute right-2.5 inline-flex items-center">
            {rightElement}
          </span>
        )}
      </div>
    </FieldWrapper>
  );
}

export interface TextareaProps
  extends TextareaHTMLAttributes<HTMLTextAreaElement>,
    BaseFieldProps {}

export function Textarea({
  label,
  helperText,
  error,
  required,
  className = '',
  id,
  rows = 3,
  ...props
}: TextareaProps) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;

  return (
    <FieldWrapper
      id={fieldId}
      label={label}
      helperText={helperText}
      error={error}
      required={required}
    >
      <textarea
        id={fieldId}
        rows={rows}
        required={required}
        className={`${BASE_INPUT_CLASSES} px-3.5 py-2.5 resize-y ${
          error
            ? 'border-rose-500/60 focus:border-rose-400'
            : 'border-slate-700/80 hover:border-slate-600 focus:border-[#22D3EE]/70'
        } ${className}`}
        {...props}
      />
    </FieldWrapper>
  );
}

export interface SelectProps
  extends SelectHTMLAttributes<HTMLSelectElement>,
    BaseFieldProps {}

export function Select({
  label,
  helperText,
  error,
  required,
  className = '',
  id,
  children,
  ...props
}: SelectProps) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;

  return (
    <FieldWrapper
      id={fieldId}
      label={label}
      helperText={helperText}
      error={error}
      required={required}
    >
      <select
        id={fieldId}
        required={required}
        className={`${BASE_INPUT_CLASSES} h-10 px-3.5 ${
          error
            ? 'border-rose-500/60 focus:border-rose-400'
            : 'border-slate-700/80 hover:border-slate-600 focus:border-[#22D3EE]/70'
        } ${className}`}
        {...props}
      >
        {children}
      </select>
    </FieldWrapper>
  );
}

import React from "react";

export const FormGrid: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = "" }) => (
  <div className={`grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-6 ${className}`}>
    {children}
  </div>
);

export const FormField: React.FC<{
  label: string;
  children: React.ReactNode;
  error?: string;
  className?: string;
  labelClassName?: string;
}> = ({ label, children, error, className = "", labelClassName = "" }) => (
  <div className={`flex flex-col mb-4 ${className}`}>
    <div className="flex flex-col md:flex-row md:items-baseline">
      <label className={`text-[12px] font-bold text-slate-500 dark:text-slate-400 md:w-1/3 shrink-0 mb-1 md:mb-0 ${labelClassName}`}>
        {label}
      </label>
      <div className="flex-1 w-full">
        {children}
        {error && (
          <p className="text-red-500 text-[10px] font-bold mt-1 uppercase tracking-tight">{error}</p>
        )}
      </div>
    </div>
  </div>
);

const inputClasses = `
  w-full bg-transparent border-0 border-b border-slate-200 dark:border-slate-700 py-1 
  focus:outline-none focus:ring-0 focus:border-[var(--color-primary)] 
  transition-all duration-200 text-slate-800 dark:text-slate-200 text-[13px] font-medium
  placeholder:text-slate-300 dark:placeholder:text-slate-600
  rounded-none shadow-none appearance-none
`;

export const MinimalInput = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>((props, ref) => <input ref={ref} className={inputClasses} {...props} />);

export const MinimalSelect = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ children, ...props }, ref) => (
  <select ref={ref} className={inputClasses} {...props}>
    {children}
  </select>
));

export const MinimalTextArea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>((props, ref) => (
  <textarea ref={ref} className={`${inputClasses} min-h-[80px] resize-none`} {...props} />
));

export const MinimalToggle: React.FC<{
  label?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}> = ({ label, checked, onChange, disabled }) => (
  <div className="flex items-center space-x-3 cursor-pointer group" onClick={() => !disabled && onChange(!checked)}>
    <div
      className={`w-10 h-5 rounded-full transition-colors relative ${
        checked ? "bg-[var(--color-primary)]" : "bg-gray-300 dark:bg-gray-700"
      } ${disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`}
    >
      <div
        className={`absolute top-1 left-1 w-3 h-3 bg-white rounded-full transition-transform transform ${
          checked ? "translate-x-5" : "translate-x-0"
        }`}
      />
    </div>
    {label && <span className="text-sm text-gray-700 dark:text-gray-300">{label}</span>}
  </div>
);

import React from "react";

export const FormGrid: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = "" }) => (
  <div
    className={`grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-2 ${className}`}
  >
    {children}
  </div>
);

export const FormField: React.FC<{
  label: string;
  children: React.ReactNode;
  error?: string;
  className?: string;
  labelClassName?: string;
  stacked?: boolean;
}> = ({
  label,
  children,
  error,
  className = "",
  labelClassName = "",
  stacked = false,
}) => (
  <div className={`flex flex-col mb-1 ${className}`}>
    <div
      className={`flex ${stacked ? "flex-col" : "flex-col md:flex-row md:items-center"} min-h-[32px]`}
    >
      <label
        className={`text-[13px] font-medium text-slate-700 dark:text-slate-300 ${stacked ? "mb-2" : "md:w-1/3 shrink-0 mb-1 md:mb-0"} ${labelClassName}`}
      >
        {label}
      </label>
      <div className="flex-1 w-full relative flex items-center">{children}</div>
    </div>
    {error && (
      <div className="flex">
        <div className={`${stacked ? "hidden" : "md:w-1/3 hidden md:block"}`} />
        <p className="text-red-500 text-[11px] mt-0.5 flex-1">{error}</p>
      </div>
    )}
  </div>
);

const inputClasses = `
  w-full bg-transparent border-0 border-b border-transparent hover:border-slate-300 dark:hover:border-slate-600
  focus:outline-none focus:ring-0 focus:border-[var(--color-primary)] dark:focus:border-[var(--color-primary)]
  transition-colors duration-200 text-slate-800 dark:text-slate-100 text-[13px] py-1 px-0
  placeholder:text-slate-400 dark:placeholder:text-slate-500
  rounded-none shadow-none appearance-none leading-normal
`;

export const MinimalInput = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className = "", ...props }, ref) => (
  <input ref={ref} className={`${inputClasses} ${className}`} {...props} />
));

export const MinimalSelect = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ children, className = "", ...props }, ref) => (
  <select ref={ref} className={`${inputClasses} ${className}`} {...props}>
    {children}
  </select>
));

export const MinimalTextArea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className = "", ...props }, ref) => (
  <textarea
    ref={ref}
    className={`${inputClasses} min-h-[80px] resize-none ${className}`}
    {...props}
  />
));

export const MinimalToggle: React.FC<{
  label?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}> = ({ label, checked, onChange, disabled }) => (
  <div
    className="flex items-center space-x-3 cursor-pointer group"
    onClick={() => !disabled && onChange(!checked)}
  >
    <div
      className={`w-10 h-5 rounded-full transition-colors relative ${
        checked ? "bg-[var(--color-primary)]" : "bg-gray-300 dark:bg-gray-700"
      } ${disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`}
    >
      <div
        className={`absolute top-1 left-1 w-3 h-3 bg-[var(--theme-surface)] rounded-full transition-transform transform ${
          checked ? "translate-x-5" : "translate-x-0"
        }`}
      />
    </div>
    {label && (
      <span className="text-sm text-gray-700 dark:text-gray-300">{label}</span>
    )}
  </div>
);

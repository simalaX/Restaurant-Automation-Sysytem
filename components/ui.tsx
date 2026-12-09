import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from "react";

export const inputClass =
  "w-full rounded-xl border border-line bg-ivory px-4 py-3 outline-none focus:border-forest";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "ghost" | "danger";
};

export function Button({ variant = "primary", className = "", ...props }: ButtonProps) {
  const styles = {
    primary: "bg-forest text-paper",
    ghost: "border border-line bg-paper",
    danger: "text-red-900 underline underline-offset-4",
  };
  return (
    <button
      type="button"
      {...props}
      className={`rounded-full px-5 py-2.5 text-sm disabled:opacity-60 ${styles[variant]} ${className}`}
    />
  );
}

export function Field({
  label,
  hint,
  ...props
}: { label: string; hint?: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block text-sm">
      <span className="mb-1.5 block font-medium">{label}</span>
      <input {...props} className={inputClass} />
      {hint && <span className="mt-1.5 block text-xs text-muted">{hint}</span>}
    </label>
  );
}

export function PageHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-serif text-4xl">{title}</h1>
        {description && <p className="mt-1 text-muted">{description}</p>}
      </div>
      {action}
    </header>
  );
}

export function Notice({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-900">
      {children}
    </p>
  );
}
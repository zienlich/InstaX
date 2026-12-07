import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

export function AuthLayout({ title, subtitle, children, footer }: { title: string; subtitle: string; children: ReactNode; footer: ReactNode }) {
  return (
    <div className="flex min-h-[calc(100vh-3.5rem)] items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <span className="brand-gradient mx-auto flex h-14 w-14 items-center justify-center rounded-2xl text-2xl font-black text-white" aria-hidden>
            X
          </span>
          <h1 className="brand-text mt-4 text-4xl font-black tracking-tight">InstaX</h1>
          <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">{subtitle}</p>
        </div>
        <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <h2 className="mb-5 text-lg font-bold">{title}</h2>
          {children}
        </div>
        <div className="mt-4 text-center text-sm text-zinc-600 dark:text-zinc-400">{footer}</div>
      </div>
    </div>
  )
}

export const inputClass =
  'w-full rounded-xl border border-zinc-300 bg-zinc-50 px-3.5 py-2.5 text-sm outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-200 dark:border-zinc-700 dark:bg-zinc-800 dark:focus:bg-zinc-900 dark:focus:ring-indigo-900'

export function Field({ label, children, error }: { label: string; children: ReactNode; error?: string }) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium">{label}</label>
      {children}
      {error && (
        <p role="alert" className="mt-1 text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  )
}

export function AuthLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400">
      {children}
    </Link>
  )
}

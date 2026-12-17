import { Search } from 'lucide-react'
import { inputClass } from '@/components/form'

export function SearchBar({
  action,
  placeholder,
  defaultValue,
  children,
}: {
  action: string
  placeholder: string
  defaultValue?: string
  children?: React.ReactNode
}) {
  return (
    <form action={action} role="search" className="flex flex-col gap-3 sm:flex-row">
      <label className="relative flex-1">
        <span className="sr-only">{placeholder}</span>
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        <input name="q" type="search" defaultValue={defaultValue} placeholder={placeholder} maxLength={40} className={`${inputClass} pl-9`} />
      </label>
      {children}
      <button type="submit" className="h-11 rounded-lg bg-primary px-5 text-sm font-bold text-primary-foreground hover:bg-primary/85">
        Найти
      </button>
    </form>
  )
}

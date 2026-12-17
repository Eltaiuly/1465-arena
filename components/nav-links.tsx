'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { Menu, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { signOutAction } from '@/lib/actions/auth'

type Item = { href: string; label: string }

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(href + '/')
}

export function NavLinks({ items, className }: { items: Item[]; className?: string }) {
  const pathname = usePathname()
  return (
    <nav aria-label="Основная навигация" className={cn('items-center gap-1', className)}>
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          aria-current={isActive(pathname, item.href) ? 'page' : undefined}
          className={cn(
            'relative rounded-lg px-3 py-2 text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground',
            isActive(pathname, item.href) &&
              'text-foreground after:absolute after:inset-x-3 after:-bottom-[13px] after:h-0.5 after:bg-primary',
          )}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  )
}

export function MobileNav({
  items,
  signedIn,
  isAdmin,
}: {
  items: Item[]
  signedIn: boolean
  isAdmin: boolean
}) {
  const [open, setOpen] = useState(false)
  const pathname = usePathname()

  useEffect(() => {
    setOpen(false)
  }, [pathname])

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [open])

  const extra: Item[] = signedIn
    ? [
        { href: '/dashboard', label: 'Личный кабинет' },
        { href: '/notifications', label: 'Уведомления' },
        ...(isAdmin ? [{ href: '/admin', label: 'Админ-панель' }] : []),
      ]
    : [
        { href: '/auth/login', label: 'Войти' },
        { href: '/auth/sign-up', label: 'Регистрация' },
      ]

  return (
    <div className="lg:hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="mobile-menu"
        aria-label={open ? 'Закрыть меню' : 'Открыть меню'}
        className="flex size-9 items-center justify-center rounded-lg text-foreground hover:bg-secondary"
      >
        {open ? <X className="size-5" /> : <Menu className="size-5" />}
      </button>
      {open && (
        <div
          id="mobile-menu"
          className="fixed inset-x-0 top-16 bottom-0 z-50 flex flex-col gap-6 overflow-y-auto bg-background/95 px-4 pt-6 pb-10 backdrop-blur-xl animate-rise"
        >
          <nav aria-label="Мобильная навигация" className="flex flex-col gap-1">
            {[...items, ...extra].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'rounded-xl px-4 py-3 font-display text-lg tracking-wide text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground',
                  isActive(pathname, item.href) && 'bg-secondary text-foreground',
                )}
              >
                {item.label}
              </Link>
            ))}
          </nav>
          {signedIn && (
            <form action={signOutAction}>
              <button
                type="submit"
                className="w-full rounded-xl border border-border px-4 py-3 text-left font-semibold text-muted-foreground hover:text-foreground"
              >
                Выйти из аккаунта
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  )
}

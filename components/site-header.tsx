import Link from 'next/link'
import { Bell, LogOut, Shield } from 'lucide-react'
import { getSession } from '@/lib/session'
import { Logo } from '@/components/logo'
import { NavLinks, MobileNav } from '@/components/nav-links'
import { UserAvatar } from '@/components/user-avatar'
import { signOutAction } from '@/lib/actions/auth'

export const NAV_ITEMS = [
  { href: '/tournaments', label: 'Турниры' },
  { href: '/teams', label: 'Команды' },
  { href: '/players', label: 'Игроки' },
  { href: '/leaderboard', label: 'Рейтинг' },
  { href: '/rules', label: 'Правила' },
  { href: '/faq', label: 'FAQ' },
]

export async function SiteHeader() {
  const { supabase, user, profile } = await getSession()
  let unread = 0
  if (user) {
    const { count } = await supabase
      .from('notifications')
      .select('id', { count: 'exact', head: true })
      .eq('is_read', false)
    unread = count ?? 0
  }

  return (
    <header className="glass sticky top-0 z-40 border-x-0 border-t-0">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 md:px-6">
        <Logo />
        <NavLinks items={NAV_ITEMS} className="hidden lg:flex" />
        <div className="flex items-center gap-2">
          {profile ? (
            <>
              {profile.is_admin && (
                <Link
                  href="/admin"
                  className="hidden items-center gap-1.5 rounded-lg border border-primary/40 px-3 py-1.5 text-xs font-semibold text-primary transition-colors hover:bg-primary/10 md:flex"
                >
                  <Shield className="size-3.5" aria-hidden="true" />
                  Админ-панель
                </Link>
              )}
              <Link
                href="/notifications"
                className="relative flex size-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                aria-label={unread ? `Уведомления: ${unread} непрочитанных` : 'Уведомления'}
              >
                <Bell className="size-5" aria-hidden="true" />
                {unread > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 flex min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[0.65rem] font-bold text-primary-foreground">
                    {unread > 99 ? '99+' : unread}
                  </span>
                )}
              </Link>
              <Link
                href="/dashboard"
                className="hidden items-center gap-2 rounded-lg py-1 pr-3 pl-1 transition-colors hover:bg-secondary sm:flex"
              >
                <UserAvatar src={profile.avatar_url} name={profile.username} size={28} />
                <span className="max-w-28 truncate text-sm font-semibold">{profile.username}</span>
              </Link>
              <form action={signOutAction} className="hidden lg:block">
                <button
                  type="submit"
                  title="Выйти из аккаунта"
                  aria-label="Выйти из аккаунта"
                  className="flex size-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                >
                  <LogOut className="size-4" aria-hidden="true" />
                </button>
              </form>
            </>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Link
                href="/auth/login"
                className="rounded-lg px-3 py-2 text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground"
              >
                Войти
              </Link>
              <Link
                href="/auth/sign-up"
                className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/85"
              >
                Регистрация
              </Link>
            </div>
          )}
          <MobileNav items={NAV_ITEMS} signedIn={!!profile} isAdmin={!!profile?.is_admin} />
        </div>
      </div>
    </header>
  )
}

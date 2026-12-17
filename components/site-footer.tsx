import Link from 'next/link'
import { Logo } from '@/components/logo'

const COLUMNS = [
  {
    title: 'Платформа',
    links: [
      { href: '/tournaments', label: 'Турниры' },
      { href: '/teams', label: 'Команды' },
      { href: '/players', label: 'Игроки' },
      { href: '/leaderboard', label: 'Рейтинг' },
    ],
  },
  {
    title: 'Информация',
    links: [
      { href: '/rules', label: 'Правила платформы' },
      { href: '/faq', label: 'Частые вопросы' },
      { href: '/support', label: 'Поддержка' },
    ],
  },
]

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-card/40">
      <div className="mx-auto flex max-w-7xl flex-col gap-10 px-4 py-12 md:flex-row md:justify-between md:px-6">
        <div className="flex max-w-xs flex-col gap-4">
          <Logo />
          <p className="text-sm leading-relaxed text-muted-foreground">
            Киберспортивная платформа сообщества Standoff 2. Турниры, команды и рейтинги — в одном месте.
          </p>
        </div>
        <div className="flex flex-wrap gap-12 sm:gap-16">
          {COLUMNS.map((col) => (
            <div key={col.title} className="flex flex-col gap-3">
              <h2 className="text-sm text-foreground">{col.title}</h2>
              <ul className="flex flex-col gap-2">
                {col.links.map((l) => (
                  <li key={`${l.href}-${l.label}`}>
                    <Link href={l.href} className="text-sm text-muted-foreground transition-colors hover:text-primary">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
      <div className="border-t border-border">
        <p className="mx-auto max-w-7xl px-4 py-5 text-xs text-muted-foreground md:px-6">
          {'© '}
          {new Date().getFullYear()}
          {' 1465 ARENA. Фан-платформа сообщества, не связана с разработчиком игры.'}
        </p>
      </div>
    </footer>
  )
}

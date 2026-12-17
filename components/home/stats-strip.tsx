const ITEMS = [
  { key: 'players', label: 'Игроков' },
  { key: 'teams', label: 'Команд' },
  { key: 'tournaments', label: 'Турниров' },
  { key: 'matches', label: 'Сыграно матчей' },
] as const

export function StatsStrip({ stats }: { stats: Record<(typeof ITEMS)[number]['key'], number> }) {
  return (
    <section aria-label="Статистика платформы" className="border-b border-border bg-card/40">
      <dl className="mx-auto grid max-w-7xl grid-cols-2 md:grid-cols-4">
        {ITEMS.map((item, i) => (
          <div
            key={item.key}
            className="flex flex-col gap-1 border-border px-4 py-8 md:px-6 [&:not(:last-child)]:border-r max-md:[&:nth-child(2)]:border-r-0 max-md:[&:nth-child(-n+2)]:border-b"
          >
            <dt className="order-2 text-xs font-semibold tracking-[0.2em] text-muted-foreground uppercase">{item.label}</dt>
            <dd className="order-1 font-display text-4xl md:text-5xl">
              {stats[item.key].toLocaleString('ru-RU')}
              {i === 0 && <span className="text-primary">+</span>}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

import { LinkButton } from '@/components/blocks'
import { ArrowRight, Users } from 'lucide-react'

export function Hero() {
  return (
    <section className="relative isolate overflow-hidden border-b border-border">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/hero.png"
        alt=""
        className="absolute inset-0 -z-20 size-full object-cover object-center opacity-60"
      />
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-background via-background/85 to-background/20" />
      <div className="absolute inset-x-0 bottom-0 -z-10 h-40 bg-gradient-to-t from-background to-transparent" />
      <div className="mx-auto flex min-h-[78svh] max-w-7xl flex-col justify-center gap-8 px-4 py-20 md:px-6">
        <span className="animate-rise inline-flex w-fit items-center gap-2 rounded-full border border-primary/40 bg-primary/10 px-3 py-1 text-xs font-bold tracking-[0.25em] text-primary uppercase">
          <span className="size-1.5 animate-pulse rounded-full bg-primary" aria-hidden="true" />
          Киберспорт Standoff 2
        </span>
        <h1
          className="animate-rise max-w-4xl text-5xl leading-[0.95] text-balance sm:text-6xl lg:text-8xl"
          style={{ animationDelay: '80ms' }}
        >
          ТВОЯ АРЕНА.
          <br />
          ТВОЯ КОМАНДА.
          <br />
          <span className="text-primary">ТВОЯ ПОБЕДА.</span>
        </h1>
        <p
          className="animate-rise max-w-xl text-lg leading-relaxed text-pretty text-muted-foreground"
          style={{ animationDelay: '160ms' }}
        >
          Турнирная платформа сообщества Standoff 2: собирай состав, регистрируйся на турниры, проходи сетку и
          забирай титул чемпиона.
        </p>
        <div className="animate-rise flex flex-col gap-3 sm:flex-row" style={{ animationDelay: '240ms' }}>
          <LinkButton href="/tournaments" className="h-12 px-6 text-base">
            Участвовать в турнире
            <ArrowRight className="size-4" aria-hidden="true" />
          </LinkButton>
          <LinkButton href="/teams/new" variant="outline" className="h-12 px-6 text-base">
            <Users className="size-4" aria-hidden="true" />
            Создать команду
          </LinkButton>
        </div>
      </div>
    </section>
  )
}

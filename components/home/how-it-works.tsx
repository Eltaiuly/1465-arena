import { LinkButton } from '@/components/blocks'

const STEPS = [
  { title: 'Регистрация', text: 'Создайте аккаунт и укажите игровой ник и ID в Standoff 2.' },
  { title: 'Команда', text: 'Соберите 5 основных игроков и до 2 запасных, назначьте капитана.' },
  { title: 'Заявка', text: 'Капитан регистрирует команду на турнир и подтверждает правила.' },
  { title: 'Сетка', text: 'После одобрения команда попадает в сетку. Побеждайте и проходите дальше.' },
]

export function HowItWorks() {
  return (
    <section className="border-t border-border">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-16 md:px-6 lg:grid-cols-[1fr_2fr]">
        <div className="flex flex-col gap-4">
          <span className="text-xs font-bold tracking-[0.3em] text-primary uppercase">Путь к титулу</span>
          <h2 className="text-3xl text-balance md:text-4xl">Как попасть на турнир</h2>
          <p className="leading-relaxed text-muted-foreground">
            Четыре шага от регистрации до первого матча в сетке. Все результаты подтверждаются администраторами.
          </p>
          <LinkButton href="/auth/sign-up" className="w-fit">Начать сейчас</LinkButton>
        </div>
        <ol className="grid gap-4 sm:grid-cols-2">
          {STEPS.map((s, i) => (
            <li key={s.title} className="glass clip-corner flex flex-col gap-3 rounded-xl p-6">
              <span className="font-display text-sm text-primary">Шаг {i + 1}</span>
              <h3 className="text-xl">{s.title}</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">{s.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

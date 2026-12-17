import type { Metadata } from 'next'
import { Container, LinkButton, PageHeader, Panel } from '@/components/blocks'

export const metadata: Metadata = { title: 'Частые вопросы' }

const items = [
  ['Как создать команду?', 'Зарегистрируйтесь, заполните игровой ник и ID, откройте раздел «Команды» и нажмите «Создать команду».'],
  ['Как пригласить игроков?', 'Откройте страницу своей команды и используйте форму приглашения по логину игрока.'],
  ['Кто может подать заявку на турнир?', 'Капитан команды. В основном составе должно быть пять активных игроков с заполненными игровыми данными.'],
  ['Когда заявка будет подтверждена?', 'После проверки администратором. Статус заявки появится на странице турнира и в личном кабинете.'],
  ['Как связаться с администрацией?', 'Отправьте сообщение через форму на странице поддержки — администраторы видят все обращения в панели управления.'],
]

export default function FAQPage() {
  return (
    <Container>
      <PageHeader eyebrow="Помощь" title="Частые вопросы" description="Краткие ответы о профилях, командах и турнирах.">
        <LinkButton href="/support">Написать в поддержку</LinkButton>
      </PageHeader>
      <div className="mt-8 flex flex-col gap-3">
        {items.map(([q, a]) => (
          <Panel key={q}>
            <h2 className="font-bold">{q}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{a}</p>
          </Panel>
        ))}
      </div>
    </Container>
  )
}

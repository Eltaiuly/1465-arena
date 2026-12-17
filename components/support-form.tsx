'use client'

import { useActionState } from 'react'
import { submitSupportAction } from '@/lib/actions/support'
import { Field, FormAlert, SubmitButton, inputClass, useActionToast } from '@/components/form'

const TOPIC_OPTIONS = [
  ['account', 'Аккаунт и профиль'],
  ['team', 'Команда и состав'],
  ['tournament', 'Турниры и матчи'],
  ['bug', 'Ошибка на сайте'],
  ['other', 'Другое'],
] as const

export function SupportForm({ defaultName = '', defaultEmail = '' }: { defaultName?: string; defaultEmail?: string }) {
  const [state, action] = useActionState(submitSupportAction, null)
  useActionToast(state)
  const fe = state?.fieldErrors ?? {}

  if (state?.success) {
    return (
      <div className="flex flex-col gap-4">
        <FormAlert state={state} />
        <p className="text-sm text-muted-foreground">
          Ответ может быть отправлен на указанный вами email или в уведомления внутри платформы.
        </p>
      </div>
    )
  }

  return (
    <form action={action} className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Ваше имя или ник" htmlFor="support-name" error={fe.name}>
          <input id="support-name" name="name" required minLength={2} maxLength={60} defaultValue={defaultName} className={inputClass} aria-invalid={!!fe.name} />
        </Field>
        <Field label="Email для связи" htmlFor="support-email" error={fe.email}>
          <input id="support-email" name="email" type="email" required maxLength={120} defaultValue={defaultEmail} className={inputClass} aria-invalid={!!fe.email} />
        </Field>
      </div>
      <Field label="Тема обращения" htmlFor="support-topic" error={fe.topic}>
        <select id="support-topic" name="topic" className={inputClass} defaultValue="tournament">
          {TOPIC_OPTIONS.map(([val, label]) => (
            <option key={val} value={val}>{label}</option>
          ))}
        </select>
      </Field>
      <Field label="Сообщение" htmlFor="support-message" error={fe.message} hint="От 10 до 2000 символов">
        <textarea
          id="support-message"
          name="message"
          required
          minLength={10}
          maxLength={2000}
          rows={5}
          placeholder="Подробно опишите вопрос, название турнира или команды..."
          className={`${inputClass} h-auto py-2.5`}
          aria-invalid={!!fe.message}
        />
      </Field>
      <FormAlert state={state} />
      <SubmitButton className="w-fit" pendingText="Отправка...">Отправить обращение</SubmitButton>
    </form>
  )
}

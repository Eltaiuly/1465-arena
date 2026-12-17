'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import type { ActionState } from '@/lib/types'

const TOPICS = ['account', 'team', 'tournament', 'bug', 'other'] as const

export async function submitSupportAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const get = (k: string) => String(formData.get(k) ?? '').trim()
  const name = get('name')
  const email = get('email')
  const topic = get('topic')
  const message = get('message')

  const fieldErrors: Record<string, string> = {}
  if (name.length < 2 || name.length > 60) fieldErrors.name = 'Имя должно быть от 2 до 60 символов'
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.length > 120) fieldErrors.email = 'Введите корректный email'
  if (!TOPICS.includes(topic as (typeof TOPICS)[number])) fieldErrors.topic = 'Выберите тему обращения'
  if (message.length < 10 || message.length > 2000) fieldErrors.message = 'Сообщение должно быть от 10 до 2000 символов'
  if (Object.keys(fieldErrors).length) return { error: 'Проверьте правильность заполнения полей', fieldErrors }

  const supabase = await createClient()
  const { error } = await supabase.from('support_messages').insert({
    name,
    email,
    topic,
    message,
  })
  if (error) return { error: 'Не удалось отправить обращение. Попробуйте ещё раз.' }

  revalidatePath('/admin')
  return { success: 'Обращение отправлено! Администрация рассмотрит его в ближайшее время.' }
}

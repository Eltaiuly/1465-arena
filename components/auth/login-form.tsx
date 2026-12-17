'use client'

import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { Field, inputClass } from '@/components/form'

function safeNext(value: string | null) {
  if (!value || !value.startsWith('/') || value.startsWith('//')) return '/dashboard'
  return value
}

export function LoginForm() {
  const router = useRouter()
  const params = useSearchParams()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return setError('Введите корректный email')
    if (password.length < 6) return setError('Пароль должен содержать минимум 6 символов')
    setLoading(true)
    const supabase = createClient()
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    setLoading(false)
    if (error) {
      if (error.code === 'email_not_confirmed') {
        setError('Email не подтверждён. Проверьте почту и перейдите по ссылке из письма.')
      } else if (error.status === 429) {
        setError('Слишком много попыток. Подождите немного и попробуйте снова.')
      } else if (error.status === 400) {
        setError('Неверный email или пароль')
      } else {
        setError('Не удалось войти. Попробуйте позже.')
      }
      return
    }
    toast.success('С возвращением на арену!')
    router.push(safeNext(params.get('next')))
    router.refresh()
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
      <Field label="Email" htmlFor="email">
        <input
          id="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={inputClass}
          placeholder="player@mail.ru"
        />
      </Field>
      <Field label="Пароль" htmlFor="password">
        <input
          id="password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className={inputClass}
        />
      </Field>
      <div className="flex justify-end">
        <Link href="/auth/forgot-password" className="text-xs font-semibold text-primary hover:underline">
          Забыли пароль?
        </Link>
      </div>
      {error && (
        <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={loading}
        className="flex h-11 items-center justify-center gap-2 rounded-lg bg-primary font-bold text-primary-foreground transition-colors hover:bg-primary/85 disabled:opacity-60"
      >
        {loading && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
        {loading ? 'Вход...' : 'Войти'}
      </button>
      <p className="text-center text-sm text-muted-foreground">
        {'Нет аккаунта? '}
        <Link href="/auth/sign-up" className="font-semibold text-primary hover:underline">
          Зарегистрироваться
        </Link>
      </p>
    </form>
  )
}

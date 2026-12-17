'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { Field, inputClass } from '@/components/form'
import { COUNTRIES, GAME_ROLES } from '@/lib/labels'

type Errors = Partial<Record<'username' | 'email' | 'password' | 'confirm' | 'nickname' | 'player_id' | 'form', string>>

export function SignUpForm() {
  const router = useRouter()
  const [errors, setErrors] = useState<Errors>({})
  const [loading, setLoading] = useState(false)

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const v = (k: string) => String(fd.get(k) ?? '').trim()
    const data = {
      username: v('username'),
      email: v('email'),
      password: String(fd.get('password') ?? ''),
      confirm: String(fd.get('confirm') ?? ''),
      nickname: v('nickname'),
      player_id: v('player_id'),
      country: v('country'),
      game_role: v('game_role'),
    }
    const next: Errors = {}
    if (!/^[A-Za-z0-9_]{3,20}$/.test(data.username))
      next.username = 'От 3 до 20 символов: латинские буквы, цифры и _'
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(data.email)) next.email = 'Введите корректный email'
    if (data.password.length < 8) next.password = 'Минимум 8 символов'
    else if (!/[A-Za-zА-Яа-я]/.test(data.password) || !/\d/.test(data.password))
      next.password = 'Пароль должен содержать буквы и цифры'
    if (data.password !== data.confirm) next.confirm = 'Пароли не совпадают'
    if (!data.nickname || data.nickname.length > 32) next.nickname = 'Укажите игровой ник (до 32 символов)'
    if (!/^\d{5,12}$/.test(data.player_id)) next.player_id = 'ID должен состоять из 5–12 цифр'
    setErrors(next)
    if (Object.keys(next).length) return

    setLoading(true)
    const supabase = createClient()
    const { data: taken } = await supabase
      .from('profiles')
      .select('id')
      .ilike('username', data.username.replace(/_/g, '\\_'))
      .maybeSingle()
    if (taken) {
      setLoading(false)
      setErrors({ username: 'Этот логин уже занят' })
      return
    }

    const { data: authData, error } = await supabase.auth.signUp({
      email: data.email,
      password: data.password,
      options: {
        emailRedirectTo:
          process.env.NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL ?? `${window.location.origin}/auth/callback`,
        data: {
          username: data.username,
          nickname: data.nickname,
          player_id: data.player_id,
          country: data.country || null,
          game_role: data.game_role || null,
        },
      },
    })
    setLoading(false)
    if (error) {
      if (error.code === 'weak_password') setErrors({ password: 'Пароль слишком простой. Придумайте надёжнее.' })
      else if (error.code === 'user_already_exists' || error.code === 'email_exists')
        setErrors({ email: 'Этот email уже зарегистрирован' })
      else if (error.status === 429) setErrors({ form: 'Слишком много попыток. Попробуйте позже.' })
      else if (error.code === 'email_address_invalid') setErrors({ email: 'Этот email не принимается. Укажите другой.' })
      else setErrors({ form: 'Не удалось создать аккаунт. Проверьте данные и попробуйте снова.' })
      return
    }
    if (authData.session) {
      toast.success('Аккаунт создан! Добро пожаловать на арену.')
      router.push('/dashboard')
      router.refresh()
      return
    }
    router.push('/auth/sign-up-success')
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Логин" htmlFor="username" error={errors.username} hint="Уникальное имя на платформе" className="sm:col-span-2">
          <input id="username" name="username" autoComplete="username" className={inputClass} aria-invalid={!!errors.username} placeholder="sniper_king" />
        </Field>
        <Field label="Email" htmlFor="email" error={errors.email} className="sm:col-span-2">
          <input id="email" name="email" type="email" autoComplete="email" className={inputClass} aria-invalid={!!errors.email} placeholder="player@mail.ru" />
        </Field>
        <Field label="Пароль" htmlFor="password" error={errors.password}>
          <input id="password" name="password" type="password" autoComplete="new-password" className={inputClass} aria-invalid={!!errors.password} />
        </Field>
        <Field label="Повторите пароль" htmlFor="confirm" error={errors.confirm}>
          <input id="confirm" name="confirm" type="password" autoComplete="new-password" className={inputClass} aria-invalid={!!errors.confirm} />
        </Field>
        <Field label="Ник в Standoff 2" htmlFor="nickname" error={errors.nickname}>
          <input id="nickname" name="nickname" className={inputClass} aria-invalid={!!errors.nickname} maxLength={32} />
        </Field>
        <Field label="ID игрока" htmlFor="player_id" error={errors.player_id}>
          <input id="player_id" name="player_id" inputMode="numeric" className={inputClass} aria-invalid={!!errors.player_id} placeholder="12345678" />
        </Field>
        <Field label="Страна" htmlFor="country">
          <select id="country" name="country" className={inputClass} defaultValue="">
            <option value="">Не указана</option>
            {COUNTRIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </Field>
        <Field label="Предпочитаемая роль" htmlFor="game_role">
          <select id="game_role" name="game_role" className={inputClass} defaultValue="">
            <option value="">Не указана</option>
            {Object.entries(GAME_ROLES).map(([k, label]) => (
              <option key={k} value={k}>{label}</option>
            ))}
          </select>
        </Field>
      </div>
      {errors.form && (
        <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {errors.form}
        </p>
      )}
      <button
        type="submit"
        disabled={loading}
        className="flex h-11 items-center justify-center gap-2 rounded-lg bg-primary font-bold text-primary-foreground transition-colors hover:bg-primary/85 disabled:opacity-60"
      >
        {loading && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
        {loading ? 'Создаём аккаунт...' : 'Создать аккаунт'}
      </button>
      <p className="text-center text-xs leading-relaxed text-muted-foreground">
        {'Регистрируясь, вы принимаете '}
        <Link href="/rules" className="text-primary hover:underline">правила платформы</Link>.
      </p>
      <p className="text-center text-sm text-muted-foreground">
        {'Уже есть аккаунт? '}
        <Link href="/auth/login" className="font-semibold text-primary hover:underline">Войти</Link>
      </p>
    </form>
  )
}

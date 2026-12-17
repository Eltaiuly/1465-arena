'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import type { ActionState } from '@/lib/types'
import { COUNTRIES, GAME_ROLES } from '@/lib/labels'

function storageUrl(value: string, bucket: string) {
  if (!value) return null
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL
  if (!base || !value.startsWith(`${base}/storage/v1/object/public/${bucket}/`)) return undefined
  return value
}

export async function updateProfileAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Требуется авторизация' }

  const get = (k: string) => String(formData.get(k) ?? '').trim()
  const username = get('username')
  const nickname = get('nickname')
  const player_id = get('player_id')
  const country = get('country')
  const game_role = get('game_role')
  const bio = get('bio')
  const avatar = storageUrl(get('avatar_url'), 'avatars')

  const fieldErrors: Record<string, string> = {}
  if (!/^[A-Za-z0-9_]{3,20}$/.test(username)) fieldErrors.username = 'От 3 до 20 символов: латиница, цифры и _'
  if (!nickname || nickname.length > 32) fieldErrors.nickname = 'Укажите ник (до 32 символов)'
  if (!/^\d{5,12}$/.test(player_id)) fieldErrors.player_id = 'ID — от 5 до 12 цифр'
  if (country && !COUNTRIES.includes(country)) fieldErrors.country = 'Выберите страну из списка'
  if (game_role && !(game_role in GAME_ROLES)) fieldErrors.game_role = 'Недопустимая роль'
  if (bio.length > 300) fieldErrors.bio = 'Максимум 300 символов'
  if (avatar === undefined) fieldErrors.avatar_url = 'Недопустимый адрес изображения'
  if (Object.keys(fieldErrors).length) return { error: 'Проверьте правильность заполнения полей', fieldErrors }

  const { data: current } = await supabase
    .from('profiles')
    .select('avatar_url')
    .eq('id', user.id)
    .maybeSingle()

  const { data: taken } = await supabase
    .from('profiles')
    .select('id')
    .ilike('username', username.replace(/_/g, '\\_'))
    .neq('id', user.id)
    .maybeSingle()
  if (taken) return { error: 'Этот логин уже занят', fieldErrors: { username: 'Логин занят' } }

  const { error } = await supabase
    .from('profiles')
    .update({
      username,
      nickname,
      player_id,
      country: country || null,
      game_role: game_role || null,
      bio: bio || null,
      avatar_url: avatar ?? null,
    })
    .eq('id', user.id)
  if (error) return { error: 'Не удалось сохранить профиль. Попробуйте ещё раз.' }

  const base = process.env.NEXT_PUBLIC_SUPABASE_URL
  const prefix = base ? `${base}/storage/v1/object/public/avatars/` : ''
  if (prefix && current?.avatar_url && current.avatar_url !== avatar && current.avatar_url.startsWith(prefix)) {
    const oldPath = current.avatar_url.slice(prefix.length)
    if (oldPath) await supabase.storage.from('avatars').remove([oldPath])
  }

  revalidatePath('/', 'layout')
  return { success: 'Профиль сохранён' }
}

export async function respondInviteAction(teamId: string, accept: boolean): Promise<ActionState> {
  const supabase = await createClient()
  const { error } = await supabase.rpc('respond_invite', { p_team_id: teamId, p_accept: accept })
  if (error) return { error: error.message }
  revalidatePath('/', 'layout')
  return { success: accept ? 'Вы вступили в команду' : 'Приглашение отклонено' }
}

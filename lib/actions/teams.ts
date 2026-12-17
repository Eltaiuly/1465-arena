'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import type { ActionState } from '@/lib/types'

const UUID = /^[0-9a-f-]{36}$/i

function logoUrl(value: string) {
  if (!value) return ''
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL
  if (!base || !value.startsWith(`${base}/storage/v1/object/public/team-logos/`)) return null
  return value
}

function validateTeam(formData: FormData) {
  const name = String(formData.get('name') ?? '').trim()
  const tag = String(formData.get('tag') ?? '').trim().toUpperCase()
  const description = String(formData.get('description') ?? '').trim()
  const logo = logoUrl(String(formData.get('logo_url') ?? '').trim())
  const fieldErrors: Record<string, string> = {}
  if (name.length < 3 || name.length > 32) fieldErrors.name = 'Название — от 3 до 32 символов'
  if (!/^[A-Z0-9]{2,5}$/.test(tag)) fieldErrors.tag = 'Тег — от 2 до 5 латинских букв или цифр'
  if (description.length > 500) fieldErrors.description = 'Максимум 500 символов'
  if (logo === null) fieldErrors.logo_url = 'Недопустимый адрес логотипа'
  return { name, tag, description, logo: logo ?? '', fieldErrors }
}

export async function createTeamAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const supabase = await createClient()
  const v = validateTeam(formData)
  if (Object.keys(v.fieldErrors).length) return { error: 'Проверьте поля формы', fieldErrors: v.fieldErrors }
  const { data, error } = await supabase.rpc('create_team', {
    p_name: v.name,
    p_tag: v.tag,
    p_description: v.description,
    p_logo_url: v.logo,
  })
  if (error) return { error: error.message }
  revalidatePath('/', 'layout')
  redirect(`/teams/${data}`)
}

export async function updateTeamAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const teamId = String(formData.get('team_id') ?? '')
  if (!UUID.test(teamId)) return { error: 'Некорректная команда' }
  const v = validateTeam(formData)
  if (Object.keys(v.fieldErrors).length) return { error: 'Проверьте поля формы', fieldErrors: v.fieldErrors }
  const supabase = await createClient()
  const { data: oldTeam } = await supabase.from('teams').select('logo_url').eq('id', teamId).maybeSingle()
  const { data: dup } = await supabase.from('teams').select('id').ilike('name', v.name.replace(/[%_\\]/g, '\\$&')).neq('id', teamId).maybeSingle()
  if (dup) return { error: 'Команда с таким названием уже существует', fieldErrors: { name: 'Название занято' } }
  const { data, error } = await supabase
    .from('teams')
    .update({ name: v.name, tag: v.tag, description: v.description || null, logo_url: v.logo || null })
    .eq('id', teamId)
    .select('id')
  if (error) return { error: 'Не удалось сохранить изменения' }
  if (!data?.length) return { error: 'Редактировать команду может только капитан' }
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL
  const prefix = base ? `${base}/storage/v1/object/public/team-logos/` : ''
  if (prefix && oldTeam?.logo_url && oldTeam.logo_url !== (v.logo || null) && oldTeam.logo_url.startsWith(prefix)) {
    const oldPath = oldTeam.logo_url.slice(prefix.length)
    if (oldPath) await supabase.storage.from('team-logos').remove([oldPath])
  }
  revalidatePath(`/teams/${teamId}`)
  return { success: 'Команда обновлена' }
}

export async function invitePlayerAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const teamId = String(formData.get('team_id') ?? '')
  const username = String(formData.get('username') ?? '').trim()
  const role = String(formData.get('role') ?? 'player')
  if (!UUID.test(teamId)) return { error: 'Некорректная команда' }
  if (!/^[A-Za-z0-9_]{3,20}$/.test(username)) return { error: 'Введите корректный логин игрока' }
  const supabase = await createClient()
  const { error } = await supabase.rpc('invite_player', { p_team_id: teamId, p_username: username, p_role: role })
  if (error) return { error: error.message }
  revalidatePath(`/teams/${teamId}`)
  return { success: `Приглашение отправлено игроку ${username}` }
}

export async function removeMemberAction(teamId: string, userId: string): Promise<ActionState> {
  if (!UUID.test(teamId) || !UUID.test(userId)) return { error: 'Некорректные данные' }
  const supabase = await createClient()
  const { data, error } = await supabase.from('team_members').delete().eq('team_id', teamId).eq('user_id', userId).select('user_id')
  if (error || !data?.length) return { error: 'Не удалось удалить игрока' }
  revalidatePath('/', 'layout')
  return { success: 'Игрок удалён из команды' }
}

export async function leaveTeamAction(teamId: string): Promise<ActionState> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Требуется авторизация' }
  const { data, error } = await supabase.from('team_members').delete().eq('team_id', teamId).eq('user_id', user.id).select('user_id')
  if (error || !data?.length) return { error: 'Капитан не может покинуть команду. Сначала передайте капитанство.' }
  revalidatePath('/', 'layout')
  return { success: 'Вы покинули команду' }
}

export async function setRoleAction(teamId: string, userId: string, role: string): Promise<ActionState> {
  const supabase = await createClient()
  const { error } = await supabase.rpc('set_member_role', { p_team_id: teamId, p_user_id: userId, p_role: role })
  if (error) return { error: error.message }
  revalidatePath(`/teams/${teamId}`)
  return { success: 'Роль изменена' }
}

export async function transferCaptainAction(teamId: string, userId: string): Promise<ActionState> {
  const supabase = await createClient()
  const { error } = await supabase.rpc('transfer_captain', { p_team_id: teamId, p_user_id: userId })
  if (error) return { error: error.message }
  revalidatePath(`/teams/${teamId}`)
  return { success: 'Капитан назначен' }
}

export async function deleteTeamAction(teamId: string): Promise<ActionState> {
  const supabase = await createClient()
  const { data, error } = await supabase.from('teams').delete().eq('id', teamId).select('id')
  if (error) return { error: 'Нельзя удалить команду, участвующую в турнирах' }
  if (!data?.length) return { error: 'Удалить команду может только капитан' }
  revalidatePath('/', 'layout')
  redirect('/teams')
}

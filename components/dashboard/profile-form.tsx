'use client'

import { useActionState } from 'react'
import { updateProfileAction } from '@/lib/actions/profile'
import { Field, FormAlert, SubmitButton, inputClass, useActionToast } from '@/components/form'
import { ImageUpload } from '@/components/image-upload'
import { COUNTRIES, GAME_ROLES } from '@/lib/labels'
import type { Profile } from '@/lib/types'

export function ProfileForm({ profile }: { profile: Profile }) {
  const [state, action] = useActionState(updateProfileAction, null)
  useActionToast(state)
  const fe = state?.fieldErrors ?? {}

  return (
    <form action={action} className="flex flex-col gap-5">
      <ImageUpload bucket="avatars" folder={profile.id} name="avatar_url" defaultUrl={profile.avatar_url} label="Загрузить аватар" />
      {fe.avatar_url && <p className="text-xs text-destructive">{fe.avatar_url}</p>}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Логин" htmlFor="username" error={fe.username}>
          <input id="username" name="username" defaultValue={profile.username} className={inputClass} aria-invalid={!!fe.username} />
        </Field>
        <Field label="Ник в Standoff 2" htmlFor="nickname" error={fe.nickname}>
          <input id="nickname" name="nickname" defaultValue={profile.nickname ?? ''} maxLength={32} className={inputClass} aria-invalid={!!fe.nickname} />
        </Field>
        <Field label="ID игрока" htmlFor="player_id" error={fe.player_id}>
          <input id="player_id" name="player_id" inputMode="numeric" defaultValue={profile.player_id ?? ''} className={inputClass} aria-invalid={!!fe.player_id} />
        </Field>
        <Field label="Страна" htmlFor="country" error={fe.country}>
          <select id="country" name="country" defaultValue={profile.country ?? ''} className={inputClass}>
            <option value="">Не указана</option>
            {COUNTRIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </Field>
        <Field label="Предпочитаемая роль" htmlFor="game_role" error={fe.game_role} className="sm:col-span-2">
          <select id="game_role" name="game_role" defaultValue={profile.game_role ?? ''} className={inputClass}>
            <option value="">Не указана</option>
            {Object.entries(GAME_ROLES).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
        </Field>
        <Field label="О себе" htmlFor="bio" error={fe.bio} hint="До 300 символов" className="sm:col-span-2">
          <textarea id="bio" name="bio" defaultValue={profile.bio ?? ''} maxLength={300} rows={3} className={`${inputClass} h-auto py-2`} />
        </Field>
      </div>
      <FormAlert state={state} />
      <SubmitButton className="w-fit">Сохранить профиль</SubmitButton>
    </form>
  )
}

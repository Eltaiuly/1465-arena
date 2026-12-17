'use client'

import { useActionState } from 'react'
import { createTeamAction, updateTeamAction } from '@/lib/actions/teams'
import { Field, FormAlert, SubmitButton, inputClass, useActionToast } from '@/components/form'
import { ImageUpload } from '@/components/image-upload'
import type { Team } from '@/lib/types'

export function TeamForm({ userId, team }: { userId: string; team?: Team }) {
  const [state, action] = useActionState(team ? updateTeamAction : createTeamAction, null)
  useActionToast(state)
  const fe = state?.fieldErrors ?? {}

  return (
    <form action={action} className="flex flex-col gap-5">
      {team && <input type="hidden" name="team_id" value={team.id} />}
      <ImageUpload bucket="team-logos" folder={userId} name="logo_url" defaultUrl={team?.logo_url} label="Загрузить логотип" />
      {fe.logo_url && <p className="text-xs text-destructive">{fe.logo_url}</p>}
      <div className="grid gap-4 sm:grid-cols-[2fr_1fr]">
        <Field label="Название команды" htmlFor="name" error={fe.name}>
          <input id="name" name="name" required minLength={3} maxLength={32} defaultValue={team?.name} className={inputClass} aria-invalid={!!fe.name} />
        </Field>
        <Field label="Тег" htmlFor="tag" error={fe.tag} hint="2–5 символов, напр. ARN">
          <input id="tag" name="tag" required minLength={2} maxLength={5} defaultValue={team?.tag} className={`${inputClass} uppercase`} aria-invalid={!!fe.tag} />
        </Field>
      </div>
      <Field label="Описание" htmlFor="description" error={fe.description} hint="До 500 символов">
        <textarea id="description" name="description" rows={4} maxLength={500} defaultValue={team?.description ?? ''} className={`${inputClass} h-auto py-2`} />
      </Field>
      <FormAlert state={state} />
      <SubmitButton className="w-fit" pendingText={team ? 'Сохранение...' : 'Создание...'}>
        {team ? 'Сохранить изменения' : 'Создать команду'}
      </SubmitButton>
    </form>
  )
}

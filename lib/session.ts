import 'server-only'
import { cache } from 'react'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import type { Profile } from '@/lib/types'

export const getSession = cache(async () => {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { supabase, user: null, profile: null as Profile | null }
  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .maybeSingle<Profile>()
  return { supabase, user, profile: profile ?? null }
})

export async function requireUser(next = '/dashboard') {
  const session = await getSession()
  if (!session.user || !session.profile) redirect(`/auth/login?next=${encodeURIComponent(next)}`)
  return session as typeof session & { user: NonNullable<typeof session.user>; profile: Profile }
}

export async function requireAdmin() {
  const session = await requireUser('/admin')
  if (!session.profile.is_admin) redirect('/admin/access')
  return session
}

'use server'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
export async function claimAdminAction() {
 const supabase=await createClient()
 const {data:{user}}=await supabase.auth.getUser()
 if(!user) redirect('/auth/login?next=/admin/setup')
 const {data:hasAdmin,error:checkError}=await supabase.rpc('has_admin')
 if(checkError) redirect('/admin/setup?error=Сначала примените SQL-схему Supabase')
 if(hasAdmin) redirect('/admin/access')
 const {data,error}=await supabase.rpc('claim_first_admin')
 if(error || !data) redirect('/admin/setup?error=Не удалось назначить администратора')
 redirect('/admin?success=Вы назначены первым администратором')
}

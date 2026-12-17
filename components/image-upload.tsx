'use client'

import { useRef, useState } from 'react'
import { ImageUp, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'

const MIME = ['image/png', 'image/jpeg', 'image/webp']

/**
 * Uploads to Supabase Storage. User buckets require the first folder to be the user's id (RLS).
 * Writes the resulting public URL into a hidden input so the parent form submits it.
 */
export function ImageUpload({
  bucket,
  folder,
  name,
  defaultUrl,
  label,
  maxMb = 2,
  preview = 'square',
}: {
  bucket: 'avatars' | 'team-logos' | 'banners'
  folder: string
  name: string
  defaultUrl?: string | null
  label: string
  maxMb?: number
  preview?: 'square' | 'wide'
}) {
  const [url, setUrl] = useState(defaultUrl ?? '')
  const [loading, setLoading] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  async function onFile(file: File | undefined) {
    if (!file) return
    if (!MIME.includes(file.type)) return toast.error('Допустимы только PNG, JPG или WEBP')
    if (file.size > maxMb * 1024 * 1024) return toast.error(`Файл больше ${maxMb} МБ`)
    setLoading(true)
    const ext = file.type.split('/')[1].replace('jpeg', 'jpg')
    const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`
    const supabase = createClient()
    const { error } = await supabase.storage.from(bucket).upload(path, file, { contentType: file.type, upsert: false })
    setLoading(false)
    if (error) return toast.error('Не удалось загрузить изображение')
    const { data } = supabase.storage.from(bucket).getPublicUrl(path)
    setUrl(data.publicUrl)
    toast.success('Изображение загружено. Не забудьте сохранить изменения.')
  }

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
      <div
        className={
          preview === 'wide'
            ? 'flex aspect-[16/7] w-full max-w-56 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-secondary'
            : 'flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-secondary'
        }
      >
        {url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={url} alt="Предпросмотр" className="size-full object-cover" />
        ) : (
          <ImageUp className="size-6 text-muted-foreground" aria-hidden="true" />
        )}
      </div>
      <div className="flex flex-col gap-2">
        <input type="hidden" name={name} value={url} />
        <input
          ref={inputRef}
          type="file"
          accept={MIME.join(',')}
          className="sr-only"
          aria-label={label}
          onChange={(e) => onFile(e.target.files?.[0])}
        />
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-semibold hover:bg-secondary disabled:opacity-60"
        >
          {loading && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
          {loading ? 'Загрузка...' : label}
        </button>
        {url && (
          <button type="button" onClick={() => setUrl('')} className="w-fit text-xs text-muted-foreground hover:text-destructive">
            Удалить изображение
          </button>
        )}
        <span className="text-xs text-muted-foreground">PNG, JPG, WEBP до {maxMb} МБ</span>
      </div>
    </div>
  )
}

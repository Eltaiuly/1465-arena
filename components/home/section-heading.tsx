import Link from 'next/link'
import { ArrowRight } from 'lucide-react'

export function SectionHeading({ title, eyebrow, href, linkLabel }: { title: string; eyebrow: string; href?: string; linkLabel?: string }) {
  return (
    <div className="mb-8 flex items-end justify-between gap-4">
      <div className="flex flex-col gap-2">
        <span className="text-xs font-bold tracking-[0.3em] text-primary uppercase">{eyebrow}</span>
        <h2 className="text-2xl text-balance md:text-4xl">{title}</h2>
      </div>
      {href && (
        <Link href={href} className="group flex shrink-0 items-center gap-1 text-sm font-semibold text-muted-foreground hover:text-foreground">
          {linkLabel ?? 'Все'}
          <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
        </Link>
      )}
    </div>
  )
}

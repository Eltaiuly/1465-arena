import Link from 'next/link'
import { cn } from '@/lib/utils'

export function Logo({ className }: { className?: string }) {
  return (
    <Link href="/" className={cn('group flex items-center gap-2.5 font-display tracking-wider', className)} aria-label="1465 ARENA — на главную">
      <span aria-hidden="true" className="clip-corner flex size-10 items-center justify-center bg-primary text-[10px] font-black text-primary-foreground transition-transform group-hover:scale-105">1465</span>
      <span className="flex flex-col leading-none">
        <span className="text-base text-foreground">1465</span>
        <span className="text-[0.65rem] tracking-[0.4em] text-primary">ARENA</span>
      </span>
    </Link>
  )
}

export function AuthShell({
  title,
  description,
  children,
}: {
  title: string
  description?: string
  children: React.ReactNode
}) {
  return (
    <div className="relative flex min-h-[calc(100svh-4rem)] items-center justify-center overflow-hidden px-4 py-12">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/images/hero.png" alt="" className="absolute inset-0 size-full object-cover opacity-25" />
      <div className="absolute inset-0 bg-gradient-to-b from-background/70 via-background/90 to-background" />
      <div className="glass relative w-full max-w-md animate-rise rounded-2xl p-6 md:p-8">
        <div className="mb-6 flex flex-col gap-2">
          <h1 className="text-2xl md:text-3xl">{title}</h1>
          {description && <p className="text-sm leading-relaxed text-muted-foreground">{description}</p>}
        </div>
        {children}
      </div>
    </div>
  )
}

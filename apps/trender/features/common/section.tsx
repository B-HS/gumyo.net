import Link from 'next/link'
import type { FC, PropsWithChildren } from 'react'
import { cn } from '@lib/utils'

type SectionProps = PropsWithChildren<{ title: string; note?: string; href?: string; lang?: string; className?: string }>

export const Section: FC<SectionProps> = ({ title, note, href, lang, className, children }) => (
    <section lang={lang} className={cn('flex min-w-0 flex-col border-b border-border bg-card', className)}>
        <header className='flex h-nav-item shrink-0 items-center justify-between gap-2 border-b border-border px-3'>
            <h2 className='text-xs font-semibold'>{title}</h2>
            {note && <span className='text-2xs text-muted-foreground'>{note}</span>}
            {href && (
                <Link href={href} className='text-2xs text-muted-foreground hover:text-foreground'>
                    더보기
                </Link>
            )}
        </header>
        {children}
    </section>
)

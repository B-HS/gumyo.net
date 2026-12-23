import type { FC, PropsWithChildren } from 'react'

type ViewerSectionProps = PropsWithChildren<{
    title: string
    note?: string
}>

export const ViewerSection: FC<ViewerSectionProps> = ({ title, note, children }) => (
    <section className='flex flex-col gap-px bg-seam'>
        <div className='flex h-9 items-center justify-between gap-3 bg-card px-3'>
            <h2 className='truncate text-xs font-semibold'>{title}</h2>
            {note !== undefined && <span className='shrink-0 font-mono text-2xs text-muted-foreground tabular-nums'>{note}</span>}
        </div>
        {children}
    </section>
)

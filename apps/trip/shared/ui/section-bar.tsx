import type { FC, PropsWithChildren } from 'react'

export type SectionBarProps = PropsWithChildren<{
    title: string
    count?: number
    description?: string
}>

export const SectionBar: FC<SectionBarProps> = ({ title, count, description, children }) => (
    <div className='flex min-h-9 items-stretch gap-px bg-seam'>
        <div className='flex min-w-0 flex-1 items-center justify-between gap-3 bg-background px-3 py-2'>
            <h2 className='flex shrink-0 items-center gap-2 text-xs font-semibold'>
                {title}
                {count !== undefined && <span className='font-mono font-normal text-muted-foreground tabular-nums'>{count}</span>}
            </h2>
            {description !== undefined && <p className='min-w-0 truncate text-2xs text-muted-foreground'>{description}</p>}
        </div>
        {children}
    </div>
)

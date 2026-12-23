import type { FC, PropsWithChildren } from 'react'

export type PageBarProps = PropsWithChildren<{
    title: string
    description?: string
}>

export const PageBar: FC<PageBarProps> = ({ title, description, children }) => (
    <header className='sticky top-(--page-bar-top) z-20 flex h-header-mobile shrink-0 items-stretch gap-px bg-seam shadow-[0_1px_0_0_var(--seam)] md:h-header print:hidden'>
        <div className='flex min-w-0 items-center bg-background px-3'>
            <h1 className='truncate text-sm font-semibold tracking-tight'>{title}</h1>
        </div>
        <div className='hidden min-w-0 flex-1 items-center bg-background px-3 md:flex'>
            {description !== undefined && <p className='truncate text-xs text-muted-foreground'>{description}</p>}
        </div>
        <div aria-hidden className='min-w-0 flex-1 bg-background md:hidden' />
        {children}
    </header>
)

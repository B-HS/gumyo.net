import type { FC, PropsWithChildren } from 'react'

type PageNoticeProps = PropsWithChildren<{
    title: string
    description?: string
}>

export const PageNotice: FC<PageNoticeProps> = ({ title, description, children }) => (
    <main className='flex min-h-dvh items-center justify-center p-3 sm:p-4'>
        <div className='flex min-h-64 max-w-xl flex-col items-center justify-center gap-2.5 p-6 text-center text-balance'>
            <h1 className='text-sm font-semibold text-foreground'>{title}</h1>
            {description && <p className='max-w-xs text-xs leading-relaxed text-muted-foreground'>{description}</p>}
            {children}
        </div>
    </main>
)

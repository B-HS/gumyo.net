import { type FC, type PropsWithChildren, type ReactNode, useId } from 'react'
import { Typography } from '@sharpening/core/components/typography'
import { cn } from '@sharpening/core/lib/cn'

export type PageNoticeProps = PropsWithChildren<{
    title: string
    description?: ReactNode
    eyebrow?: string
    media?: ReactNode
    headingTag?: 'h1' | 'h2'
    role?: 'alert'
    className?: string
}>

export const PageNotice: FC<PageNoticeProps> = ({ title, description, eyebrow, media, headingTag: TitleTag = 'h1', role, className, children }) => {
    const titleId = useId()

    return (
        <section
            data-slot='page-notice'
            role={role}
            aria-labelledby={titleId}
            className={cn('flex min-h-72 flex-1 flex-col items-center justify-center gap-2.5 bg-background p-6 text-center text-balance', className)}>
            {media ? (
                <div aria-hidden='true' className='grid size-14 place-items-center text-muted-foreground [&_svg]:size-6'>
                    {media}
                </div>
            ) : null}
            {eyebrow ? (
                <Typography variant='eyebrow' className='font-mono'>
                    {eyebrow}
                </Typography>
            ) : null}
            <TitleTag id={titleId} className='text-sm font-semibold text-foreground'>
                {title}
            </TitleTag>
            {description ? (
                <Typography variant='body' className='max-w-xs text-muted-foreground'>
                    {description}
                </Typography>
            ) : null}
            {children ? <div className='mt-1 flex flex-col gap-2 sm:flex-row'>{children}</div> : null}
        </section>
    )
}

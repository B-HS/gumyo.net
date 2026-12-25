import { type FC, type PropsWithChildren, useId } from 'react'
import { Typography } from '@sharpening/core/components/typography'

type PageNoticeProps = PropsWithChildren<{ title: string; description?: string; role?: 'alert' }>

export const PageNotice: FC<PageNoticeProps> = ({ title, description, role, children }) => {
    const titleId = useId()

    return (
        <section
            role={role}
            aria-labelledby={titleId}
            className='flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center text-balance'>
            <Typography variant='h1' id={titleId}>
                {title}
            </Typography>
            {description ? <Typography variant='muted'>{description}</Typography> : null}
            {children ? <div className='flex flex-wrap justify-center gap-2'>{children}</div> : null}
        </section>
    )
}

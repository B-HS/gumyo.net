import { type FC, type PropsWithChildren, useId } from 'react'
import { Typography } from '@sharpening/core/components/typography'

type AuthCardProps = PropsWithChildren<{ title: string; description: string }>

export const AuthCard: FC<AuthCardProps> = ({ title, description, children }) => {
    const titleId = useId()

    return (
        <div className='flex flex-1 items-start justify-center p-3 md:items-center'>
            <section aria-labelledby={titleId} className='flex w-full max-w-sm flex-col gap-4 border border-border bg-card p-6'>
                <div className='flex flex-col gap-1'>
                    <Typography asChild variant='h2'>
                        <h2 id={titleId}>{title}</h2>
                    </Typography>
                    <Typography variant='muted'>{description}</Typography>
                </div>
                {children}
            </section>
        </div>
    )
}

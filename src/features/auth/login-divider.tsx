import type { FC, PropsWithChildren } from 'react'
import { Separator } from '@sharpening/core/components/separator'
import { Typography } from '@sharpening/core/components/typography'

/** Line with a word in the middle, between two ways to sign in. */
export const LoginDivider: FC<PropsWithChildren> = ({ children }) => (
    <div className='flex items-center gap-3'>
        <Separator className='flex-1' />
        <Typography variant='muted' asChild>
            <span>{children}</span>
        </Typography>
        <Separator className='flex-1' />
    </div>
)

import type { FC } from 'react'
import { Typography } from '@sharpening/core/components/typography'
import { BLOG_DESCRIPTION, BLOG_NAME } from '@shared/blog/constants/owner'

type HomeIntroProps = { tagline: string }

export const HomeIntro: FC<HomeIntroProps> = ({ tagline }) => (
    <div data-slot='home-intro' className='flex flex-col gap-3 bg-card p-4 max-xl:only:col-span-full sm:p-6'>
        <Typography asChild variant='eyebrow' className='font-mono'>
            <p>BLOG</p>
        </Typography>
        <div className='flex flex-col gap-1.5'>
            <Typography variant='display'>{BLOG_NAME}</Typography>
            <p className='text-sm leading-relaxed text-foreground'>{tagline}</p>
        </div>
        <Typography variant='body' className='text-muted-foreground'>
            {BLOG_DESCRIPTION}
        </Typography>
    </div>
)

import type { FC } from 'react'
import { Typography } from '@sharpening/core/components/typography'
import { BLOG_NAME } from '@shared/blog/constants/owner'
import { SectionBar } from '@shared/ui/section-bar'
import { LOGIN_INTRO_TEXT } from '@widgets/blog/login/login-benefits.constant'

export type LoginAboutPanelProps = { tagline: string }

const TITLE_ID = 'login-about-title'

export const LoginAboutPanel: FC<LoginAboutPanelProps> = ({ tagline }) => (
    <section data-slot='login-about' aria-labelledby={TITLE_ID} className='flex min-w-0 flex-col border-t border-border bg-card'>
        <SectionBar eyebrow='ABOUT' title={BLOG_NAME} titleId={TITLE_ID} />
        <div className='flex flex-col gap-1.5 px-3.5 py-4 break-keep'>
            <p className='text-sm font-semibold text-foreground'>{tagline}</p>
            <Typography variant='body' className='text-muted-foreground'>
                {LOGIN_INTRO_TEXT}
            </Typography>
        </div>
    </section>
)

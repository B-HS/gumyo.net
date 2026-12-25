import type { FC, PropsWithChildren } from 'react'
import { Typography } from '@sharpening/core/components/typography'

export type LegalSectionProps = PropsWithChildren<{ id: string; title: string; headingTag?: 'h2' | 'h3' }>

export const LegalSection: FC<LegalSectionProps> = ({ id, title, headingTag: HeadingTag = 'h2', children }) => (
    <section data-slot='legal-section' aria-labelledby={id} className='mt-8 flex min-w-0 flex-col gap-4 first:mt-0'>
        <Typography asChild variant='h2' className='border-b border-border pb-1.5 text-lg leading-snug'>
            <HeadingTag id={id}>{title}</HeadingTag>
        </Typography>
        {children}
    </section>
)

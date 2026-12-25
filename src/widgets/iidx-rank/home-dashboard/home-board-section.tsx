import type { FC, PropsWithChildren } from 'react'
import { Typography } from '@sharpening/core/components/typography'
import { DASHBOARD_SPLIT_SECTION_CLASS_NAMES } from '@shared/iidx-rank/constants/dashboard'

type HomeBoardSectionProps = PropsWithChildren<{
    title: string
    size: keyof typeof DASHBOARD_SPLIT_SECTION_CLASS_NAMES
}>

export const HomeBoardSection: FC<HomeBoardSectionProps> = ({ title, size, children }) => (
    <section className={DASHBOARD_SPLIT_SECTION_CLASS_NAMES[size]}>
        <Typography asChild variant='micro' className='flex h-6 shrink-0 items-center border-b border-border px-3.5'>
            <h3>{title}</h3>
        </Typography>
        {children}
    </section>
)

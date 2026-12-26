import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Typography } from '@sharpening/core/components/typography'
import type { GuideSection } from '@widgets/rbms/guide/guide-sections'

type GuideTocProps = { sections: readonly GuideSection[] }

export const GuideToc: FC<GuideTocProps> = ({ sections }) => {
    const t = useTranslations('browse.guide.toc')

    return (
        <nav aria-label={t('label')} className='flex flex-col py-2'>
            <Typography variant='micro' className='px-3.5 pb-1'>
                {t('title')}
            </Typography>
            <ul className='flex flex-col'>
                {sections.map(({ id, title }) => (
                    <li key={id}>
                        <a
                            href={`#${id}`}
                            title={title}
                            className='block truncate px-3.5 py-1 text-xs text-sidebar-foreground outline-none hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset pointer-coarse:py-2.5'>
                            {title}
                        </a>
                    </li>
                ))}
            </ul>
        </nav>
    )
}

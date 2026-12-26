import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Section } from '@shared/ui/section'

/** What the server computes and what the AI writes. */
export const AiPrincipleNote: FC = () => {
    const t = useTranslations('pages.ai.principle')

    return (
        <Section title={t('title')} contentClassName='p-3.5'>
            <ul className='flex list-disc flex-col gap-1 ps-4 text-xs leading-5 break-keep text-muted-foreground'>
                <li>{t('computed')}</li>
                <li>{t('interpretation')}</li>
                <li>{t('onRequest')}</li>
            </ul>
        </Section>
    )
}

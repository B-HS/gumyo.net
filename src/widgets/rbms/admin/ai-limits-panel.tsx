'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { type FC, useRef } from 'react'
import { aiOperatorLimitsQueryOptions } from '@entities/rbms/ai/ai.query-options'
import { RbmsLoadError } from '@features/rbms/load-error/rbms-load-error'
import { SectionFootnote } from '@features/rbms/section-footnote/section-footnote'
import { Link } from '@shared/i18n/navigation'
import { SETTINGS_PATH } from '@shared/rbms/constants/route'
import { BarButton } from '@shared/ui/bar-button'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import { Section } from '@shared/ui/section'
import { AiLimitsForm } from '@widgets/rbms/admin/ai-limits-form'

const SKELETON_ROW_COUNT = 3

export const AiLimitsPanel: FC = () => {
    const contentRef = useRef<HTMLDivElement>(null)

    const t = useTranslations('browse.admin.aiLimits')
    const { data: limits, isError, isFetching, refetch } = useQuery(aiOperatorLimitsQueryOptions())

    const renderContent = () => {
        if (limits) return <AiLimitsForm limits={limits} />
        if (isError) return <RbmsLoadError title={t('loadError')} isRetrying={isFetching} nextFocusRef={contentRef} onRetry={refetch} />
        return <ListSkeleton label={t('loading')} count={SKELETON_ROW_COUNT} variant='double' hasClosingLine={false} />
    }

    return (
        <Section
            title={t('title')}
            end={<BarButton label={t('toSettings')} href={SETTINGS_PATH} linkComponent={Link} />}
            foot={<SectionFootnote>{t('footnote')}</SectionFootnote>}>
            <div ref={contentRef} tabIndex={-1} className='flex min-w-0 flex-col focus-visible:-outline-offset-1'>
                {renderContent()}
            </div>
        </Section>
    )
}

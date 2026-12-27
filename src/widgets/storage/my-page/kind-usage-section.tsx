'use client'

import { useQuery } from '@tanstack/react-query'
import { HardDrive } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useRef } from 'react'
import { kindUsageQueryOptions } from '@entities/drive/drive.query'
import { KindUsageList } from '@features/storage/kind-usage/kind-usage-list'
import { EmptyState } from '@shared/ui/empty-state'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import { LoadError } from '@shared/ui/load-error'
import { Section } from '@shared/ui/section'
import { useLoginRedirect } from '@widgets/storage/workspace-data/use-login-redirect'

export type KindUsageSectionProps = { userId: string }

export const KindUsageSection: FC<KindUsageSectionProps> = ({ userId }) => {
    const contentRef = useRef<HTMLDivElement>(null)

    const t = useTranslations()
    const { data, error, isError, refetch } = useQuery({ ...kindUsageQueryOptions(userId), refetchOnMount: 'always' })

    const renderUsage = () => {
        if (data)
            return data.length > 0 ? <KindUsageList usage={data} /> : <EmptyState size='section' title={t('usageByKindEmpty')} icon={<HardDrive />} />
        if (!isError) return <ListSkeleton label={t('ui.loading')} />

        return (
            <LoadError
                title={t('usageByKindError')}
                description={t('loadErrorDescription')}
                retryLabel={t('retry')}
                busyLabel={t('ui.loading')}
                nextFocusRef={contentRef}
                onRetry={() => refetch()}
            />
        )
    }

    useLoginRedirect([error])

    return (
        <Section title={t('usageByKind')}>
            <div ref={contentRef} tabIndex={-1} className='flex min-w-0 flex-col outline-none'>
                {renderUsage()}
            </div>
        </Section>
    )
}

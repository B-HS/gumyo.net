'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { type FC, useId } from 'react'
import { indexSettingsQueryOptions } from '@entities/memo/ask/ask.query'
import { MemoLink } from '@features/memo/memo-link/memo-link'
import { MemoPane } from '@features/memo/memo-pane/memo-pane'
import { formatLocalDateTime } from '@shared/lib/date'
import { ASK_PATH } from '@shared/memo/constants/site'
import { formatCount } from '@shared/ui/format-count'
import { LabeledProgress } from '@shared/ui/labeled-progress'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import { LoadError } from '@shared/ui/load-error'
import { PageBarBack } from '@shared/ui/page-bar-back'
import { SectionBar } from '@shared/ui/section-bar'
import { SwitchField } from '@shared/ui/switch-field'
import { AiConnections } from '@widgets/memo/ask-pane/ai-connections.client'
import type { MemoDialog } from '@widgets/memo/memo-dialogs/memo-dialog.type'

type AiSettingsPaneProps = { onDialogOpen: (dialog: MemoDialog) => void }

/** Which AI answers, and whether the memos are also found by their meaning. */
export const AiSettingsPane: FC<AiSettingsPaneProps> = ({ onDialogOpen }) => {
    const id = useId()
    const t = useTranslations('memo')
    const { data: index, isError, refetch } = useQuery(indexSettingsQueryOptions())

    const renderIndex = () => {
        if (index === undefined && isError)
            return (
                <LoadError
                    title={t('indexFailed')}
                    description={t('publishLoadFailedDescription')}
                    retryLabel={t('retry')}
                    onRetry={() => void refetch()}
                />
            )
        if (index === undefined) return <ListSkeleton label={t('index')} count={1} />

        const { indexer, pageCount, indexedPageCount, serverSeenAt } = index
        const isOn = indexer !== null
        return (
            <>
                <SwitchField
                    id={`${id}-index`}
                    label={t('indexSwitch')}
                    description={t('indexHint')}
                    checked={isOn}
                    onCheckedChange={() => onDialogOpen({ type: isOn ? 'stop-index' : 'start-index' })}
                    fieldClassName='shrink-0 border-b border-border bg-card px-3.5 py-3'
                />
                {isOn ? (
                    <div className='flex shrink-0 flex-col gap-2.5 border-b border-border bg-card px-3.5 py-3'>
                        <LabeledProgress
                            label={t('indexProgress')}
                            value={indexedPageCount}
                            max={pageCount}
                            valueText={t('indexCount', { count: formatCount(pageCount), done: formatCount(indexedPageCount) })}
                        />
                        <p className='text-2xs leading-4 text-muted-foreground tabular-nums'>
                            {serverSeenAt === null ? t('indexNeverSeen') : t('indexSeenAt', { time: formatLocalDateTime(serverSeenAt) })}
                        </p>
                    </div>
                ) : null}
            </>
        )
    }

    return (
        <MemoPane
            label={t('askSettings')}
            title={t('askSettings')}
            lead={
                <div className='flex shrink-0 items-stretch min-[53rem]:hidden'>
                    <PageBarBack variant='icon' href={ASK_PATH} label={t('backToList')} linkComponent={MemoLink} />
                </div>
            }>
            <SectionBar title={t('ai')} description={t('aiDescription')} />
            <AiConnections onDialogOpen={onDialogOpen} />
            <SectionBar title={t('index')} />
            {renderIndex()}
        </MemoPane>
    )
}

'use client'

import { useQuery } from '@tanstack/react-query'
import { Plus, Webhook as WebhookIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { webhooksQueryOptions } from '@entities/memo/webhook/webhook.query'
import type { Webhook } from '@entities/memo/webhook/webhook.schema'
import { MemoLink } from '@features/memo/memo-link/memo-link'
import { MemoPane } from '@features/memo/memo-pane/memo-pane'
import { PaneBack } from '@features/memo/memo-pane/pane-back'
import { PaneStatus } from '@features/memo/memo-pane/pane-status'
import { UnloadedList } from '@features/memo/memo-pane/unloaded-list'
import { formatLinkHost } from '@shared/lib/format-link-host'
import { SETTINGS_PATH } from '@shared/memo/constants/site'
import { createWebhookHref } from '@shared/memo/lib/memo-route'
import { BarButton } from '@shared/ui/bar-button'
import { EmptyState } from '@shared/ui/empty-state'
import type { MemoDialog } from '@widgets/memo/memo-dialogs/memo-dialog.type'

type WebhooksPaneProps = { onDialogOpen: (dialog: MemoDialog) => void }

const SKELETON_COUNT = 4

/** The addresses that hear of what happens to the memos, as a part of the settings. */
export const WebhooksPane: FC<WebhooksPaneProps> = ({ onDialogOpen }) => {
    const t = useTranslations('memo')
    const { data, isError, refetch } = useQuery(webhooksQueryOptions())

    const getState = ({ isActive, failingSince }: Webhook) => {
        if (!isActive) return t('webhookOff')
        return failingSince === null ? t('webhookOn') : t('webhookFailing')
    }

    const renderRow = (webhook: Webhook) => (
        <li key={webhook.id} className='flex h-14 shrink-0 items-stretch border-b border-border bg-card'>
            <MemoLink
                href={createWebhookHref(webhook.id)}
                className='flex min-w-0 flex-1 flex-col justify-center gap-0.5 px-3.5 transition-colors outline-none hover:bg-muted/60 focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset'>
                <span className='flex items-center gap-2'>
                    <span className='min-w-0 flex-1 truncate text-xs leading-normal font-medium'>{webhook.name}</span>
                    <span
                        className={cn(
                            'shrink-0 text-2xs leading-normal',
                            webhook.isActive && webhook.failingSince !== null ? 'text-destructive' : 'text-muted-foreground',
                        )}>
                        {getState(webhook)}
                    </span>
                </span>
                <span className='truncate font-mono text-2xs leading-normal text-muted-foreground'>{formatLinkHost(webhook.url)}</span>
            </MemoLink>
        </li>
    )

    const renderContent = () => {
        if (data === undefined)
            return (
                <UnloadedList
                    label={t('webhooks')}
                    variant='double'
                    count={SKELETON_COUNT}
                    isError={isError}
                    failure={{ title: t('webhooksFailed') }}
                    onRetry={refetch}
                />
            )
        if (data.length === 0)
            return <EmptyState title={t('webhooksEmptyTitle')} description={t('webhooksEmptyDescription')} icon={<WebhookIcon />} />
        return <ul aria-label={t('webhooks')}>{data.map(renderRow)}</ul>
    }

    return (
        <MemoPane
            label={t('webhooks')}
            title={t('webhooks')}
            lead={<PaneBack place='list' href={SETTINGS_PATH} label={t('settingsPage.back')} />}
            status={<PaneStatus>{data === undefined ? null : t('countItem', { count: data.length })}</PaneStatus>}
            actions={
                <BarButton
                    tone='primary'
                    line='none'
                    label={t('webhookCreate')}
                    icon={<Plus />}
                    className='max-md:min-w-28'
                    onClick={() => onDialogOpen({ type: 'webhook', webhook: null })}
                />
            }>
            {renderContent()}
        </MemoPane>
    )
}

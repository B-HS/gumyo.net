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
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { formatLinkHost } from '@shared/lib/format-link-host'
import { APP_PATH } from '@shared/memo/constants/site'
import { createWebhookHref } from '@shared/memo/lib/memo-route'
import { BarButton } from '@shared/ui/bar-button'
import { EmptyState } from '@shared/ui/empty-state'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import { LoadError } from '@shared/ui/load-error'
import { PageBarBack } from '@shared/ui/page-bar-back'
import { ConnectionStatus } from '@widgets/memo/list-pane/connection-status'
import type { MemoDialog } from '@widgets/memo/memo-dialogs/memo-dialog.type'

type WebhooksPaneProps = { selectedId: string | null; onDialogOpen: (dialog: MemoDialog) => void }

const SKELETON_COUNT = 4

/** The addresses that hear of what happens to the memos, in the place of the list. */
export const WebhooksPane: FC<WebhooksPaneProps> = ({ selectedId, onDialogOpen }) => {
    const t = useTranslations('memo')
    const { connection } = useMemoState()
    const { data, isError, refetch } = useQuery(webhooksQueryOptions())

    const getState = ({ isActive, failingSince }: Webhook) => {
        if (!isActive) return t('webhookOff')
        return failingSince === null ? t('webhookOn') : t('webhookFailing')
    }

    const renderRow = (webhook: Webhook) => (
        <li key={webhook.id} className='flex h-14 shrink-0 items-stretch border-b border-border bg-card'>
            <MemoLink
                href={createWebhookHref(webhook.id)}
                aria-current={webhook.id === selectedId ? 'true' : undefined}
                className={cn(
                    'flex min-w-0 flex-1 flex-col justify-center gap-0.5 px-3.5 transition-colors outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset',
                    webhook.id === selectedId ? 'bg-foreground/8' : 'hover:bg-muted/60',
                )}>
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
        if (data === undefined && isError)
            return (
                <LoadError
                    title={t('webhooksFailed')}
                    description={t('publishLoadFailedDescription')}
                    retryLabel={t('retry')}
                    onRetry={() => void refetch()}
                />
            )
        if (data === undefined) return <ListSkeleton label={t('webhooks')} variant='double' count={SKELETON_COUNT} />
        if (data.length === 0)
            return <EmptyState title={t('webhooksEmptyTitle')} description={t('webhooksEmptyDescription')} icon={<WebhookIcon />} />
        return <ul aria-label={t('webhooks')}>{data.map(renderRow)}</ul>
    }

    return (
        <MemoPane
            label={t('webhooks')}
            title={t('webhooks')}
            lead={
                <div className='flex shrink-0 items-stretch md:hidden'>
                    <PageBarBack variant='icon' href={APP_PATH} label={t('backToFolders')} linkComponent={MemoLink} />
                </div>
            }
            status={
                connection === 'online' ? (
                    <span className='truncate text-2xs leading-normal text-muted-foreground tabular-nums'>
                        {data === undefined ? null : t('countItem', { count: data.length })}
                    </span>
                ) : (
                    <ConnectionStatus />
                )
            }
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

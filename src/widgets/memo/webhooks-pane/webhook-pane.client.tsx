'use client'

import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { Ellipsis, KeyRound, PencilLine, RefreshCw, Send, Trash2, Webhook as WebhookIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useId, useState } from 'react'
import { badgeVariants } from '@sharpening/core/components/badge'
import { type DeliveryFilter, fitsFilter } from '@entities/memo/webhook/webhook'
import { deliveriesQueryOptions, webhooksQueryOptions } from '@entities/memo/webhook/webhook.query'
import type { Webhook } from '@entities/memo/webhook/webhook.schema'
import type { MemoAction } from '@features/memo/memo-action/memo-action.type'
import { MemoLink } from '@features/memo/memo-link/memo-link'
import { MemoPane } from '@features/memo/memo-pane/memo-pane'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { usePageName } from '@features/memo/memo-store/use-page-name'
import { DeliveryRow } from '@features/memo/webhook/delivery-row'
import { useEventName } from '@features/memo/webhook/use-event-name'
import { useWebhookCommands } from '@features/memo/webhook/use-webhook-commands'
import { useLoadMoreSentinel } from '@shared/hooks/use-load-more-sentinel'
import { formatLocalDateTime } from '@shared/lib/date'
import { WEBHOOKS_PATH } from '@shared/memo/constants/site'
import { ActionMenu } from '@shared/ui/action-menu'
import { BarButton } from '@shared/ui/bar-button'
import { BarIconButton } from '@shared/ui/bar-icon-button'
import { EmptyState } from '@shared/ui/empty-state'
import { FactList } from '@shared/ui/fact-list'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import { LoadError } from '@shared/ui/load-error'
import { PageBarBack } from '@shared/ui/page-bar-back'
import { SectionBar } from '@shared/ui/section-bar'
import { SwitchField } from '@shared/ui/switch-field'
import type { MemoDialog } from '@widgets/memo/memo-dialogs/memo-dialog.type'

type WebhookPaneProps = { webhookId: string | null; onDialogOpen: (dialog: MemoDialog) => void }

type DeliveriesProps = { webhookId: string }

const FILTERS = ['all', 'delivered', 'waiting', 'failed'] as const satisfies readonly DeliveryFilter[]
const SKELETON_COUNT = 6

const Deliveries: FC<DeliveriesProps> = ({ webhookId }) => {
    const [filter, setFilter] = useState<DeliveryFilter>('all')

    const t = useTranslations('memo')
    const { sendAgain } = useWebhookCommands()
    const { data, isError, isFetching, isFetchingNextPage, hasNextPage, refetch, fetchNextPage } = useInfiniteQuery(deliveriesQueryOptions(webhookId))
    const sentinelRef = useLoadMoreSentinel({ isEnabled: hasNextPage && !isFetchingNextPage && !isError, onLoadMore: () => void fetchNextPage() })

    const deliveries = (data?.pages ?? []).flatMap(({ items }) => items).filter((delivery) => fitsFilter(delivery, filter))

    const renderContent = () => {
        if (data === undefined && isError)
            return (
                <LoadError
                    title={t('deliveriesFailed')}
                    description={t('publishLoadFailedDescription')}
                    retryLabel={t('retry')}
                    onRetry={() => void refetch()}
                />
            )
        if (data === undefined) return <ListSkeleton label={t('deliveries')} count={SKELETON_COUNT} />
        if (deliveries.length === 0 && !hasNextPage)
            return <EmptyState title={t('deliveriesEmptyTitle')} description={t('deliveriesEmptyDescription')} icon={<Send />} />
        return (
            <ul aria-label={t('deliveries')}>
                {deliveries.map((delivery) => (
                    <DeliveryRow key={delivery.id} delivery={delivery} onSendAgain={() => sendAgain(webhookId, delivery.id)} />
                ))}
            </ul>
        )
    }

    return (
        <>
            <SectionBar
                title={t('deliveries')}
                description={t('deliveriesDescription')}
                end={
                    <BarIconButton label={t('deliveriesRefresh')} isBusy={isFetching} onClick={() => void refetch()}>
                        <RefreshCw aria-hidden='true' />
                    </BarIconButton>
                }
            />
            <ul aria-label={t('deliveryFilter')} className='flex shrink-0 flex-wrap gap-1.5 border-b border-border bg-muted/20 px-3.5 py-2'>
                {FILTERS.map((value) => (
                    <li key={value} className='flex'>
                        <button
                            type='button'
                            aria-pressed={value === filter}
                            onClick={() => setFilter(value)}
                            className={badgeVariants({ variant: value === filter ? 'default' : 'outline' })}>
                            {value === 'all' ? t('fileKindAll') : t(`deliveryStatus.${value}`)}
                        </button>
                    </li>
                ))}
            </ul>
            {renderContent()}
            {hasNextPage ? <div ref={sentinelRef} aria-hidden='true' className='h-14 shrink-0' /> : null}
        </>
    )
}

/** One webhook with what was sent to it, in the place of the memo. */
export const WebhookPane: FC<WebhookPaneProps> = ({ webhookId, onDialogOpen }) => {
    const id = useId()
    const [isTesting, setIsTesting] = useState(false)

    const t = useTranslations('memo')
    const { pages } = useMemoState()
    const getName = usePageName()
    const getEventName = useEventName()
    const { change, test } = useWebhookCommands()
    const { data } = useQuery(webhooksQueryOptions())

    const webhook = data?.find((other) => other.id === webhookId)
    const lead = (
        <div className='flex shrink-0 items-stretch min-[53rem]:hidden'>
            <PageBarBack variant='icon' href={WEBHOOKS_PATH} label={t('backToList')} linkComponent={MemoLink} />
        </div>
    )

    if (webhook === undefined) {
        const isUnknown = webhookId !== null && data !== undefined
        return (
            <MemoPane label={t('webhook')} lead={lead}>
                {webhookId !== null && data === undefined ? (
                    <ListSkeleton label={t('webhook')} />
                ) : (
                    <EmptyState
                        title={t(isUnknown ? 'webhookGone' : 'webhookNotChosenTitle')}
                        description={t(isUnknown ? 'webhookGoneDescription' : 'webhookNotChosenDescription')}
                        icon={<WebhookIcon />}
                    />
                )}
            </MemoPane>
        )
    }

    const handleTest = async () => {
        setIsTesting(true)
        await test(webhook.id)
        setIsTesting(false)
    }

    const getScope = ({ pageId }: Webhook) => {
        if (pageId === null) return t('allMemos')
        const page = pages.get(pageId)
        return page === undefined ? t('webhookScopeGone') : getName(page)
    }

    const actions: readonly MemoAction[] = [
        { key: 'edit', label: t('webhookEdit'), icon: <PencilLine />, onSelect: () => onDialogOpen({ type: 'webhook', webhook }) },
        {
            key: 'renew-secret',
            label: t('webhookSecretRenew'),
            icon: <KeyRound />,
            onSelect: () => onDialogOpen({ type: 'renew-webhook-secret', webhook }),
        },
        {
            key: 'remove',
            label: t('remove'),
            icon: <Trash2 />,
            isDestructive: true,
            onSelect: () => onDialogOpen({ type: 'remove-webhook', webhook }),
        },
    ]

    return (
        <MemoPane
            label={t('webhook')}
            title={webhook.name}
            lead={lead}
            scrollKey={webhook.id}
            end={
                <>
                    <ActionMenu
                        trigger={
                            <BarIconButton isWide label={t('more')}>
                                <Ellipsis aria-hidden='true' />
                            </BarIconButton>
                        }
                        items={actions}
                    />
                    <BarButton label={t('webhookTest')} icon={<Send />} isBusy={isTesting} onClick={() => void handleTest()} />
                </>
            }>
            <SwitchField
                id={`${id}-active`}
                label={t('webhookActive')}
                description={
                    webhook.isActive && webhook.failingSince !== null
                        ? t('webhookFailingSince', { time: formatLocalDateTime(webhook.failingSince) })
                        : t('webhookActiveHint')
                }
                checked={webhook.isActive}
                onCheckedChange={(isActive) => void change(webhook.id, { isActive })}
                fieldClassName='shrink-0 border-b border-border bg-card px-3.5 py-3'
            />
            <div className='shrink-0 border-b border-border'>
                <FactList
                    items={[
                        { id: 'url', label: t('webhookUrl'), value: webhook.url, isMono: true },
                        { id: 'events', label: t('webhookEvents'), value: webhook.events.map(getEventName).join(', ') },
                        { id: 'scope', label: t('webhookScope'), value: getScope(webhook) },
                        { id: 'created', label: t('webhookCreatedAt'), value: formatLocalDateTime(webhook.createdAt), isMono: true },
                    ]}
                />
            </div>
            <Deliveries webhookId={webhook.id} />
        </MemoPane>
    )
}

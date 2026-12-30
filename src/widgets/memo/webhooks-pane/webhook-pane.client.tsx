'use client'

import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { KeyRound, PencilLine, RefreshCw, Send, Trash2, Webhook as WebhookIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useId, useState } from 'react'
import { deliveriesQueryOptions, webhooksQueryOptions } from '@entities/memo/webhook/webhook.query'
import { DELIVERY_FILTERS, type DeliveryFilter, type Webhook } from '@entities/memo/webhook/webhook.schema'
import { ListEnd } from '@features/memo/list-end/list-end'
import type { MemoAction } from '@features/memo/memo-action/memo-action.type'
import { FilterChips } from '@features/memo/memo-pane/filter-chips'
import { MemoPane } from '@features/memo/memo-pane/memo-pane'
import { PaneBack } from '@features/memo/memo-pane/pane-back'
import { PaneMenu } from '@features/memo/memo-pane/pane-menu'
import { UnloadedList } from '@features/memo/memo-pane/unloaded-list'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { usePageName } from '@features/memo/memo-store/use-page-name'
import { DeliveryRow } from '@features/memo/webhook/delivery-row'
import { useEventName } from '@features/memo/webhook/use-event-name'
import { useWebhookCommands } from '@features/memo/webhook/use-webhook-commands'
import { formatLocalDateTime } from '@shared/lib/date'
import { WEBHOOKS_PATH } from '@shared/memo/constants/site'
import { BarButton } from '@shared/ui/bar-button'
import { BarIconButton } from '@shared/ui/bar-icon-button'
import { EmptyState } from '@shared/ui/empty-state'
import { FactList } from '@shared/ui/fact-list'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import { SectionBar } from '@shared/ui/section-bar'
import { SwitchField } from '@shared/ui/switch-field'
import type { MemoDialog } from '@widgets/memo/memo-dialogs/memo-dialog.type'

type WebhookPaneProps = { webhookId: string; onDialogOpen: (dialog: MemoDialog) => void }

type DeliveriesProps = { webhookId: string }

const SKELETON_COUNT = 6

const Deliveries: FC<DeliveriesProps> = ({ webhookId }) => {
    const [filter, setFilter] = useState<DeliveryFilter>('all')

    const t = useTranslations('memo')
    const { sendAgain } = useWebhookCommands()
    const { data, isError, isFetching, isFetchingNextPage, isFetchNextPageError, hasNextPage, refetch, fetchNextPage } = useInfiniteQuery(
        deliveriesQueryOptions(webhookId, filter),
    )

    const deliveries = (data?.pages ?? []).flatMap(({ items }) => items)

    const renderContent = () => {
        if (data === undefined)
            return (
                <UnloadedList
                    label={t('deliveries')}
                    count={SKELETON_COUNT}
                    isError={isError}
                    failure={{ title: t('deliveriesFailed') }}
                    onRetry={refetch}
                />
            )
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
            <FilterChips
                label={t('deliveryFilter')}
                options={DELIVERY_FILTERS.map((value) => ({ value, label: value === 'all' ? t('fileKindAll') : t(`deliveryStatus.${value}`) }))}
                value={filter}
                onChange={setFilter}
            />
            {renderContent()}
            <ListEnd
                hasNextPage={hasNextPage}
                isFetchingNextPage={isFetchingNextPage}
                isFetchNextPageError={isFetchNextPageError}
                onLoadMore={fetchNextPage}
            />
        </>
    )
}

/** One webhook with what was sent to it, as a part of the settings. */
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
    const lead = <PaneBack place='always' href={WEBHOOKS_PATH} label={t('backToList')} />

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
                    <PaneMenu isWide label={t('more')} items={actions} />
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

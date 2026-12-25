'use client'

import { useQuery } from '@tanstack/react-query'
import { KeyRound, Plus, Trash2 } from 'lucide-react'
import Link from 'next/link'
import { type FC, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@sharpening/core/components/button'
import {
    metricsDevicesQueryOptions,
    metricsTokensQueryOptions,
    useIssueMetricsToken,
    useRevokeMetricsToken,
} from '@entities/gumyo/metrics-token/metrics-token.query'
import {
    getMetricsTokenState,
    type MetricsToken,
    type MetricsTokenInput,
    type MetricsTokenState,
} from '@entities/gumyo/metrics-token/metrics-token.schema'
import { CredentialIssueDialog } from '@features/gumyo/credential-issue-dialog/credential-issue-dialog.client'
import { ListFooter } from '@features/gumyo/list-footer/list-footer'
import { ListToggleGroup } from '@features/gumyo/list-toolbar/list-toggle-group'
import { ListToolbar } from '@features/gumyo/list-toolbar/list-toolbar'
import { ResourceTable } from '@features/gumyo/resource-table/resource-table'
import type { ResourceTableColumn } from '@features/gumyo/resource-table/resource-table.type'
import { StatusBadge, type StatusBadgeProps } from '@features/gumyo/status-badge/status-badge'
import { getConsoleErrorMessage, isMissing } from '@shared/gumyo/lib/error-message'
import { createListHref, createListSearch } from '@shared/gumyo/lib/list-query'
import { BarButton } from '@shared/ui/bar-button'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'
import { formatCount } from '@shared/ui/format-count'
import { PageNotice } from '@shared/ui/page-notice'
import { Timestamp } from '@shared/ui/timestamp'
import { ConsolePage } from '@widgets/gumyo/console-page/console-page'
import { MetricsTokenForm } from '@widgets/gumyo/metrics-token-list/metrics-token-form.client'
import { ALL_STATES, type MetricsTokenListAddress } from '@widgets/gumyo/metrics-token-list/metrics-token-list-query'
import { METRICS_TOKEN_SCOPE_LABEL } from '@widgets/gumyo/metrics-token-list/metrics-token.constant'

type MetricsTokenListProps = {
    query: MetricsTokenListAddress
    /** Whether the viewer has `metrics:write`. */
    canWrite: boolean
    /** Whether the viewer has `metrics:delete`. */
    canDelete: boolean
}

const PATHNAME = '/admin/metrics/tokens'
const TITLE = '수집 토큰'
const STATE_LABEL = { active: '유효', expired: '만료', revoked: '폐기', all: '전체' } as const satisfies Record<
    MetricsTokenState | typeof ALL_STATES,
    string
>
const STATE_TONE = { active: 'success', expired: 'warning', revoked: 'neutral' } as const satisfies Record<
    MetricsTokenState,
    StatusBadgeProps['tone']
>
const STATE_OPTIONS = (['expired', 'revoked', ALL_STATES] as const).map((state) => ({ value: state, label: STATE_LABEL[state] }))
const EMPTY = { title: '수집 토큰이 없습니다', icon: <KeyRound /> }
const NO_ACTIVE = {
    title: '유효한 토큰이 없습니다',
    icon: <KeyRound />,
    action: (
        <Button asChild variant='outline' size='sm'>
            <Link href={createListHref(PATHNAME, {}, { state: ALL_STATES })} scroll={false} prefetch={false}>
                모든 토큰 보기
            </Link>
        </Button>
    ),
}
const MUTED_CLASS_NAME = 'text-2xs text-muted-foreground'

const describeDevices = (count: number | undefined) => {
    if (count === undefined) return ''
    return count === 0 ? '이 토큰으로 보내는 기기는 없습니다. ' : `기기 ${formatCount(count)}대가 이 토큰으로 보내고 있습니다. `
}

export const MetricsTokenList: FC<MetricsTokenListProps> = ({ query, canWrite, canDelete }) => {
    const contentRef = useRef<HTMLDivElement>(null)
    const aliasRef = useRef<HTMLInputElement>(null)

    const [isIssueOpen, setIsIssueOpen] = useState(false)
    const [revokeTarget, setRevokeTarget] = useState<MetricsToken | null>(null)
    const [isRevokeOpen, setIsRevokeOpen] = useState(false)

    const { data: tokens, dataUpdatedAt, isError, refetch } = useQuery(metricsTokensQueryOptions())
    const { data: devices } = useQuery({ ...metricsDevicesQueryOptions(), enabled: canDelete && Boolean(tokens?.length) })
    const { submit: issueToken } = useIssueMetricsToken()
    const { mutateAsync: revokeToken } = useRevokeMetricsToken()

    const address = { pathname: PATHNAME, query }
    const shownState = query.state ?? 'active'
    const rows = tokens?.filter((token) => shownState === ALL_STATES || getMetricsTokenState(token, dataUpdatedAt) === shownState)
    const deviceCount = devices?.filter(({ tokenId }) => tokenId === revokeTarget?.id).length

    const requestToken = async (input: MetricsTokenInput) => {
        try {
            const { token } = await issueToken(input)
            return { secret: token }
        } catch (error) {
            toast.error(getConsoleErrorMessage(error, '토큰을 발급하지 못했습니다.', { VALIDATION_ERROR: '입력을 확인하세요.' }))
            throw error
        }
    }

    const handleAskRevoke = (token: MetricsToken) => {
        setRevokeTarget(token)
        setIsRevokeOpen(true)
    }

    const handleRevoke = async () => {
        if (revokeTarget === null) return true

        try {
            await revokeToken(revokeTarget.id)
            return true
        } catch (error) {
            return isMissing(error)
        }
    }

    const handleRevokeCloseFocus = (event: Event) => {
        event.preventDefault()
        const button = contentRef.current?.querySelector<HTMLElement>(`[data-token-revoke='${revokeTarget?.id}']`)
        const table = contentRef.current?.querySelector<HTMLElement>('[data-slot=resource-table]')
        ;(button ?? table)?.focus()
    }

    const revokeColumn: ResourceTableColumn<MetricsToken> = {
        key: 'revoke',
        label: '폐기',
        isPriority: true,
        className: 'w-10 px-0! text-center',
        render: (token) =>
            token.revokedAt === null ? (
                <Button
                    variant='ghost'
                    size='bar-icon'
                    aria-label={`${token.alias} 폐기`}
                    data-token-revoke={token.id}
                    onClick={() => handleAskRevoke(token)}
                    className='w-10 text-muted-foreground hover:text-destructive'>
                    <Trash2 aria-hidden='true' />
                </Button>
            ) : null,
    }
    const columns: readonly ResourceTableColumn<MetricsToken>[] = [
        {
            key: 'alias',
            label: '별칭',
            isPriority: true,
            render: ({ alias }) => (
                <span title={alias} className='block max-w-40 truncate leading-normal font-medium md:max-w-80'>
                    {alias}
                </span>
            ),
        },
        { key: 'scope', label: '범위', render: ({ scope }) => METRICS_TOKEN_SCOPE_LABEL[scope] },
        {
            key: 'dailyLimit',
            label: '하루 한도',
            align: 'end',
            className: 'font-mono text-2xs tabular-nums',
            render: ({ dailyLimit }) => formatCount(dailyLimit),
        },
        {
            key: 'expiresAt',
            label: '만료',
            render: ({ expiresAt }) => (expiresAt ? <Timestamp value={expiresAt} /> : <span className={MUTED_CLASS_NAME}>만료 없음</span>),
        },
        {
            key: 'lastUsedAt',
            label: '마지막 사용',
            render: ({ lastUsedAt }) => (lastUsedAt ? <Timestamp value={lastUsedAt} /> : <span className={MUTED_CLASS_NAME}>사용 안 함</span>),
        },
        {
            key: 'state',
            label: '상태',
            isPriority: true,
            render: (token) => {
                const state = getMetricsTokenState(token, dataUpdatedAt)
                return <StatusBadge tone={STATE_TONE[state]} label={STATE_LABEL[state]} />
            },
        },
        ...(canDelete ? [revokeColumn] : []),
    ]

    if (tokens === null)
        return (
            <ConsolePage title={TITLE}>
                <PageNotice headingTag='h2' title='수집 기능이 설정되지 않았습니다.' />
            </ConsolePage>
        )

    return (
        <>
            <ConsolePage
                title={TITLE}
                scrollKey={createListSearch(query)}
                end={canWrite ? <BarButton label='토큰 발급' icon={<Plus />} tone='primary' onClick={() => setIsIssueOpen(true)} /> : undefined}
                toolbar={
                    <ListToolbar
                        {...address}
                        label={TITLE}
                        conditions={query.state ? [{ name: '상태', value: STATE_LABEL[query.state], params: ['state'] }] : []}>
                        <ListToggleGroup {...address} label='상태' param='state' allLabel={STATE_LABEL.active} options={STATE_OPTIONS} />
                    </ListToolbar>
                }
                bottom={<ListFooter {...address} pagination={rows && { total: rows.length }} hasFailed={isError} />}>
                <div ref={contentRef} className='flex grow flex-col'>
                    <ResourceTable
                        pathname={PATHNAME}
                        query={tokens?.length === 0 ? {} : query}
                        label='수집 토큰 목록'
                        columns={columns}
                        rows={rows}
                        getRowId={({ id }) => id.toString()}
                        getRowName={({ alias }) => alias}
                        empty={tokens?.length === 0 ? EMPTY : NO_ACTIVE}
                        hasFailed={isError}
                        onRetry={() => refetch()}
                    />
                </div>
            </ConsolePage>
            <CredentialIssueDialog
                open={isIssueOpen}
                title='수집 토큰 발급'
                secretName='토큰'
                initialFocusRef={aliasRef}
                onOpenChange={setIsIssueOpen}>
                {({ isPending, issue }) => (
                    <MetricsTokenForm aliasRef={aliasRef} isPending={isPending} onSubmit={(input) => issue(requestToken(input))} />
                )}
            </CredentialIssueDialog>
            <ConfirmDialog
                open={isRevokeOpen}
                onOpenChange={setIsRevokeOpen}
                title={`'${revokeTarget?.alias ?? ''}' 토큰을 폐기할까요?`}
                description={`${describeDevices(deviceCount)}폐기하면 이 토큰을 더 쓸 수 없고 되돌릴 수 없습니다.`}
                cancelLabel='취소'
                confirmLabel='폐기'
                pendingLabel='폐기하는 중'
                onConfirm={handleRevoke}
                onCloseAutoFocus={handleRevokeCloseFocus}
            />
        </>
    )
}

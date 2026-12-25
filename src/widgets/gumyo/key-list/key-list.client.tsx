'use client'

import { useQuery } from '@tanstack/react-query'
import { KeyRound, Plus, Trash2 } from 'lucide-react'
import { type FC, useRef, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { myApiTokensQueryOptions, useRevokeMyApiToken } from '@entities/gumyo/api-token/api-token.query'
import {
    mySpotifyAccountsQueryOptions,
    mySpotifyKeysQueryOptions,
    mySpotifyWidgetsQueryOptions,
    useRevokeMySpotifyKey,
    useRevokeMySpotifyWidget,
} from '@entities/gumyo/spotify/spotify.query'
import { myWeatherKeysQueryOptions, useRevokeMyWeatherKey } from '@entities/gumyo/weather/weather.query'
import { CredentialIssueDialog } from '@features/gumyo/credential-issue-dialog/credential-issue-dialog.client'
import { ListFooter } from '@features/gumyo/list-footer/list-footer'
import { ListSelect } from '@features/gumyo/list-toolbar/list-select.client'
import { ListToolbar } from '@features/gumyo/list-toolbar/list-toolbar'
import { ResourceTable } from '@features/gumyo/resource-table/resource-table'
import type { ResourceTableColumn } from '@features/gumyo/resource-table/resource-table.type'
import { UsageMeter } from '@features/gumyo/usage-meter/usage-meter'
import { isMissing } from '@shared/gumyo/lib/error-message'
import { createListSearch } from '@shared/gumyo/lib/list-query'
import { formatKstDateTime } from '@shared/lib/date'
import { ActionAlert } from '@shared/ui/action-alert'
import { BarButton } from '@shared/ui/bar-button'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'
import { formatCount } from '@shared/ui/format-count'
import { Timestamp } from '@shared/ui/timestamp'
import { ConsolePage } from '@widgets/gumyo/console-page/console-page'
import { KeyIssueForm } from '@widgets/gumyo/key-list/key-issue-form.client'
import { ISSUABLE_KINDS } from '@widgets/gumyo/key-list/key-issue-form.schema'
import {
    DEFAULT_KEY_SORT,
    getExpiryWarningDays,
    getKeyName,
    KEY_KIND_LABEL,
    KEY_KINDS,
    type KeyKind,
    type KeyListQuery,
    type KeyRow,
    selectKeyRows,
    toApiTokenRow,
    toSpotifyKeyRow,
    toWeatherKeyRow,
    toWidgetRow,
} from '@widgets/gumyo/key-list/key-row'
import { KeyWidgetSwitch } from '@widgets/gumyo/key-list/key-widget-switch.client'

type KeyListProps = { query: KeyListQuery }

const PATHNAME = '/manage/keys'
const KIND_OPTIONS = KEY_KINDS.map((kind) => ({ value: kind, label: KEY_KIND_LABEL[kind] }))
const REVOKE_QUESTION = {
    'api-token': '토큰을 폐기할까요?',
    'weather': '날씨 키를 폐기할까요?',
    'spotify': 'Spotify 키를 폐기할까요?',
    'widget': '위젯을 폐기할까요?',
} as const satisfies Record<KeyKind, string>
const REVOKE_RESULT = {
    'api-token': '폐기하면 이 토큰을 더 쓸 수 없고 되돌릴 수 없습니다.',
    'weather': '폐기하면 이 키를 쓰는 곳에서 날씨를 읽을 수 없고 되돌릴 수 없습니다.',
    'spotify': '폐기하면 이 키를 쓰는 곳에서 Spotify 를 읽을 수 없고 되돌릴 수 없습니다.',
    'widget': '폐기하면 위젯을 넣은 곳에 그림이 나오지 않고 되돌릴 수 없습니다.',
} as const satisfies Record<KeyKind, string>

const describeUse = ({ kind, lastUsedAt, usage }: KeyRow) => {
    const lastUse = lastUsedAt === null ? '사용한 기록이 없습니다.' : `마지막 사용은 ${formatKstDateTime(lastUsedAt)}입니다.`
    return [kind === 'widget' ? null : lastUse, usage && `최근 24시간에 ${formatCount(usage.used)}번 호출했습니다.`]
}

const describeRevoke = (row: KeyRow) => [...describeUse(row), REVOKE_RESULT[row.kind]].filter(Boolean).join(' ')

export const KeyList: FC<KeyListProps> = ({ query }) => {
    const contentRef = useRef<HTMLDivElement>(null)
    const nameRef = useRef<HTMLInputElement>(null)

    const [isIssueOpen, setIsIssueOpen] = useState(false)
    const [revokeTarget, setRevokeTarget] = useState<KeyRow | null>(null)
    const [isRevokeOpen, setIsRevokeOpen] = useState(false)

    const apiTokens = useQuery(myApiTokensQueryOptions())
    const weatherKeys = useQuery(myWeatherKeysQueryOptions())
    const spotifyKeys = useQuery(mySpotifyKeysQueryOptions())
    const widgets = useQuery(mySpotifyWidgetsQueryOptions())
    const accounts = useQuery(mySpotifyAccountsQueryOptions())
    const { mutateAsync: revokeApiToken } = useRevokeMyApiToken()
    const { mutateAsync: revokeWeatherKey } = useRevokeMyWeatherKey()
    const { mutateAsync: revokeSpotifyKey } = useRevokeMySpotifyKey()
    const { mutateAsync: revokeWidget } = useRevokeMySpotifyWidget()

    const sources = [
        { kind: 'api-token', result: apiTokens, rows: apiTokens.data?.map(toApiTokenRow) },
        { kind: 'weather', result: weatherKeys, rows: weatherKeys.data?.map(toWeatherKeyRow) },
        { kind: 'spotify', result: spotifyKeys, rows: spotifyKeys.data?.map((key) => toSpotifyKeyRow(key, accounts.data)) },
        { kind: 'widget', result: widgets, rows: widgets.data?.map((widget) => toWidgetRow(widget, accounts.data)) },
    ] as const
    const shownSources = sources.filter(({ kind }) => query.kind === undefined || query.kind === kind)
    const missingSources = shownSources.filter(({ rows }) => rows === undefined)
    const failedSources = missingSources.filter(({ result }) => result.isError)
    const isFirstRead = missingSources.some(({ result }) => !result.isError && result.failureCount === 0)
    const loadedRows = shownSources.flatMap(({ rows }) => rows ?? [])
    const isIncomplete = isFirstRead || (missingSources.length > 0 && loadedRows.length === 0)
    const rows = isIncomplete ? undefined : selectKeyRows(loadedRows, query)
    const hasFailed = failedSources.length > 0 && failedSources.length === missingSources.length
    const readAt = Math.max(...shownSources.map(({ result }) => result.dataUpdatedAt))

    const address = { pathname: PATHNAME, query }
    const issueKind = ISSUABLE_KINDS.find((kind) => kind === query.kind) ?? 'weather'

    const handleRetry = () => Promise.all(failedSources.map(({ result }) => result.refetch()))

    const handleAskRevoke = (row: KeyRow) => {
        setRevokeTarget(row)
        setIsRevokeOpen(true)
    }

    const handleRevoke = async () => {
        if (revokeTarget === null) return true

        const revokeByKind = {
            'api-token': revokeApiToken,
            'weather': revokeWeatherKey,
            'spotify': revokeSpotifyKey,
            'widget': revokeWidget,
        } as const satisfies Record<KeyKind, (id: number) => Promise<unknown>>

        try {
            await revokeByKind[revokeTarget.kind](revokeTarget.credentialId)
            return true
        } catch (error) {
            return isMissing(error)
        }
    }

    const handleRevokeCloseFocus = (event: Event) => {
        event.preventDefault()
        const button = contentRef.current?.querySelector<HTMLElement>(`[data-key-revoke='${revokeTarget?.rowId}']`)
        const table = contentRef.current?.querySelector<HTMLElement>('[data-slot=resource-table]')
        ;(button ?? table)?.focus()
    }

    const renderExpiry = ({ expiresAt }: KeyRow) => {
        if (expiresAt === null) return null
        const days = getExpiryWarningDays(expiresAt, readAt)

        return (
            <span className='inline-flex items-center gap-1.5 whitespace-nowrap'>
                <Timestamp value={expiresAt} format='date' />
                {days === 0 ? <span className='text-2xs text-destructive'>지남</span> : null}
                {days ? <span className='text-2xs text-warning'>{days}일 남음</span> : null}
            </span>
        )
    }

    const columns: readonly ResourceTableColumn<KeyRow>[] = [
        { key: 'kind', label: '종류', isPriority: true, className: 'whitespace-nowrap', render: ({ kind }) => KEY_KIND_LABEL[kind] },
        {
            key: 'name',
            label: '이름',
            sortKey: 'name',
            isPriority: true,
            render: ({ name }) =>
                name === null ? null : (
                    <span title={name} className='block max-w-32 truncate leading-normal font-medium md:max-w-56'>
                        {name}
                    </span>
                ),
        },
        {
            key: 'account',
            label: '계정',
            render: ({ accountName }) =>
                accountName === null ? null : (
                    <span title={accountName} className='block max-w-40 truncate leading-normal'>
                        {accountName}
                    </span>
                ),
        },
        {
            key: 'usage',
            label: '최근 24시간 사용',
            sortKey: 'usage',
            firstOrder: 'desc',
            render: (row) => row.usage && <UsageMeter {...row.usage} label={`${getKeyName(row)} 최근 24시간 사용`} />,
        },
        {
            key: 'lastUsedAt',
            label: '마지막 사용',
            sortKey: 'lastUsedAt',
            firstOrder: 'desc',
            render: ({ lastUsedAt }) => lastUsedAt && <Timestamp value={lastUsedAt} />,
        },
        { key: 'expiresAt', label: '만료', sortKey: 'expiresAt', render: renderExpiry },
        {
            key: 'createdAt',
            label: '만든 날',
            sortKey: 'createdAt',
            firstOrder: 'desc',
            render: ({ createdAt }) => <Timestamp value={createdAt} format='date' />,
        },
        {
            key: 'active',
            label: '사용',
            render: (row) =>
                row.isActive === null ? null : <KeyWidgetSwitch widgetId={row.credentialId} widgetName={getKeyName(row)} isActive={row.isActive} />,
        },
        {
            key: 'revoke',
            label: '폐기',
            isPriority: true,
            className: 'w-10 px-0! text-center',
            render: (row) => (
                <Button
                    variant='ghost'
                    size='bar-icon'
                    aria-label={`${getKeyName(row)} 폐기`}
                    data-key-revoke={row.rowId}
                    onClick={() => handleAskRevoke(row)}
                    className='w-10 text-muted-foreground hover:text-destructive'>
                    <Trash2 aria-hidden='true' />
                </Button>
            ),
        },
    ]

    return (
        <>
            <ConsolePage
                title='키'
                scrollKey={createListSearch({ ...query, sort: undefined, order: undefined })}
                end={<BarButton label='키 발급' icon={<Plus />} tone='primary' onClick={() => setIsIssueOpen(true)} />}
                toolbar={
                    <ListToolbar
                        {...address}
                        label='키'
                        search={{ label: '이름이나 계정', placeholder: '이름, 계정' }}
                        conditions={query.kind ? [{ name: '종류', value: KEY_KIND_LABEL[query.kind], params: ['kind'] }] : []}>
                        <ListSelect {...address} label='종류' param='kind' allLabel='전체 종류' options={KIND_OPTIONS} />
                    </ListToolbar>
                }
                bottom={<ListFooter {...address} pagination={rows && { total: rows.length }} hasFailed={hasFailed} />}>
                <div ref={contentRef} className='flex grow flex-col'>
                    {rows && failedSources.length > 0 ? (
                        <div role='alert' className='border-b border-border p-3.5'>
                            <ActionAlert
                                variant='destructive'
                                description={`불러오지 못한 종류: ${failedSources.map(({ kind }) => KEY_KIND_LABEL[kind]).join(', ')}`}
                                actions={
                                    <Button variant='outline' size='sm' onClick={() => void handleRetry()}>
                                        다시 시도
                                    </Button>
                                }
                            />
                        </div>
                    ) : null}
                    <ResourceTable
                        {...address}
                        label='키 목록'
                        columns={columns}
                        rows={rows}
                        getRowId={({ rowId }) => rowId}
                        getRowName={getKeyName}
                        defaultSort={DEFAULT_KEY_SORT}
                        empty={{ title: '키가 없습니다', icon: <KeyRound /> }}
                        hasFailed={hasFailed}
                        onRetry={handleRetry}
                    />
                </div>
            </ConsolePage>
            <CredentialIssueDialog open={isIssueOpen} title='키 발급' secretName='키' initialFocusRef={nameRef} onOpenChange={setIsIssueOpen}>
                {({ isPending, issue }) => (
                    <KeyIssueForm
                        nameRef={nameRef}
                        defaultKind={issueKind}
                        accounts={accounts.data}
                        hasAccountsFailed={accounts.isError}
                        isPending={isPending}
                        onRetryAccounts={() => void accounts.refetch()}
                        onIssue={issue}
                    />
                )}
            </CredentialIssueDialog>
            {revokeTarget ? (
                <ConfirmDialog
                    open={isRevokeOpen}
                    onOpenChange={setIsRevokeOpen}
                    title={`'${getKeyName(revokeTarget)}' ${REVOKE_QUESTION[revokeTarget.kind]}`}
                    description={describeRevoke(revokeTarget)}
                    cancelLabel='취소'
                    confirmLabel='폐기'
                    pendingLabel='폐기하는 중'
                    onConfirm={handleRevoke}
                    onCloseAutoFocus={handleRevokeCloseFocus}
                />
            ) : null}
        </>
    )
}

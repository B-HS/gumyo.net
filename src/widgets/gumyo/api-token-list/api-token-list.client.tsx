'use client'

import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Ellipsis, Gauge, KeyRound, ListChecks, Trash2 } from 'lucide-react'
import { type FC, useRef, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { apiTokenListQueryOptions, useRevokeApiToken } from '@entities/gumyo/api-token/api-token.query'
import type { ApiTokenListQuery, OwnedApiToken } from '@entities/gumyo/api-token/api-token.schema'
import { ApiPermissionFacts } from '@features/gumyo/api-permission/api-permission-facts'
import { summarizeApiPermissions } from '@features/gumyo/api-permission/api-permission-label'
import { ApiTokenHint } from '@features/gumyo/api-permission/api-token-hint'
import { ListFooter } from '@features/gumyo/list-footer/list-footer'
import { ListToggleGroup } from '@features/gumyo/list-toolbar/list-toggle-group'
import { type ListCondition, ListToolbar } from '@features/gumyo/list-toolbar/list-toolbar'
import { QuickView } from '@features/gumyo/quick-view/quick-view'
import { ResourceTable } from '@features/gumyo/resource-table/resource-table'
import type { ResourceTableColumn } from '@features/gumyo/resource-table/resource-table.type'
import { UserCell } from '@features/gumyo/user-cell/user-cell'
import { useLastPage } from '@shared/gumyo/hooks/use-last-page'
import { isMissing } from '@shared/gumyo/lib/error-message'
import { createListHref, createListSearch } from '@shared/gumyo/lib/list-query'
import { formatKstDateTime } from '@shared/lib/date'
import { ActionMenu, type ActionMenuItem } from '@shared/ui/action-menu'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'
import { formatCount } from '@shared/ui/format-count'
import { Timestamp } from '@shared/ui/timestamp'
import { ConsolePage } from '@widgets/gumyo/console-page/console-page'
import { useUserCondition } from '@widgets/gumyo/user-filter/use-user-condition'

type ApiTokenListProps = {
    query: ApiTokenListQuery
    /** Whether the viewer has `api-token:delete`. */
    canRevoke: boolean
    /** Whether the viewer has `user:get`. */
    canOpenUsers: boolean
}

type Panel = 'view' | 'revoke'

const PATHNAME = '/admin/api-tokens'
const LIMIT_PATH = '/admin/api-tokens/limits'
const STATE_LABEL = { active: '유효', expired: '만료' } as const
const STATE_OPTIONS = [
    { value: 'active', label: STATE_LABEL.active },
    { value: 'expired', label: STATE_LABEL.expired },
]
const MUTED_CLASS_NAME = 'text-2xs text-muted-foreground'

const getTokenName = ({ name }: OwnedApiToken) => name || '이름 없는 토큰'

const describeLimit = (perMinute: number | null) => (perMinute === null ? '제한 없음' : `1분에 ${formatCount(perMinute)}회`)

const getRevokeDescription = ({ userEmail, lastUsedAt }: OwnedApiToken) => {
    const usage = lastUsedAt ? `마지막 사용 ${formatKstDateTime(lastUsedAt)}` : '쓴 적 없음'
    return `${userEmail} · ${usage}. 이 토큰을 쓰는 곳에서 더는 접속할 수 없고 되돌릴 수 없습니다.`
}

const getConditions = ({ state }: ApiTokenListQuery): readonly ListCondition[] =>
    state ? [{ name: '상태', value: STATE_LABEL[state], params: ['state'] }] : []

export const ApiTokenList: FC<ApiTokenListProps> = ({ query, canRevoke, canOpenUsers }) => {
    const contentRef = useRef<HTMLDivElement>(null)

    const [target, setTarget] = useState<OwnedApiToken | null>(null)
    const [openPanel, setOpenPanel] = useState<Panel | null>(null)

    const { data, dataUpdatedAt, isError, isPlaceholderData, refetch } = useQuery({
        ...apiTokenListQueryOptions(query),
        placeholderData: keepPreviousData,
    })
    const isPastEnd = useLastPage({
        page: query.page,
        totalPages: isPlaceholderData ? undefined : data?.pagination.totalPages,
        getHref: (page) => createListHref(PATHNAME, query, { page }),
    })
    const userCondition = useUserCondition({
        userId: query.userId,
        canOpenUsers,
        firstEmail: isPlaceholderData ? undefined : data?.data[0]?.userEmail,
    })
    const { mutateAsync: revoke } = useRevokeApiToken()

    const address = { pathname: PATHNAME, query }

    const handleOpen = (panel: Panel, token: OwnedApiToken) => {
        setTarget(token)
        setOpenPanel(panel)
    }

    const handleRevoke = async () => {
        if (target === null) return true

        try {
            await revoke(target.id)
            return true
        } catch (error) {
            return isMissing(error)
        }
    }

    const handleRevokeCloseFocus = (event: Event) => {
        event.preventDefault()
        const button = contentRef.current?.querySelector<HTMLElement>(`[data-api-token='${target?.id}']`)
        const table = contentRef.current?.querySelector<HTMLElement>('[data-slot=resource-table]')
        ;(button ?? table)?.focus()
    }

    const createMenuItems = (token: OwnedApiToken): ActionMenuItem[] => [
        { key: 'view', label: '권한 보기', icon: <ListChecks />, onSelect: () => handleOpen('view', token) },
        { key: 'limit', label: '요청 한도', icon: <Gauge />, href: LIMIT_PATH },
        ...(canRevoke ? [{ key: 'revoke', label: '폐기', icon: <Trash2 />, isDestructive: true, onSelect: () => handleOpen('revoke', token) }] : []),
    ]

    const renderExpiry = ({ expiresAt }: OwnedApiToken) =>
        expiresAt ? (
            <span className='inline-flex items-center gap-2 whitespace-nowrap'>
                <Timestamp value={expiresAt} />
                {Date.parse(expiresAt) < dataUpdatedAt ? <span className={MUTED_CLASS_NAME}>만료됨</span> : null}
            </span>
        ) : (
            <span className={MUTED_CLASS_NAME}>만료 없음</span>
        )

    const renderLastUse = ({ lastUsedAt }: OwnedApiToken) =>
        lastUsedAt ? <Timestamp value={lastUsedAt} /> : <span className={MUTED_CLASS_NAME}>쓴 적 없음</span>

    const columns: readonly ResourceTableColumn<OwnedApiToken>[] = [
        {
            key: 'user',
            label: '사용자',
            isPriority: true,
            className: 'max-md:max-w-40',
            render: ({ userId, userEmail }) => <UserCell userId={userId} email={userEmail} canOpenUsers={canOpenUsers} />,
        },
        {
            key: 'name',
            label: '이름',
            isPriority: true,
            render: (token) => (
                <span
                    title={getTokenName(token)}
                    className={`block max-w-32 truncate leading-normal md:max-w-64 ${token.name ? '' : 'text-muted-foreground'}`}>
                    {getTokenName(token)}
                </span>
            ),
        },
        { key: 'last4', label: '토큰', render: ({ last4 }) => <ApiTokenHint last4={last4} /> },
        {
            key: 'permissions',
            label: '권한',
            render: ({ permissions }) => <span className='block max-w-72 truncate leading-normal'>{summarizeApiPermissions(permissions)}</span>,
        },
        {
            key: 'perMinute',
            label: '요청 한도',
            render: ({ perMinute }) => <span className='whitespace-nowrap tabular-nums'>{describeLimit(perMinute)}</span>,
        },
        { key: 'expiresAt', label: '만료', render: renderExpiry },
        { key: 'lastUsedAt', label: '마지막 사용', render: renderLastUse },
        { key: 'createdAt', label: '만든 날', render: ({ createdAt }) => <Timestamp value={createdAt} format='date' /> },
        {
            key: 'menu',
            label: '메뉴',
            isPriority: true,
            className: 'w-10 px-0! text-center',
            render: (token) => (
                <ActionMenu
                    items={createMenuItems(token)}
                    trigger={
                        <Button
                            variant='ghost'
                            size='bar-icon'
                            aria-label={`${token.userEmail} ${getTokenName(token)} 메뉴`}
                            data-api-token={token.id}
                            className='w-10 text-muted-foreground hover:text-foreground'>
                            <Ellipsis aria-hidden='true' />
                        </Button>
                    }
                />
            ),
        },
    ]

    return (
        <>
            <ConsolePage
                title='API 토큰'
                scrollKey={createListSearch(query)}
                toolbar={
                    <ListToolbar
                        {...address}
                        label='API 토큰'
                        search={{ label: '이메일이나 이름', placeholder: '이메일, 이름' }}
                        conditions={[...getConditions(query), ...(userCondition ? [userCondition] : [])]}>
                        <ListToggleGroup {...address} label='상태' param='state' allLabel='전체' options={STATE_OPTIONS} />
                    </ListToolbar>
                }
                bottom={<ListFooter {...address} pagination={data?.pagination} hasFailed={isError} />}>
                <div ref={contentRef} className='flex grow flex-col'>
                    <ResourceTable
                        {...address}
                        label='API 토큰 목록'
                        columns={columns}
                        rows={isPastEnd ? undefined : data?.data}
                        getRowId={({ id }) => id.toString()}
                        getRowName={getTokenName}
                        empty={{ title: 'API 토큰이 없습니다', icon: <KeyRound /> }}
                        hasFailed={isError}
                        isRefreshing={isPlaceholderData}
                        onRetry={() => refetch()}
                    />
                </div>
            </ConsolePage>
            {target ? (
                <>
                    <QuickView
                        isOpen={openPanel === 'view'}
                        title={getTokenName(target)}
                        description='토큰의 권한'
                        items={[
                            { id: 'user', label: '사용자', value: target.userEmail },
                            { id: 'last4', label: '토큰', value: <ApiTokenHint last4={target.last4} /> },
                            { id: 'limit', label: '요청 한도', value: describeLimit(target.perMinute) },
                            { id: 'expires', label: '만료', value: renderExpiry(target) },
                            { id: 'used', label: '마지막 사용', value: renderLastUse(target) },
                            { id: 'created', label: '만든 날', value: <Timestamp value={target.createdAt} format='date' /> },
                        ]}
                        onOpenChange={(isOpen) => setOpenPanel(isOpen ? 'view' : null)}>
                        <ApiPermissionFacts permissions={target.permissions} />
                    </QuickView>
                    <ConfirmDialog
                        open={openPanel === 'revoke'}
                        onOpenChange={(isOpen) => setOpenPanel(isOpen ? 'revoke' : null)}
                        title={`'${getTokenName(target)}' 토큰을 폐기할까요?`}
                        description={getRevokeDescription(target)}
                        cancelLabel='취소'
                        confirmLabel='폐기'
                        pendingLabel='폐기하는 중'
                        onConfirm={handleRevoke}
                        onCloseAutoFocus={handleRevokeCloseFocus}
                    />
                </>
            ) : null}
        </>
    )
}

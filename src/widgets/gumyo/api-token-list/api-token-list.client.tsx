'use client'

import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { KeyRound, Trash2 } from 'lucide-react'
import { type FC, useRef, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { apiTokenListQueryOptions, useRevokeApiToken } from '@entities/gumyo/api-token/api-token.query'
import type { ApiTokenListQuery, OwnedApiToken } from '@entities/gumyo/api-token/api-token.schema'
import { ListFooter } from '@features/gumyo/list-footer/list-footer'
import { ListToggleGroup } from '@features/gumyo/list-toolbar/list-toggle-group'
import { type ListCondition, ListToolbar } from '@features/gumyo/list-toolbar/list-toolbar'
import { ResourceTable } from '@features/gumyo/resource-table/resource-table'
import type { ResourceTableColumn } from '@features/gumyo/resource-table/resource-table.type'
import { UserCell } from '@features/gumyo/user-cell/user-cell'
import { useLastPage } from '@shared/gumyo/hooks/use-last-page'
import { isMissing } from '@shared/gumyo/lib/error-message'
import { createListHref, createListSearch } from '@shared/gumyo/lib/list-query'
import { formatKstDateTime } from '@shared/lib/date'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'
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

const PATHNAME = '/admin/api-tokens'
const STATE_LABEL = { active: '유효', expired: '만료' } as const
const STATE_OPTIONS = [
    { value: 'active', label: STATE_LABEL.active },
    { value: 'expired', label: STATE_LABEL.expired },
]
const MUTED_CLASS_NAME = 'text-2xs text-muted-foreground'

const getTokenName = ({ name }: OwnedApiToken) => name || '이름 없는 토큰'

const getRevokeDescription = ({ userEmail, lastUsedAt }: OwnedApiToken) => {
    const usage = lastUsedAt ? `마지막 사용 ${formatKstDateTime(lastUsedAt)}` : '쓴 적 없음'
    return `${userEmail} · ${usage}. 이 토큰을 쓰는 곳에서 더는 접속할 수 없고 되돌릴 수 없습니다.`
}

const getConditions = ({ state }: ApiTokenListQuery): readonly ListCondition[] =>
    state ? [{ name: '상태', value: STATE_LABEL[state], params: ['state'] }] : []

export const ApiTokenList: FC<ApiTokenListProps> = ({ query, canRevoke, canOpenUsers }) => {
    const contentRef = useRef<HTMLDivElement>(null)

    const [revokeTarget, setRevokeTarget] = useState<OwnedApiToken | null>(null)
    const [isRevokeOpen, setIsRevokeOpen] = useState(false)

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

    const handleAskRevoke = (token: OwnedApiToken) => {
        setRevokeTarget(token)
        setIsRevokeOpen(true)
    }

    const handleRevoke = async () => {
        if (revokeTarget === null) return true

        try {
            await revoke(revokeTarget.id)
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

    const revokeColumn: ResourceTableColumn<OwnedApiToken> = {
        key: 'revoke',
        label: '폐기',
        isPriority: true,
        className: 'w-10 px-0! text-center',
        render: (token) => (
            <Button
                variant='ghost'
                size='bar-icon'
                aria-label={`${getTokenName(token)} 폐기`}
                data-token-revoke={token.id}
                onClick={() => handleAskRevoke(token)}
                className='w-10 text-muted-foreground hover:text-destructive'>
                <Trash2 aria-hidden='true' />
            </Button>
        ),
    }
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
        {
            key: 'expiresAt',
            label: '만료',
            render: ({ expiresAt }) =>
                expiresAt ? (
                    <span className='flex items-center gap-2 whitespace-nowrap'>
                        <Timestamp value={expiresAt} />
                        {Date.parse(expiresAt) < dataUpdatedAt ? <span className={MUTED_CLASS_NAME}>만료됨</span> : null}
                    </span>
                ) : (
                    <span className={MUTED_CLASS_NAME}>만료 없음</span>
                ),
        },
        {
            key: 'lastUsedAt',
            label: '마지막 사용',
            render: ({ lastUsedAt }) => (lastUsedAt ? <Timestamp value={lastUsedAt} /> : <span className={MUTED_CLASS_NAME}>쓴 적 없음</span>),
        },
        { key: 'createdAt', label: '만든 날', render: ({ createdAt }) => <Timestamp value={createdAt} format='date' /> },
        ...(canRevoke ? [revokeColumn] : []),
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
            {revokeTarget ? (
                <ConfirmDialog
                    open={isRevokeOpen}
                    onOpenChange={setIsRevokeOpen}
                    title={`'${getTokenName(revokeTarget)}' 토큰을 폐기할까요?`}
                    description={getRevokeDescription(revokeTarget)}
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

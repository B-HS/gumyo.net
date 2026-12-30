'use client'

import { useQuery } from '@tanstack/react-query'
import { Gauge, KeyRound, Plus, RotateCcw } from 'lucide-react'
import { type FC, useState } from 'react'
import { apiLimitQueryOptions, useResetUserApiLimit } from '@entities/gumyo/api-limit/api-limit.query'
import type { UserApiLimit } from '@entities/gumyo/api-limit/api-limit.schema'
import { ListFooter } from '@features/gumyo/list-footer/list-footer'
import { ResourceTable } from '@features/gumyo/resource-table/resource-table'
import type { ResourceTableColumn } from '@features/gumyo/resource-table/resource-table.type'
import { ROW_ICON_COLUMN_CLASS_NAME } from '@features/gumyo/resource-table/row-icon-column.constant'
import { RowMenuButton } from '@features/gumyo/resource-table/row-menu-button'
import { useRowFocusReturn } from '@features/gumyo/resource-table/use-row-focus-return'
import { UserCell } from '@features/gumyo/user-cell/user-cell'
import { isDoneOrMissing } from '@shared/gumyo/lib/error-message'
import { createListHref } from '@shared/gumyo/lib/list-query'
import { ActionMenu, type ActionMenuItem } from '@shared/ui/action-menu'
import { BarButton } from '@shared/ui/bar-button'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'
import { formatCount } from '@shared/ui/format-count'
import { Timestamp } from '@shared/ui/timestamp'
import { ApiLimitDialog, type ApiLimitTarget } from '@widgets/gumyo/api-limit-list/api-limit-dialog.client'
import { ConsolePage } from '@widgets/gumyo/console-page/console-page'

export type ApiLimitListProps = {
    /** Whether the viewer has `api-token:write`. */
    canWrite: boolean
    /** Whether the viewer has `user:list`, which finding a user takes. */
    canListUsers: boolean
    /** Whether the viewer has `user:get`. */
    canOpenUsers: boolean
}

const ADDRESS = { pathname: '/admin/api-tokens/limits', query: {} }
const TOKEN_LIST_PATH = '/admin/api-tokens'

/** How many requests programs may send in a minute: what counts for everybody, and who has a limit of their own. */
export const ApiLimitList: FC<ApiLimitListProps> = ({ canWrite, canListUsers, canOpenUsers }) => {
    const [target, setTarget] = useState<ApiLimitTarget>({ kind: 'default' })
    const [isEditOpen, setIsEditOpen] = useState(false)
    const [resetTarget, setResetTarget] = useState<UserApiLimit | null>(null)
    const [isResetOpen, setIsResetOpen] = useState(false)

    const { contentRef, returnFocusToRow } = useRowFocusReturn()
    const { data, isError, refetch } = useQuery(apiLimitQueryOptions())
    const { mutateAsync: reset } = useResetUserApiLimit()

    const targetLimit = target.kind === 'user' ? data?.users.find(({ userId }) => userId === target.userId)?.perMinute : undefined

    const handleEdit = (nextTarget: ApiLimitTarget) => {
        setTarget(nextTarget)
        setIsEditOpen(true)
    }

    const handleAskReset = (limit: UserApiLimit) => {
        setResetTarget(limit)
        setIsResetOpen(true)
    }

    const handleReset = async () => {
        if (resetTarget === null) return true

        return isDoneOrMissing(reset(resetTarget.userId))
    }

    const handleResetCloseFocus = (event: Event) => returnFocusToRow(event, resetTarget?.userId)

    const createMenuItems = (limit: UserApiLimit): ActionMenuItem[] => [
        ...(canWrite
            ? [
                  {
                      key: 'change',
                      label: '한도 바꾸기',
                      icon: <Gauge />,
                      onSelect: () => handleEdit({ kind: 'user', userId: limit.userId, userEmail: limit.userEmail }),
                  },
              ]
            : []),
        { key: 'tokens', label: '토큰 보기', icon: <KeyRound />, href: createListHref(TOKEN_LIST_PATH, {}, { userId: limit.userId }) },
        ...(canWrite ? [{ key: 'reset', label: '기본 한도로', icon: <RotateCcw />, onSelect: () => handleAskReset(limit) }] : []),
    ]

    const columns: readonly ResourceTableColumn<UserApiLimit>[] = [
        {
            key: 'user',
            label: '사용자',
            isPriority: true,
            className: 'max-md:max-w-48',
            render: ({ userId, userEmail }) => <UserCell userId={userId} email={userEmail} canOpenUsers={canOpenUsers} />,
        },
        {
            key: 'perMinute',
            label: '1분에',
            isPriority: true,
            render: ({ perMinute, isUnlimited }) => (
                <span className='inline-flex items-center gap-1.5 whitespace-nowrap tabular-nums'>
                    <span className={isUnlimited ? 'text-muted-foreground line-through' : undefined}>{formatCount(perMinute)}회</span>
                    {isUnlimited ? <span className='text-2xs text-muted-foreground'>관리자라 제한 없음</span> : null}
                </span>
            ),
        },
        { key: 'updatedAt', label: '바꾼 시각', render: ({ updatedAt }) => <Timestamp value={updatedAt} /> },
        {
            key: 'menu',
            label: '메뉴',
            isPriority: true,
            className: ROW_ICON_COLUMN_CLASS_NAME,
            render: (limit) => (
                <ActionMenu items={createMenuItems(limit)} trigger={<RowMenuButton aria-label={`${limit.userEmail} 메뉴`} rowId={limit.userId} />} />
            ),
        },
    ]

    const renderDefault = () => {
        if (data === undefined) return isError ? '불러오지 못함' : '불러오는 중'
        return `1분에 ${formatCount(data.defaultPerMinute)}회`
    }

    return (
        <>
            <ConsolePage
                title='API 요청 한도'
                end={
                    canWrite && canListUsers && data ? (
                        <BarButton label='사용자 추가' icon={<Plus />} tone='primary' onClick={() => handleEdit({ kind: 'new-user' })} />
                    ) : undefined
                }
                bottom={
                    <ListFooter
                        {...ADDRESS}
                        pagination={data && { total: data.users.length }}
                        hasFailed={isError}
                        note='한도를 따로 정한 사용자만 보입니다.'
                    />
                }>
                <div ref={contentRef} className='flex grow flex-col'>
                    <div className='flex min-h-14 shrink-0 items-stretch border-b border-border bg-card'>
                        <dl className='flex min-w-0 flex-1 flex-col justify-center gap-1 px-3.5 py-2.5'>
                            <div className='flex items-baseline gap-2.5'>
                                <dt className='text-xs text-muted-foreground'>기본 한도</dt>
                                <dd className='text-xs font-semibold tabular-nums'>{renderDefault()}</dd>
                            </div>
                            <dd className='text-2xs leading-4 text-muted-foreground'>
                                사용자마다 토큰을 모두 합쳐 셉니다. 관리자는 한도가 없습니다.
                            </dd>
                        </dl>
                        {canWrite && data ? (
                            <div className='flex w-20 shrink-0 border-s border-border *:flex-1'>
                                <BarButton label='바꾸기' aria-label='기본 한도 바꾸기' onClick={() => handleEdit({ kind: 'default' })} />
                            </div>
                        ) : null}
                    </div>
                    <ResourceTable
                        {...ADDRESS}
                        label='따로 정한 한도 목록'
                        columns={columns}
                        rows={data?.users}
                        getRowId={({ userId }) => userId}
                        getRowName={({ userEmail }) => userEmail}
                        empty={{ title: '한도를 따로 정한 사용자가 없습니다', description: '모두 기본 한도를 씁니다.', icon: <Gauge /> }}
                        hasFailed={isError}
                        onRetry={() => refetch()}
                    />
                </div>
            </ConsolePage>
            {data ? (
                <ApiLimitDialog
                    target={target}
                    perMinute={targetLimit ?? data.defaultPerMinute}
                    maxPerMinute={data.maxPerMinute}
                    open={isEditOpen}
                    onOpenChange={setIsEditOpen}
                />
            ) : null}
            {resetTarget && data ? (
                <ConfirmDialog
                    open={isResetOpen}
                    onOpenChange={setIsResetOpen}
                    title='기본 한도로 되돌릴까요?'
                    description={`${resetTarget.userEmail}의 한도가 1분에 ${formatCount(resetTarget.perMinute)}회에서 ${formatCount(data.defaultPerMinute)}회로 바뀝니다. 기본 한도를 바꾸면 함께 바뀝니다.`}
                    cancelLabel='취소'
                    confirmLabel='되돌리기'
                    pendingLabel='되돌리는 중'
                    isDestructive={false}
                    onConfirm={handleReset}
                    onCloseAutoFocus={handleResetCloseFocus}
                />
            ) : null}
        </>
    )
}

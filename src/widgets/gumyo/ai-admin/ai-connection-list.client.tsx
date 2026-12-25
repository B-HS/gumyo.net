'use client'

import { useQuery } from '@tanstack/react-query'
import { Bot, Ellipsis, Pause, Play, Trash2 } from 'lucide-react'
import { type FC, useRef, useState } from 'react'
import type { z } from 'zod'
import { Button } from '@sharpening/core/components/button'
import { aiConnectionListQueryOptions, useDeleteAiConnection, useSwitchAiConnection } from '@entities/gumyo/ai-admin/ai-admin.query'
import type { AiConnection, aiConnectionListQuerySchema } from '@entities/gumyo/ai-admin/ai-admin.schema'
import { AiConnectionStatusBadge } from '@features/gumyo/ai-connection/ai-connection-status-badge'
import { AI_PROVIDER_LABEL, AI_PROVIDER_OPTIONS } from '@features/gumyo/ai-connection/ai-provider-label.constant'
import { ListFooter } from '@features/gumyo/list-footer/list-footer'
import { ListSelect } from '@features/gumyo/list-toolbar/list-select.client'
import { type ListCondition, ListToolbar } from '@features/gumyo/list-toolbar/list-toolbar'
import { ResourceTable } from '@features/gumyo/resource-table/resource-table'
import type { ResourceTableColumn } from '@features/gumyo/resource-table/resource-table.type'
import { UserCell } from '@features/gumyo/user-cell/user-cell'
import { useLastPage } from '@shared/gumyo/hooks/use-last-page'
import { isMissing } from '@shared/gumyo/lib/error-message'
import { createListHref, createListSearch } from '@shared/gumyo/lib/list-query'
import { ActionMenu, type ActionMenuItem } from '@shared/ui/action-menu'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'
import { formatCount } from '@shared/ui/format-count'
import { SectionMoreLink } from '@shared/ui/section-more-link'
import { Timestamp } from '@shared/ui/timestamp'
import { useFocusHandoff } from '@shared/ui/use-focus-handoff'
import { AiConnectionQuickView } from '@widgets/gumyo/ai-admin/ai-connection-quick-view.client'
import { REAUTH_COUNT_QUERY } from '@widgets/gumyo/ai-admin/reauth-count-query.constant'
import { ConsolePage } from '@widgets/gumyo/console-page/console-page'
import { useUserCondition } from '@widgets/gumyo/user-filter/use-user-condition'
import { UserFilter } from '@widgets/gumyo/user-filter/user-filter.client'

type AiConnectionListProps = {
    query: z.output<typeof aiConnectionListQuerySchema>
    /** Whether the viewer has `ai:write`. */
    canWrite: boolean
    /** Whether the viewer has `ai:delete`. */
    canDelete: boolean
    /** Whether the viewer has `user:list`. */
    canListUsers: boolean
    /** Whether the viewer has `user:get`. */
    canOpenUsers: boolean
}

type ConfirmTarget = { connection: AiConnection; action: 'disable' | 'delete' }

const PATHNAME = '/admin/ai/providers'
const STATUS_LABEL = { active: '연결됨', reauth_required: '다시 로그인 필요', disabled: '사용 중지' } as const satisfies Record<
    AiConnection['status'],
    string
>
const STATUS_OPTIONS = Object.entries(STATUS_LABEL).map(([value, label]) => ({ value, label }))
const REAUTH_NOTE = '사용자가 다시 연결해야 합니다.'
const CONFIRM_TEXT = {
    disable: { question: '연결의 사용을 중지할까요?', note: '이 연결로 대화할 수 없게 됩니다. 본인이 다시 켤 수 있습니다.', label: '사용 중지' },
    delete: { question: '연결을 삭제할까요?', note: '대화는 남지만 사용자가 다시 연결해야 쓸 수 있습니다.', label: '삭제' },
} as const satisfies Record<ConfirmTarget['action'], { question: string; note: string; label: string }>

const getConditions = ({ provider, status }: AiConnectionListProps['query']): readonly ListCondition[] => [
    ...(provider ? [{ name: '제공자', value: AI_PROVIDER_LABEL[provider], params: ['provider'] }] : []),
    ...(status ? [{ name: '상태', value: STATUS_LABEL[status], params: ['status'] }] : []),
]

const needsReauth = ({ status, statusDetail }: AiConnection) => status === 'reauth_required' || (status === 'disabled' && statusDetail !== null)

const findTable = (leaving: HTMLElement) => {
    const table = leaving.closest<HTMLElement>('[data-slot=resource-table]')

    return () => table
}

export const AiConnectionList: FC<AiConnectionListProps> = ({ query, canWrite, canDelete, canListUsers, canOpenUsers }) => {
    const contentRef = useRef<HTMLDivElement>(null)

    const [quickViewConnection, setQuickViewConnection] = useState<AiConnection | null>(null)
    const [isQuickViewOpen, setIsQuickViewOpen] = useState(false)
    const [confirmTarget, setConfirmTarget] = useState<ConfirmTarget | null>(null)
    const [isConfirmOpen, setIsConfirmOpen] = useState(false)

    const { data, isError, isPlaceholderData, refetch } = useQuery(aiConnectionListQueryOptions(query))
    const { data: reauthPage } = useQuery(aiConnectionListQueryOptions(REAUTH_COUNT_QUERY))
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
    const { mutate: switchConnection, mutateAsync: switchConnectionAsync, isPending: isSwitching } = useSwitchAiConnection()
    const { mutateAsync: deleteConnection } = useDeleteAiConnection()
    const menuRef = useFocusHandoff(findTable)

    const address = { pathname: PATHNAME, query }
    const reauthCount = reauthPage?.pagination.total ?? 0
    const confirmText = CONFIRM_TEXT[confirmTarget?.action ?? 'disable']

    const handleQuickView = (connection: AiConnection) => {
        setQuickViewConnection(connection)
        setIsQuickViewOpen(true)
    }

    const handleAsk = (target: ConfirmTarget) => {
        setConfirmTarget(target)
        setIsConfirmOpen(true)
    }

    const handleConfirm = async () => {
        if (confirmTarget === null) return true

        const { connection, action } = confirmTarget
        try {
            await (action === 'delete' ? deleteConnection(connection.id) : switchConnectionAsync({ id: connection.id, status: 'disabled' }))
            return true
        } catch (error) {
            return isMissing(error)
        }
    }

    const handleConfirmCloseFocus = (event: Event) => {
        event.preventDefault()
        const button = contentRef.current?.querySelector<HTMLElement>(`[data-connection-menu='${confirmTarget?.connection.id}']`)
        const table = contentRef.current?.querySelector<HTMLElement>('[data-slot=resource-table]')
        ;(button ?? table)?.focus()
    }

    const createMenuItems = (connection: AiConnection): ActionMenuItem[] => [
        ...(canWrite && connection.status !== 'active'
            ? [
                  {
                      key: 'resume',
                      label: '재개',
                      icon: <Play />,
                      isDisabled: isSwitching || needsReauth(connection),
                      onSelect: () => switchConnection({ id: connection.id, status: 'active' }),
                  },
              ]
            : []),
        ...(canWrite && connection.status !== 'disabled'
            ? [{ key: 'disable', label: '사용 중지', icon: <Pause />, onSelect: () => handleAsk({ connection, action: 'disable' }) }]
            : []),
        ...(canDelete
            ? [
                  {
                      key: 'delete',
                      label: '삭제',
                      icon: <Trash2 />,
                      isDestructive: true,
                      onSelect: () => handleAsk({ connection, action: 'delete' }),
                  },
              ]
            : []),
    ]

    const menuColumn: ResourceTableColumn<AiConnection> = {
        key: 'menu',
        label: '메뉴',
        isPriority: true,
        className: 'w-10 px-0! text-center',
        render: (connection) => (
            <ActionMenu
                label={canWrite && needsReauth(connection) ? REAUTH_NOTE : undefined}
                items={createMenuItems(connection)}
                trigger={
                    <Button
                        ref={menuRef}
                        variant='ghost'
                        size='bar-icon'
                        aria-label={`${connection.userEmail} ${connection.displayName} 메뉴`}
                        data-connection-menu={connection.id}
                        className='w-10 text-muted-foreground hover:text-foreground'>
                        <Ellipsis aria-hidden='true' />
                    </Button>
                }
            />
        ),
    }
    const columns: readonly ResourceTableColumn<AiConnection>[] = [
        {
            key: 'user',
            label: '사용자',
            isPriority: true,
            render: ({ userId, userEmail }) => <UserCell userId={userId} email={userEmail} canOpenUsers={canOpenUsers} />,
        },
        { key: 'provider', label: '제공자', render: ({ provider }) => AI_PROVIDER_LABEL[provider] },
        {
            key: 'displayName',
            label: '이름',
            render: ({ displayName }) => (
                <span title={displayName} className='block max-w-56 truncate leading-normal'>
                    {displayName}
                </span>
            ),
        },
        { key: 'status', label: '상태', isPriority: true, render: ({ status }) => <AiConnectionStatusBadge status={status} /> },
        {
            key: 'lastUsedAt',
            label: '마지막 사용',
            render: ({ lastUsedAt }) =>
                lastUsedAt ? <Timestamp value={lastUsedAt} /> : <span className='text-2xs text-muted-foreground'>사용 안 함</span>,
        },
        { key: 'createdAt', label: '만든 날', render: ({ createdAt }) => <Timestamp value={createdAt} format='date' /> },
        ...(canWrite || canDelete ? [menuColumn] : []),
    ]

    return (
        <>
            <ConsolePage
                title='AI 연결'
                scrollKey={createListSearch(query)}
                toolbar={
                    <>
                        <ListToolbar
                            {...address}
                            label='AI 연결'
                            search={{ label: '이메일이나 이름', placeholder: '이메일, 이름' }}
                            conditions={[...getConditions(query), ...(userCondition ? [userCondition] : [])]}>
                            <ListSelect {...address} label='제공자' param='provider' allLabel='전체 제공자' options={AI_PROVIDER_OPTIONS} />
                            <ListSelect {...address} label='상태' param='status' allLabel='전체 상태' options={STATUS_OPTIONS} />
                            <UserFilter {...address} condition={userCondition} canListUsers={canListUsers} />
                        </ListToolbar>
                        {reauthCount > 0 ? (
                            <SectionMoreLink
                                variant='foot'
                                href={createListHref(PATHNAME, {}, { status: REAUTH_COUNT_QUERY.status })}
                                label={`다시 로그인해야 하는 연결 ${formatCount(reauthCount)}개`}
                                className='shrink-0 border-t-0 border-b'
                            />
                        ) : null}
                    </>
                }
                bottom={<ListFooter {...address} pagination={data?.pagination} hasFailed={isError} />}>
                <div ref={contentRef} className='flex grow flex-col'>
                    <ResourceTable
                        {...address}
                        label='AI 연결 목록'
                        columns={columns}
                        rows={isPastEnd ? undefined : data?.data}
                        getRowId={({ id }) => id.toString()}
                        getRowName={({ userEmail, displayName }) => `${userEmail} ${displayName}`}
                        empty={{ title: 'AI 연결이 없습니다', icon: <Bot /> }}
                        hasFailed={isError}
                        isRefreshing={isPlaceholderData}
                        onRetry={() => refetch()}
                        onQuickView={handleQuickView}
                    />
                </div>
            </ConsolePage>
            {quickViewConnection ? (
                <AiConnectionQuickView connection={quickViewConnection} isOpen={isQuickViewOpen} onOpenChange={setIsQuickViewOpen} />
            ) : null}
            <ConfirmDialog
                open={isConfirmOpen}
                onOpenChange={setIsConfirmOpen}
                title={`'${confirmTarget?.connection.displayName ?? ''}' ${confirmText.question}`}
                description={`${confirmTarget?.connection.userEmail ?? '사용자'}의 연결입니다. ${confirmText.note}`}
                cancelLabel='취소'
                confirmLabel={confirmText.label}
                isDestructive={confirmTarget?.action === 'delete'}
                onConfirm={handleConfirm}
                onCloseAutoFocus={handleConfirmCloseFocus}
            />
        </>
    )
}

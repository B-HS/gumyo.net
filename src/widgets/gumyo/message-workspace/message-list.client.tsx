'use client'

import { MessageSquare, RotateCcw, Trash2 } from 'lucide-react'
import Link from 'next/link'
import { type FC, useEffect, useRef } from 'react'
import { Button } from '@sharpening/core/components/button'
import type { AdminMessageRecord } from '@entities/blog-message/blog-message.schema'
import { ConsoleTabs } from '@features/gumyo/console-tabs/console-tabs'
import { ListSelect } from '@features/gumyo/list-toolbar/list-select.client'
import { type ListCondition, ListToolbar } from '@features/gumyo/list-toolbar/list-toolbar'
import { SplitPane } from '@features/gumyo/split-view/split-pane'
import type { Paginated } from '@shared/api/api-envelope'
import { PAGE_NAV_LABELS } from '@shared/gumyo/constants/label'
import { useLastPage } from '@shared/gumyo/hooks/use-last-page'
import { createListHref, createListSearch, createResetHref, hasListConditions } from '@shared/gumyo/lib/list-query'
import { getPageOffset } from '@shared/lib/pagination'
import { BarIconButton } from '@shared/ui/bar-icon-button'
import { CountText } from '@shared/ui/count-text'
import { EmptyState } from '@shared/ui/empty-state'
import { formatCount } from '@shared/ui/format-count'
import { listNearControls } from '@shared/ui/list-near-controls'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import { PageNav } from '@shared/ui/page-nav'
import { RowList } from '@shared/ui/row-list'
import { useFocusHandoff } from '@shared/ui/use-focus-handoff'
import { getMessageAuthor } from '@widgets/gumyo/message-workspace/get-message-author'
import { createMessageHref, MESSAGE_LIST_PATH, type MessageListAddress } from '@widgets/gumyo/message-workspace/message-list-query'
import { MessageRow } from '@widgets/gumyo/message-workspace/message-row'
import { useMessageDelete } from '@widgets/gumyo/message-workspace/use-message-delete'
import { useUserCondition } from '@widgets/gumyo/user-filter/use-user-condition'
import { UserFilter } from '@widgets/gumyo/user-filter/user-filter.client'

export type MessageListProps = {
    query: MessageListAddress
    list: Paginated<AdminMessageRecord>
    /** Message that is open next to the list. */
    selectedId?: string
    /** Whether the viewer has `message:delete`. */
    canDelete: boolean
    /** Whether the viewer has `message:write`. */
    canRestore: boolean
    /** Whether the viewer has `user:list`. */
    canListUsers: boolean
    /** Whether the viewer has `user:get`. */
    canOpenUsers: boolean
}

const LIST_LABEL = '메시지 목록'
const DELETED_LABEL = { include: '지운 것 포함', only: '지운 것만' } as const
const KIND_LABEL = { post: '글', reply: '답글', retweet: '다시 올림' } as const
const DELETED_OPTIONS = Object.entries(DELETED_LABEL).map(([value, label]) => ({ value, label }))
const KIND_OPTIONS = Object.entries(KIND_LABEL).map(([value, label]) => ({ value, label }))
const ACTION_SELECTOR = '[data-slot=bar-icon-button]'
const CURRENT_ROW_SELECTOR = '[aria-current=page]'

const getConditions = ({ deleted, kind }: MessageListAddress): readonly ListCondition[] => [
    ...(deleted ? [{ name: '삭제 여부', value: DELETED_LABEL[deleted], params: ['deleted'] }] : []),
    ...(kind ? [{ name: '유형', value: KIND_LABEL[kind], params: ['kind'] }] : []),
]

const getRange = ({ page, limit, total }: Paginated<AdminMessageRecord>['pagination']) =>
    `${formatCount(getPageOffset(page, limit) + 1)}–${formatCount(Math.min(page * limit, total))}`

export const MessageList: FC<MessageListProps> = ({ query, list, selectedId, canDelete, canRestore, canListUsers, canOpenUsers }) => {
    const listRef = useRef<HTMLDivElement>(null)

    const { data: messages, pagination } = list
    const isPastEnd = useLastPage({
        page: query.page,
        totalPages: pagination.totalPages,
        getHref: (page) => createListHref(MESSAGE_LIST_PATH, query, { page }),
    })
    const userCondition = useUserCondition({ userId: query.userId, canOpenUsers, firstEmail: messages[0]?.userEmail })
    const { remove, restore, isBusy } = useMessageDelete({ canRestore })
    const actionRef = useFocusHandoff((leaving) => {
        const nearActions = listNearControls(leaving, ACTION_SELECTOR)
        return () => nearActions.find(({ isConnected }) => isConnected)
    })

    const address = { pathname: MESSAGE_LIST_PATH, query }

    const renderAction = (message: AdminMessageRecord) => {
        const isDeleted = message.deletedAt !== null
        if (isDeleted ? !canRestore : !canDelete) return undefined

        const name = isDeleted ? '되살리기' : '삭제'
        return (
            <BarIconButton
                ref={actionRef}
                label={`${getMessageAuthor(message)}의 메시지 ${name}`}
                line='none'
                tooltipSide='left'
                aria-disabled={isBusy || undefined}
                onClick={() => {
                    if (!isBusy) (isDeleted ? restore : remove)(message.id)
                }}>
                {isDeleted ? <RotateCcw aria-hidden='true' /> : <Trash2 aria-hidden='true' />}
            </BarIconButton>
        )
    }

    const renderResult = () => {
        if (isPastEnd) return <ListSkeleton label={`${LIST_LABEL} 불러오는 중`} variant='double' />

        if (messages.length > 0)
            return (
                <RowList label={LIST_LABEL}>
                    {messages.map((message) => (
                        <MessageRow
                            key={message.id}
                            message={message}
                            href={createMessageHref(message.id, query)}
                            isCurrent={message.id === selectedId}
                            action={renderAction(message)}
                        />
                    ))}
                </RowList>
            )

        return hasListConditions(query) ? (
            <EmptyState
                icon={<MessageSquare />}
                title='조건에 맞는 메시지가 없습니다'
                action={
                    <Button asChild variant='outline' size='sm'>
                        <Link href={createResetHref(address)} scroll={false} prefetch={false}>
                            조건 초기화
                        </Link>
                    </Button>
                }
            />
        ) : (
            <EmptyState icon={<MessageSquare />} title='메시지가 없습니다' />
        )
    }

    useEffect(() => {
        if (selectedId !== undefined) listRef.current?.querySelector(CURRENT_ROW_SELECTOR)?.scrollIntoView({ block: 'nearest' })
    }, [selectedId])

    return (
        <SplitPane
            label={LIST_LABEL}
            title='메시지'
            count={<CountText value={pagination.total} unit='개' />}
            scrollKey={createListSearch(query)}
            toolbar={
                <>
                    <ConsoleTabs />
                    <ListToolbar
                        {...address}
                        label='메시지'
                        search={{ label: '본문', placeholder: '본문' }}
                        conditions={[...getConditions(query), ...(userCondition ? [userCondition] : [])]}>
                        <ListSelect {...address} label='삭제 여부' param='deleted' allLabel='지운 것 제외' options={DELETED_OPTIONS} />
                        <ListSelect {...address} label='유형' param='kind' allLabel='전체 유형' options={KIND_OPTIONS} />
                        <UserFilter {...address} condition={userCondition} canListUsers={canListUsers} />
                    </ListToolbar>
                </>
            }
            bottom={
                <PageNav
                    page={pagination.page}
                    totalPages={pagination.totalPages}
                    labels={PAGE_NAV_LABELS}
                    prefetch={false}
                    getHref={(page) => createListHref(MESSAGE_LIST_PATH, query, { page })}
                    leading={
                        <span role='status' className='shrink-0 font-mono text-2xs whitespace-nowrap text-muted-foreground tabular-nums'>
                            {messages.length > 0 ? getRange(pagination) : '0개'}
                        </span>
                    }
                />
            }>
            <div ref={listRef} className='flex grow flex-col'>
                {renderResult()}
            </div>
        </SplitPane>
    )
}

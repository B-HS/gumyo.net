'use client'

import { useQuery } from '@tanstack/react-query'
import { MessagesSquare } from 'lucide-react'
import type { FC } from 'react'
import type { z } from 'zod'
import { aiSessionListQueryOptions } from '@entities/gumyo/ai-admin/ai-admin.query'
import type { AdminAiSession, aiSessionListQuerySchema } from '@entities/gumyo/ai-admin/ai-admin.schema'
import { AI_PROVIDER_OPTIONS } from '@features/gumyo/ai-connection/ai-provider-option.constant'
import { ListFooter } from '@features/gumyo/list-footer/list-footer'
import { ListSelect } from '@features/gumyo/list-toolbar/list-select.client'
import { type ListCondition, ListToolbar } from '@features/gumyo/list-toolbar/list-toolbar'
import { ResourceTable } from '@features/gumyo/resource-table/resource-table'
import type { ResourceTableColumn } from '@features/gumyo/resource-table/resource-table.type'
import { UserCell } from '@features/gumyo/user-cell/user-cell'
import { AI_PROVIDER_LABEL } from '@shared/constants/ai-provider'
import { UNTITLED_LABEL } from '@shared/gumyo/constants/label'
import { useLastPage } from '@shared/gumyo/hooks/use-last-page'
import { createListHref, createListSearch } from '@shared/gumyo/lib/list-query'
import { formatCount } from '@shared/ui/format-count'
import { SearchForm } from '@shared/ui/search-form'
import { Timestamp } from '@shared/ui/timestamp'
import { ConsolePage } from '@widgets/gumyo/console-page/console-page'
import { useUserCondition } from '@widgets/gumyo/user-filter/use-user-condition'
import { UserFilter } from '@widgets/gumyo/user-filter/user-filter.client'

type AiSessionListProps = {
    query: z.output<typeof aiSessionListQuerySchema>
    /** Whether the viewer has `user:list`. */
    canListUsers: boolean
    /** Whether the viewer has `user:get`. */
    canOpenUsers: boolean
}

const PATHNAME = '/admin/ai/sessions'
const FEATURE_LABEL = '기능'
const MUTED_CLASS_NAME = 'text-2xs text-muted-foreground'

const getConditions = ({ provider, featureKey }: AiSessionListProps['query']): readonly ListCondition[] => [
    ...(provider ? [{ name: '제공자', value: AI_PROVIDER_LABEL[provider], params: ['provider'] }] : []),
    ...(featureKey ? [{ name: FEATURE_LABEL, value: featureKey, params: ['featureKey'], isMono: true }] : []),
]

export const AiSessionList: FC<AiSessionListProps> = ({ query, canListUsers, canOpenUsers }) => {
    const { data, isError, isPlaceholderData, refetch } = useQuery(aiSessionListQueryOptions(query))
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

    const address = { pathname: PATHNAME, query }

    const columns: readonly ResourceTableColumn<AdminAiSession>[] = [
        {
            key: 'user',
            label: '사용자',
            render: ({ userId, userEmail }) => <UserCell userId={userId} email={userEmail} canOpenUsers={canOpenUsers} />,
        },
        {
            key: 'title',
            label: '제목',
            isPriority: true,
            render: ({ title }) =>
                title ? (
                    <span title={title} className='block max-w-48 truncate leading-normal md:max-w-80'>
                        {title}
                    </span>
                ) : (
                    <span className={MUTED_CLASS_NAME}>{UNTITLED_LABEL}</span>
                ),
        },
        { key: 'provider', label: '제공자', render: ({ provider }) => AI_PROVIDER_LABEL[provider] },
        {
            key: 'modelId',
            label: '모델',
            render: ({ modelId }) => (
                <span title={modelId} className='block max-w-56 truncate font-mono text-2xs leading-normal'>
                    {modelId}
                </span>
            ),
        },
        { key: 'featureKey', label: FEATURE_LABEL, className: 'font-mono text-2xs', render: ({ featureKey }) => featureKey },
        {
            key: 'messageCount',
            label: '메시지 수',
            align: 'end',
            className: 'font-mono text-2xs tabular-nums',
            render: ({ messageCount }) => formatCount(messageCount),
        },
        {
            key: 'lastMessageAt',
            label: '마지막 메시지',
            isPriority: true,
            render: ({ lastMessageAt }) => (lastMessageAt ? <Timestamp value={lastMessageAt} /> : <span className={MUTED_CLASS_NAME}>없음</span>),
        },
    ]

    return (
        <ConsolePage
            title='AI 대화'
            scrollKey={createListSearch(query)}
            toolbar={
                <ListToolbar
                    {...address}
                    label='AI 대화'
                    search={{ label: '이메일이나 제목', placeholder: '이메일, 제목' }}
                    conditions={[...getConditions(query), ...(userCondition ? [userCondition] : [])]}>
                    <ListSelect {...address} label='제공자' param='provider' allLabel='전체 제공자' options={AI_PROVIDER_OPTIONS} />
                    <SearchForm
                        action={PATHNAME}
                        name='featureKey'
                        defaultValue={query.featureKey ?? ''}
                        keptParams={{ q: query.q, userId: query.userId, provider: query.provider }}
                        formLabel='기능으로 거르기'
                        inputLabel={FEATURE_LABEL}
                        placeholder={FEATURE_LABEL}
                        submitLabel='찾기'
                        className='min-w-52 border-e border-border'
                    />
                    <UserFilter {...address} condition={userCondition} canListUsers={canListUsers} />
                </ListToolbar>
            }
            bottom={<ListFooter {...address} pagination={data?.pagination} hasFailed={isError} />}>
            <ResourceTable
                {...address}
                label='AI 대화 목록'
                columns={columns}
                rows={isPastEnd ? undefined : data?.data}
                getRowId={({ id }) => id}
                getRowName={({ title }) => title ?? UNTITLED_LABEL}
                empty={{ title: 'AI 대화가 없습니다', icon: <MessagesSquare /> }}
                hasFailed={isError}
                isRefreshing={isPlaceholderData}
                onRetry={() => refetch()}
            />
        </ConsolePage>
    )
}

'use client'

import { useQuery } from '@tanstack/react-query'
import { TextQuote } from 'lucide-react'
import type { FC } from 'react'
import type { z } from 'zod'
import { aiPromptListQueryOptions } from '@entities/gumyo/ai-admin/ai-admin.query'
import { AI_PROMPT_STAGES, type AiPrompt, type aiPromptListQuerySchema } from '@entities/gumyo/ai-admin/ai-admin.schema'
import { ListFooter } from '@features/gumyo/list-footer/list-footer'
import { ListSelect } from '@features/gumyo/list-toolbar/list-select.client'
import { ListToggleGroup } from '@features/gumyo/list-toolbar/list-toggle-group'
import { type ListCondition, ListToolbar } from '@features/gumyo/list-toolbar/list-toolbar'
import { ResourceTable } from '@features/gumyo/resource-table/resource-table'
import type { ResourceTableColumn } from '@features/gumyo/resource-table/resource-table.type'
import { StatusBadge } from '@features/gumyo/status-badge/status-badge'
import { UserCell } from '@features/gumyo/user-cell/user-cell'
import { useLastPage } from '@shared/gumyo/hooks/use-last-page'
import { createListHref, createListSearch } from '@shared/gumyo/lib/list-query'
import { ConsolePage } from '@widgets/gumyo/console-page/console-page'
import { useUserCondition } from '@widgets/gumyo/user-filter/use-user-condition'
import { UserFilter } from '@widgets/gumyo/user-filter/user-filter.client'

type AiPromptListProps = {
    query: z.output<typeof aiPromptListQuerySchema>
    /** Whether the viewer has `user:list`. */
    canListUsers: boolean
    /** Whether the viewer has `user:get`. */
    canOpenUsers: boolean
}

const PATHNAME = '/admin/ai/prompts'
const STAGE_OPTIONS = AI_PROMPT_STAGES.map((stage) => ({ value: stage, label: stage }))
const ACTIVE_LABEL = '사용'
const INACTIVE_LABEL = '사용 안 함'
const ACTIVE_OPTIONS = [
    { value: 'true', label: ACTIVE_LABEL },
    { value: 'false', label: INACTIVE_LABEL },
]

const getConditions = ({ stage, featureKey, isActive }: AiPromptListProps['query']): readonly ListCondition[] => [
    ...(stage ? [{ name: '단계', value: stage, params: ['stage'], isMono: true }] : []),
    ...(featureKey ? [{ name: '기능', value: featureKey, params: ['featureKey'], isMono: true }] : []),
    ...(isActive === undefined ? [] : [{ name: '사용 여부', value: isActive ? ACTIVE_LABEL : INACTIVE_LABEL, params: ['isActive'] }]),
]

export const AiPromptList: FC<AiPromptListProps> = ({ query, canListUsers, canOpenUsers }) => {
    const { data, isError, isPlaceholderData, refetch } = useQuery(aiPromptListQueryOptions(query))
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

    const columns: readonly ResourceTableColumn<AiPrompt>[] = [
        {
            key: 'user',
            label: '사용자',
            render: ({ userId, userEmail }) => <UserCell userId={userId} email={userEmail} canOpenUsers={canOpenUsers} />,
        },
        {
            key: 'name',
            label: '이름',
            isPriority: true,
            render: ({ name }) => (
                <span title={name} className='block max-w-32 truncate leading-normal font-medium md:max-w-56'>
                    {name}
                </span>
            ),
        },
        {
            key: 'description',
            label: '설명',
            render: ({ description }) =>
                description ? (
                    <span title={description} className='block max-w-80 truncate leading-normal'>
                        {description}
                    </span>
                ) : null,
        },
        { key: 'stage', label: '단계', isPriority: true, className: 'font-mono text-2xs', render: ({ stage }) => stage },
        { key: 'featureKey', label: '기능', className: 'font-mono text-2xs', render: ({ featureKey }) => featureKey },
        { key: 'sortOrder', label: '순서', align: 'end', className: 'font-mono text-2xs tabular-nums', render: ({ sortOrder }) => sortOrder },
        {
            key: 'isActive',
            label: '사용 여부',
            isPriority: true,
            render: ({ isActive }) => <StatusBadge tone={isActive ? 'success' : 'neutral'} label={isActive ? ACTIVE_LABEL : INACTIVE_LABEL} />,
        },
    ]

    return (
        <ConsolePage
            title='AI 프롬프트'
            scrollKey={createListSearch(query)}
            toolbar={
                <ListToolbar
                    {...address}
                    label='AI 프롬프트'
                    search={{ label: '이메일이나 이름', placeholder: '이메일, 이름' }}
                    conditions={[...getConditions(query), ...(userCondition ? [userCondition] : [])]}>
                    <ListSelect {...address} label='단계' param='stage' allLabel='전체 단계' options={STAGE_OPTIONS} />
                    <ListToggleGroup {...address} label='사용 여부' param='isActive' allLabel='전체' options={ACTIVE_OPTIONS} />
                    <UserFilter {...address} condition={userCondition} canListUsers={canListUsers} />
                </ListToolbar>
            }
            bottom={<ListFooter {...address} pagination={data?.pagination} hasFailed={isError} />}>
            <ResourceTable
                {...address}
                label='AI 프롬프트 목록'
                columns={columns}
                rows={isPastEnd ? undefined : data?.data}
                getRowId={({ id }) => id.toString()}
                getRowName={({ name }) => name}
                empty={{ title: 'AI 프롬프트가 없습니다', icon: <TextQuote /> }}
                hasFailed={isError}
                isRefreshing={isPlaceholderData}
                onRetry={() => refetch()}
            />
        </ConsolePage>
    )
}

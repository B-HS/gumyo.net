'use client'

import { ListFilter } from 'lucide-react'
import type { FC } from 'react'
import { DropdownMenu, DropdownMenuContent, DropdownMenuLabel, DropdownMenuTrigger } from '@sharpening/core/components/dropdown-menu'
import type { AdminPostCounts } from '@entities/post/post-admin.schema'
import {
    ARTICLE_LIST_STATUSES,
    ARTICLE_STATUS_LABEL,
    ARTICLE_UNFILTERED_STATUS,
    type ArticleListStatus,
} from '@features/blog/article-list/article-list.constant'
import type { ArticleListQuery } from '@features/blog/article-list/article-list-query.type'
import { buildArticleListHref } from '@features/blog/article-list/build-article-list-href'
import { toArticleStatusCounts } from '@features/blog/article-list/to-article-status-counts'
import { useSearchNavigation } from '@shared/hooks/use-search-navigation'
import { BarButton } from '@shared/ui/bar-button'
import { CountText } from '@shared/ui/count-text'
import { RadioMenuGroup } from '@shared/ui/radio-menu-group'

const MENU_LABEL = '공개 상태'

type ArticleStatusMenuProps = {
    query: ArticleListQuery
    counts?: AdminPostCounts
}

export const ArticleStatusMenu: FC<ArticleStatusMenuProps> = ({ query, counts }) => {
    const current: ArticleListStatus = query.status ?? ARTICLE_UNFILTERED_STATUS
    const currentLabel = ARTICLE_STATUS_LABEL[current]
    const statusCounts = counts ? toArticleStatusCounts(counts) : undefined
    const options = ARTICLE_LIST_STATUSES.map((status) => ({
        value: status,
        label: (
            <>
                <span>{ARTICLE_STATUS_LABEL[status]}</span>
                {statusCounts ? <CountText value={statusCounts[status]} unit='편' className='ms-auto' /> : null}
            </>
        ),
    }))

    const { isPending, navigate } = useSearchNavigation()

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <BarButton
                    isCollapsible
                    label={currentLabel}
                    icon={<ListFilter />}
                    hasSelection={query.status !== undefined}
                    aria-label={`공개 상태로 좁히기, 현재 ${currentLabel}`}
                    aria-busy={isPending || undefined}
                />
            </DropdownMenuTrigger>
            <DropdownMenuContent align='end'>
                <DropdownMenuLabel>{MENU_LABEL}</DropdownMenuLabel>
                <RadioMenuGroup
                    aria-label={MENU_LABEL}
                    value={current}
                    options={options}
                    onChange={(status) => navigate(buildArticleListHref({ ...query, status, page: 1 }))}
                />
            </DropdownMenuContent>
        </DropdownMenu>
    )
}

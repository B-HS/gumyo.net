'use client'

import type { FC } from 'react'
import type { AdminCategoryItem } from '@entities/category/category.schema'
import type { AdminPostCounts } from '@entities/post/post-admin.schema'
import { POST_STATUS_LABEL } from '@entities/post/post-status.constant'
import type { TagItem } from '@entities/tag/tag.schema'
import { ListSelect } from '@features/gumyo/list-toolbar/list-select.client'
import { type ListCondition, ListToolbar } from '@features/gumyo/list-toolbar/list-toolbar'
import { OptionCombobox } from '@features/option-combobox/option-combobox'
import { createListHref } from '@shared/gumyo/lib/list-query'
import { useSearchNavigation } from '@shared/hooks/use-search-navigation'
import { BarLinkGroup } from '@shared/ui/bar-link-group'
import { NOTICE_LABEL } from '@widgets/gumyo/post-list/post-label.constant'
import { POST_KEYWORD_MAX_LENGTH, POST_LIST_PATH, POST_STATUS_FILTERS, type PostListAddress } from '@widgets/gumyo/post-list/post-list-query'

type PostToolbarProps = {
    query: PostListAddress
    counts: AdminPostCounts
    categories: readonly AdminCategoryItem[]
    tags: readonly TagItem[]
}

const ALL_STATUSES = 'all'
const NOTICE_OPTIONS = Object.entries(NOTICE_LABEL).map(([value, label]) => ({ value, label }))
const TAG_LABELS = { search: '태그 찾기', searchPlaceholder: '태그 이름', list: '태그', empty: '찾는 태그가 없습니다.' } as const

export const PostToolbar: FC<PostToolbarProps> = ({ query, counts, categories, tags }) => {
    const { navigate } = useSearchNavigation()

    const address = { pathname: POST_LIST_PATH, query }
    const { status, categoryId, tagId, isNotice } = query
    const tagName = tags.find((tag) => tag.tagId === tagId)?.tag
    const conditions: readonly ListCondition[] = [
        ...(status ? [{ name: '상태', value: POST_STATUS_LABEL[status], params: ['status'] }] : []),
        ...(categoryId === undefined
            ? []
            : [
                  {
                      name: '카테고리',
                      value: categories.find((category) => category.categoryId === categoryId)?.category ?? '없는 카테고리',
                      params: ['categoryId'],
                  },
              ]),
        ...(tagId === undefined ? [] : [{ name: '태그', value: tagName ?? '없는 태그', params: ['tagId'] }]),
        ...(isNotice ? [{ name: '공지', value: NOTICE_LABEL[isNotice], params: ['isNotice'] }] : []),
    ]

    return (
        <ListToolbar
            {...address}
            label='글'
            search={{ label: '제목, 본문, 태그', placeholder: '제목, 본문, 태그', maxLength: POST_KEYWORD_MAX_LENGTH }}
            conditions={conditions}>
            <BarLinkGroup
                label='상태'
                value={status ?? ALL_STATUSES}
                items={[
                    { value: ALL_STATUSES, label: '전체', href: createListHref(POST_LIST_PATH, query, { status: undefined }) },
                    ...POST_STATUS_FILTERS.map((value) => ({
                        value,
                        label: POST_STATUS_LABEL[value],
                        count: counts[value],
                        href: createListHref(POST_LIST_PATH, query, { status: value }),
                    })),
                ]}
                className='shrink-0'
            />
            <ListSelect
                {...address}
                label='카테고리'
                param='categoryId'
                allLabel='전체 카테고리'
                options={categories.map(({ categoryId: id, category, isHide }) => ({
                    value: id.toString(),
                    label: isHide ? `${category} (숨김)` : category,
                }))}
            />
            <OptionCombobox
                variant='bar'
                label='태그'
                options={tags.map(({ tagId: id, tag }) => ({ value: id.toString(), label: tag }))}
                value={tagId?.toString() ?? null}
                placeholder='전체 태그'
                labels={TAG_LABELS}
                onChange={(value) => navigate(createListHref(POST_LIST_PATH, query, { tagId: value }))}
                className='max-w-56'
            />
            <ListSelect {...address} label='공지' param='isNotice' allLabel='공지 전체' options={NOTICE_OPTIONS} />
        </ListToolbar>
    )
}

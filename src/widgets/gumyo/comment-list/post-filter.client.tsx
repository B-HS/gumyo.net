'use client'

import { type FC } from 'react'
import { postOptionListQueryOptions } from '@entities/gumyo/post-option/post-option.query'
import { SearchPicker } from '@features/gumyo/search-picker/search-picker.client'
import { useRemoteSearch } from '@features/gumyo/search-picker/use-remote-search'
import { createListHref, type ListAddress } from '@shared/gumyo/lib/list-query'
import { useSearchNavigation } from '@shared/hooks/use-search-navigation'
import { getPostTitle } from '@widgets/gumyo/comment-list/comment-label'

export type PostFilterProps = ListAddress & {
    /** Title of the chosen post, `null` without one. */
    chosenTitle: string | null
}

const LABELS = {
    placeholder: '모든 글',
    search: '글 찾기',
    searchPlaceholder: '제목이나 본문',
    list: '찾은 글',
    empty: '찾는 글이 없습니다.',
} as const

/** Narrows a list to one post, which is found by its title or body. Only `postId` goes into the address. */
export const PostFilter: FC<PostFilterProps> = ({ pathname, query, chosenTitle }) => {
    const { navigate } = useSearchNavigation()
    const { data, ...searchProps } = useRemoteSearch({ createOptions: postOptionListQueryOptions })

    const postId = query.postId?.toString()

    return (
        <SearchPicker
            label='글'
            options={data?.map((post) => ({ value: post.postId.toString(), label: getPostTitle(post.title) })) ?? []}
            selected={postId === undefined || chosenTitle === null ? null : { value: postId, label: chosenTitle }}
            labels={LABELS}
            {...searchProps}
            onSelect={(nextPostId) => navigate(createListHref(pathname, query, { postId: nextPostId }))}
        />
    )
}

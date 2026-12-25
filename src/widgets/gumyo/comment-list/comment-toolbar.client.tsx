'use client'

import type { FC } from 'react'
import { ListToggleGroup } from '@features/gumyo/list-toolbar/list-toggle-group'
import { type ListCondition, ListToolbar } from '@features/gumyo/list-toolbar/list-toolbar'
import { COMMENT_LIST_PATH, type CommentListAddress } from '@widgets/gumyo/comment-list/comment-list-query'
import { PostFilter } from '@widgets/gumyo/comment-list/post-filter.client'
import { useUserCondition } from '@widgets/gumyo/user-filter/use-user-condition'
import { UserFilter } from '@widgets/gumyo/user-filter/user-filter.client'

export type CommentToolbarProps = {
    query: CommentListAddress
    /** Title of the post in the address, `null` without one. */
    chosenTitle: string | null
    /** Email in the first row, for a viewer who may not read the user. */
    firstEmail: string | null | undefined
    /** Whether the viewer has `post:read`. */
    canReadPosts: boolean
    /** Whether the viewer has `user:list`. */
    canListUsers: boolean
    /** Whether the viewer has `user:get`. */
    canOpenUsers: boolean
}

const VISIBLE_LABEL = '보임'
const HIDDEN_LABEL = '숨김·비밀'
const VISIBILITY_OPTIONS = [
    { value: 'false', label: VISIBLE_LABEL },
    { value: 'true', label: HIDDEN_LABEL },
]

export const CommentToolbar: FC<CommentToolbarProps> = ({ query, chosenTitle, firstEmail, canReadPosts, canListUsers, canOpenUsers }) => {
    const userCondition = useUserCondition({ userId: query.userId, canOpenUsers, firstEmail })

    const address = { pathname: COMMENT_LIST_PATH, query }
    const conditions: readonly ListCondition[] = [
        ...(chosenTitle === null ? [] : [{ name: '글', value: chosenTitle, params: ['postId'] }]),
        ...(userCondition ? [userCondition] : []),
        ...(query.isHide === undefined ? [] : [{ name: '공개 여부', value: query.isHide ? HIDDEN_LABEL : VISIBLE_LABEL, params: ['isHide'] }]),
    ]

    return (
        <ListToolbar {...address} label='댓글' search={{ label: '본문', placeholder: '댓글 본문' }} conditions={conditions}>
            <ListToggleGroup {...address} label='공개 여부' param='isHide' allLabel='전체' options={VISIBILITY_OPTIONS} />
            {canReadPosts ? <PostFilter {...address} chosenTitle={chosenTitle} /> : null}
            <UserFilter {...address} condition={userCondition} canListUsers={canListUsers} />
        </ListToolbar>
    )
}

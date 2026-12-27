'use client'

import { ArrowRight, Heart, Map } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import type { FC, PropsWithChildren, ReactNode } from 'react'
import { useComments, usePostLike, useTogglePostLike } from '@entities/trip/community/community.query'
import type { PostDetailView } from '@entities/trip/community/community.type'
import { PageFrame } from '@features/app-shell/page-frame'
import { PostHeader } from '@features/board/post-header'
import { ReactionToggle } from '@features/reaction-toggle/reaction-toggle'
import { getBoardLabel } from '@features/trip/community/get-board-label'
import { RatingBadge } from '@features/trip/community/rating-badge'
import { PostAuthorName } from '@features/trip/post-author/post-author-name'
import { getPathname, Link } from '@shared/i18n/navigation'
import type { ContentViewer } from '@shared/lib/content-permission'
import { formatKstDateTime, formatKstIso } from '@shared/lib/date'
import { createLoginHref } from '@shared/lib/login-path'
import { BOARDS_PATH, LOGIN_PATH } from '@shared/trip/constants/route'
import { CountText } from '@shared/ui/count-text'
import { Timestamp } from '@shared/ui/timestamp'
import { UserIdentity } from '@shared/ui/user-identity'
import { PostActions } from '@widgets/trip/community/post-actions'

export type PostDetailWidgetProps = PropsWithChildren<{
    post: PostDetailView
    viewer: ContentViewer | null
    body: ReactNode
}>

const TRIP_ROW_CLASS = 'flex h-9 min-w-0 items-center gap-2 border-t border-border bg-card px-4 text-xs sm:px-6'

/**
 * Screen of one post. `body` is drawn by the server and `children` is the comment section.
 * Call `prefetchComments` and `prefetchPostLike` in the page, so that the counts come from the server.
 */
export const PostDetailWidget: FC<PostDetailWidgetProps> = ({ post, viewer, body, children }) => {
    const t = useTranslations('community')
    const tBoards = useTranslations('community.boards')
    const tActions = useTranslations('common.actions')
    const locale = useLocale()
    const { data: comments } = useComments(post.id)
    const { data: like } = usePostLike(post.id)
    const togglePostLike = useTogglePostLike(post.id)

    const { author, trip } = post
    const boardPath = `${BOARDS_PATH}/${post.boardKey}`
    const likeCount = like?.count ?? post.likeCount
    const isLiked = like?.liked ?? false
    const commentCount = comments?.filter(({ isDeleted }) => !isDeleted).length ?? post.commentCount
    const loginHref = createLoginHref(getPathname({ href: `${boardPath}/${post.id}`, locale }), { loginPath: LOGIN_PATH })
    const reactionProps = { icon: <Heart />, count: likeCount, line: 'end' } as const

    const renderTrip = () => {
        if (trip === null) return null

        const content = (
            <>
                <Map aria-hidden='true' className='size-3.5 shrink-0 text-muted-foreground' />
                <span className='shrink-0 text-muted-foreground'>{t('post.linkedTrip')}</span>
                <span className='min-w-0 truncate font-medium'>{trip.title}</span>
            </>
        )
        if (trip.shareSlug === null) return <p className={TRIP_ROW_CLASS}>{content}</p>

        return (
            <Link
                href={`/s/${trip.shareSlug}`}
                className={`${TRIP_ROW_CLASS} transition-colors outline-none hover:bg-muted/60 focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset`}>
                {content}
                <ArrowRight aria-hidden='true' className='ms-auto size-3 shrink-0 text-muted-foreground' />
            </Link>
        )
    }

    return (
        <PageFrame
            title={getBoardLabel(tBoards, post.board).name}
            titleTag='p'
            back={{ href: boardPath, label: t('post.list') }}
            linkComponent={Link}
            end={viewer === null ? null : <PostActions post={post} viewer={viewer} />}>
            <article className='flex min-w-0 flex-col border-b border-border bg-card'>
                <PostHeader
                    title={post.title}
                    author={
                        <UserIdentity
                            name={author.name}
                            avatarUrl={author.image}
                            title={<PostAuthorName author={author} />}
                            description={<Timestamp value={post.createdAt} />}
                        />
                    }
                    facts={
                        <>
                            <RatingBadge rating={post.rating} />
                            <CountText label={t('counts.view')} value={post.viewCount} />
                            <CountText label={t('counts.like')} value={likeCount} />
                            <CountText label={t('counts.comment')} value={commentCount} />
                            {post.updatedAt === post.createdAt ? null : (
                                <time dateTime={formatKstIso(post.updatedAt)} title={formatKstDateTime(post.updatedAt)}>
                                    {t('post.edited')}
                                </time>
                            )}
                        </>
                    }
                />
                {renderTrip()}
                <div className='min-w-0 border-t border-border p-4 sm:p-6'>{body}</div>
                <div className='flex h-9 items-stretch border-t border-border'>
                    {viewer === null ? (
                        <ReactionToggle
                            {...reactionProps}
                            label={`${t('counts.like')}: ${tActions('login')}`}
                            href={loginHref}
                            linkComponent={Link}
                        />
                    ) : (
                        <ReactionToggle
                            {...reactionProps}
                            label={t('counts.like')}
                            isActive={isLiked}
                            isPending={togglePostLike.isPending}
                            onToggle={() => togglePostLike.mutate(!isLiked)}
                        />
                    )}
                </div>
            </article>
            {children}
        </PageFrame>
    )
}

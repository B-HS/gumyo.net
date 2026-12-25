'use client'

import { Bookmark } from 'lucide-react'
import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { useViewer } from '@entities/auth/session.query'
import type { BookmarkTarget, MarkTargets } from '@entities/trender/mark/mark.api'
import { useMarks, useSetBookmark } from '@entities/trender/mark/mark.query'
import { ReactionToggle } from '@features/reaction-toggle/reaction-toggle'
import { BookmarkPlaceholder } from '@features/trender/bookmark-placeholder/bookmark-placeholder'
import { SITE_TRACK } from '@shared/constants/site-track'
import { useSitePathname } from '@shared/hooks/use-site-pathname'
import { createLoginHref } from '@shared/lib/login-path'
import { BAR_LINE_CLASS } from '@shared/ui/bar-cell-class.constant'

type BookmarkToggleProps = {
    target: BookmarkTarget
    /** Ids of every row in the group, so that the group sends one request. Pass the target alone for a single article or report. */
    markTargets: MarkTargets
    /** Title of the row the button sits in. Leave it out in a page bar, where a guest gets a sign-in link instead of a faded icon. */
    rowTitle?: string
    /** Used until the marks arrive. Set it only where the list itself tells the state, such as the list of bookmarks. */
    isBookmarkedByDefault?: boolean
}

const LABEL = '북마크'
const GUEST_LABEL = '로그인하고 북마크'

export const BookmarkToggle: FC<BookmarkToggleProps> = ({ target, markTargets, rowTitle, isBookmarkedByDefault }) => {
    const { status, user } = useViewer()
    const { data: marks } = useMarks(user?.id ?? null, markTargets)
    const { mutate: setBookmark } = useSetBookmark(target)
    const pathname = useSitePathname()

    const isInRow = rowTitle !== undefined
    const bookmarkedIds = target.type === 'article' ? marks?.bookmarkedArticleIds : marks?.bookmarkedReportIds
    const isBookmarked = bookmarkedIds?.includes(target.id) ?? isBookmarkedByDefault
    const icon = <Bookmark className='size-3.5' />

    if (status === 'guest' && !isInRow) return <ReactionToggle icon={icon} label={GUEST_LABEL} isWide href={createLoginHref(pathname)} />
    if (user === null || isBookmarked === undefined)
        return <BookmarkPlaceholder className={cn(!isInRow && [BAR_LINE_CLASS.start, SITE_TRACK.ICON])} />

    return (
        <ReactionToggle
            icon={icon}
            label={isInRow ? `${rowTitle} ${LABEL}` : LABEL}
            line={isInRow ? 'none' : 'start'}
            isWide={!isInRow}
            hasTooltip={!isInRow}
            isActive={isBookmarked}
            onToggle={() => setBookmark({ userId: user.id, isBookmarked: !isBookmarked })}
        />
    )
}

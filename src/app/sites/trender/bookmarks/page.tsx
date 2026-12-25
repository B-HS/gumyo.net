import type { Metadata } from 'next'
import type { FC } from 'react'
import { PageBar } from '@shared/ui/page-bar'
import { BookmarkList } from '@widgets/trender/bookmark-list/bookmark-list.client'

export const metadata: Metadata = { title: '북마크' }

const BookmarksPage: FC = () => (
    <>
        <PageBar eyebrow='BOOKMARK' title='북마크' />
        <BookmarkList />
    </>
)

export default BookmarksPage

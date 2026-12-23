import { Empty } from '@sharpening/core/components/empty'
import { listFavoriteArticles } from '@entities/favorite/favorite.repo'
import { BookmarksList } from '@features/article/bookmarks-list'
import { getCurrentUser } from '@lib/auth/session'

export const dynamic = 'force-dynamic'

const Page = async () => {
    const user = await getCurrentUser()
    if (!user) return <Empty title='로그인 후 북마크를 확인할 수 있습니다' className='flex-1' />

    const articles = await listFavoriteArticles(user.id)

    return (
        <>
            <h1 className='flex h-sub-bar items-center border-b border-border px-3 text-xs font-semibold'>북마크</h1>
            <BookmarksList initial={articles} />
        </>
    )
}

export default Page

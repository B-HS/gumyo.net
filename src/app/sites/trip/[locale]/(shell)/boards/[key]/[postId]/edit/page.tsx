import { dehydrate, HydrationBoundary } from '@tanstack/react-query'
import { getLocale, getTranslations } from 'next-intl/server'
import { notFound } from 'next/navigation'
import type { FC } from 'react'
import { getServerSession, requireUser } from '@entities/trip/auth/session.server'
import { getPostDetail } from '@entities/trip/community/community.server'
import { getTripCapabilities } from '@entities/trip/capabilities/capabilities.server'
import { prefetchTripList } from '@entities/trip/trip/trip.prefetch'
import { isAuthor, type ContentViewer } from '@shared/lib/content-permission'
import { createPageMetadata, NO_INDEX_ROBOTS } from '@shared/lib/seo/create-page-metadata'
import { getQueryClient } from '@shared/query/query-client'
import { BOARDS_PATH } from '@shared/trip/constants/route'
import { PostFormWidget } from '@widgets/trip/community/post-form-widget'

type EditPostPageProps = PageProps<'/sites/trip/[locale]/boards/[key]/[postId]/edit'>

const getEditablePost = async (viewer: ContentViewer | null, key: string, postId: string) => {
    const post = await getPostDetail(postId)
    return post !== null && post.boardKey === key && isAuthor(viewer, post.author.id) ? post : null
}

export const generateMetadata = async ({ params }: EditPostPageProps) => {
    const { key, postId } = await params
    const t = await getTranslations('metadata')
    const session = await getServerSession()
    if (session !== null && (await getEditablePost(session.user, key, postId)) === null) return { title: t('notFound.title') }

    return createPageMetadata('trip', {
        locale: await getLocale(),
        path: `${BOARDS_PATH}/${encodeURIComponent(key)}/${encodeURIComponent(postId)}/edit`,
        title: t('postEdit.title'),
        description: t('postEdit.description'),
        robots: NO_INDEX_ROBOTS,
    })
}

const EditPostPage: FC<EditPostPageProps> = async ({ params }) => {
    const { key, postId } = await params
    const user = await requireUser()
    const post = await getEditablePost(user, key, postId)
    if (post === null) notFound()

    const queryClient = getQueryClient()
    const [{ uploads: isUploadEnabled }] = await Promise.all([getTripCapabilities(), prefetchTripList(queryClient)])

    return (
        <HydrationBoundary state={dehydrate(queryClient)}>
            <PostFormWidget mode='edit' post={post} isUploadEnabled={isUploadEnabled} />
        </HydrationBoundary>
    )
}

export default EditPostPage

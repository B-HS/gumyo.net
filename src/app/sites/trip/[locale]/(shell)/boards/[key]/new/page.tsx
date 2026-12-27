import { dehydrate, HydrationBoundary } from '@tanstack/react-query'
import { getLocale, getTranslations } from 'next-intl/server'
import { notFound } from 'next/navigation'
import type { FC } from 'react'
import { requireUser } from '@entities/trip/auth/session.server'
import { getBoardByKey } from '@entities/trip/community/community.server'
import { getTripCapabilities } from '@entities/trip/capabilities/capabilities.server'
import { prefetchTripList } from '@entities/trip/trip/trip.prefetch'
import { createPageMetadata, NO_INDEX_ROBOTS } from '@shared/lib/seo/create-page-metadata'
import { getQueryClient } from '@shared/query/query-client'
import { BOARDS_PATH } from '@shared/trip/constants/route'
import { PostFormWidget } from '@widgets/trip/community/post-form-widget'

type NewPostPageProps = PageProps<'/sites/trip/[locale]/boards/[key]/new'>

export const generateMetadata = async ({ params }: NewPostPageProps) => {
    const { key } = await params
    const t = await getTranslations('metadata')
    if ((await getBoardByKey(key)) === null) return { title: t('notFound.title') }

    return createPageMetadata('trip', {
        locale: await getLocale(),
        path: `${BOARDS_PATH}/${encodeURIComponent(key)}/new`,
        title: t('postNew.title'),
        description: t('postNew.description'),
        robots: NO_INDEX_ROBOTS,
    })
}

const NewPostPage: FC<NewPostPageProps> = async ({ params }) => {
    const { key } = await params
    await requireUser()
    const board = await getBoardByKey(key)
    if (board === null) notFound()

    const queryClient = getQueryClient()
    const [{ uploads: isUploadEnabled }] = await Promise.all([getTripCapabilities(), prefetchTripList(queryClient)])

    return (
        <HydrationBoundary state={dehydrate(queryClient)}>
            <PostFormWidget mode='create' board={{ key: board.key, kind: board.kind }} isUploadEnabled={isUploadEnabled} />
        </HydrationBoundary>
    )
}

export default NewPostPage

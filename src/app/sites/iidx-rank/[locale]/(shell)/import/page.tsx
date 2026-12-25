import { dehydrate, HydrationBoundary } from '@tanstack/react-query'
import { FileUp } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { getTranslations } from 'next-intl/server'
import { unstable_rethrow } from 'next/navigation'
import { Suspense } from 'react'
import { getSession } from '@entities/iidx-rank/auth/auth.server'
import { catalogQueryOptions } from '@entities/iidx-rank/catalog/catalog.query-options'
import { getCatalogForShell } from '@entities/iidx-rank/catalog/catalog.server'
import { PageFrame } from '@features/app-shell/page-frame'
import { toApiError } from '@shared/api/api-error'
import { Link } from '@shared/i18n/navigation'
import { NO_INDEX_FOLLOW_ROBOTS } from '@shared/lib/seo/create-page-metadata'
import { getQueryClient } from '@shared/query/query-client'
import { BarButton } from '@shared/ui/bar-button'
import { EamusementHandoff } from '@widgets/iidx-rank/eamusement-handoff/eamusement-handoff'
import { EamusementHandoffPending } from '@widgets/iidx-rank/eamusement-handoff/eamusement-handoff-pending'

const readHandoffData = async () => {
    try {
        return await Promise.all([getSession(), getCatalogForShell()])
    } catch (error) {
        unstable_rethrow(error)
        throw toApiError(error)
    }
}

const EamusementHandoffDataBoundary = async () => {
    const [session, catalog] = await readHandoffData()
    const queryClient = getQueryClient()

    await queryClient.prefetchQuery(catalogQueryOptions(async () => catalog))

    return (
        <HydrationBoundary state={dehydrate(queryClient)}>
            <EamusementHandoff initialUserId={session?.user.id ?? null} />
        </HydrationBoundary>
    )
}

export const generateMetadata = async () => {
    const t = await getTranslations('import')
    return { title: t('title'), robots: NO_INDEX_FOLLOW_ROBOTS }
}

const ImportPage = () => {
    const t = useTranslations('import')

    return (
        <PageFrame
            title={t('title')}
            description={t('description')}
            end={<BarButton isCollapsible label={t('guideSettingsLink')} icon={<FileUp />} href='/settings' linkComponent={Link} />}>
            <Suspense fallback={<EamusementHandoffPending />}>
                <EamusementHandoffDataBoundary />
            </Suspense>
        </PageFrame>
    )
}

export default ImportPage

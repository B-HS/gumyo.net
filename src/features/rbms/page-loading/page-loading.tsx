import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Skeleton } from '@sharpening/core/components/skeleton'
import { PageFrame, type PageFrameProps } from '@features/app-shell/page-frame'
import { LoadingRegion } from '@shared/ui/loading-region'

export type PageLoadingProps = Pick<PageFrameProps, 'title' | 'description'>

/** Page with its title and a skeleton, shown while the sections are read. */
export const PageLoading: FC<PageLoadingProps> = (props) => {
    const t = useTranslations('pages.shared')

    return (
        <PageFrame {...props}>
            <LoadingRegion label={t('loading')} className='border-b border-border bg-card p-3.5'>
                <Skeleton className='h-20' />
            </LoadingRegion>
        </PageFrame>
    )
}
